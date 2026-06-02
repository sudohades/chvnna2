/**
 * payhero.server.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-only module that wraps the PayHero REST API.
 *
 * PayHero docs: https://docs.payhero.co.ke/docs
 *
 * Authentication: HTTP Basic Auth using PAYHERO_USERNAME:PAYHERO_PASSWORD
 *   encoded as Base64.  PayHero handles the Daraja credential exchange
 *   internally — you never touch Safaricom OAuth tokens directly.
 *
 * STK Push endpoint:
 *   POST https://backend.payhero.co.ke/api/v2/payments
 *
 * Transaction status endpoint:
 *   GET  https://backend.payhero.co.ke/api/v2/transaction-status?reference=<ref>
 *
 * Callback (inbound from PayHero):
 *   PayHero POSTs to PAYHERO_CALLBACK_URL on every status change.
 *   The payload structure is documented in handlePayheroCallback() below.
 */

import process from "node:process";
import { getDatabaseClient } from "./db.server";

// ─── Config ──────────────────────────────────────────────────────────────────

type PayHeroConfig = {
  username: string;
  password: string;
  channelId: number;
  callbackUrl: string;
  baseUrl: string;
};

function getConfig(): PayHeroConfig {
  const username = process.env.PAYHERO_USERNAME ?? "";
  const password = process.env.PAYHERO_PASSWORD ?? "";

  if (!username || !password) {
    throw new Error(
      "PAYHERO_USERNAME and PAYHERO_PASSWORD environment variables are required."
    );
  }

  return {
    username,
    password,
    channelId: Number(process.env.PAYHERO_CHANNEL_ID ?? "0"),
    callbackUrl: process.env.PAYHERO_CALLBACK_URL ?? "",
    baseUrl: "https://backend.payhero.co.ke/api/v2",
  };
}

/** Build the Base64 Basic-Auth header value. */
function authHeader(cfg: PayHeroConfig): string {
  const token = Buffer.from(`${cfg.username}:${cfg.password}`).toString(
    "base64"
  );
  return `Basic ${token}`;
}

// ─── STK Push ────────────────────────────────────────────────────────────────

export type StkPushParams = {
  phone: string;        // e.g. "0712345678" or "254712345678"
  amount: number;       // KES, whole number
  externalReference: string; // your own order/package ID
  customerName?: string;
  description?: string;
};

export type StkPushResult = {
  success: boolean;
  status: string;          // "QUEUED" | "SUCCESS" | "FAILED" | …
  reference: string;       // PayHero short reference e.g. "E8UWT7CLUW"
  checkoutRequestId: string;
  raw: unknown;
};

/**
 * Initiate an M-Pesa STK Push via PayHero.
 *
 * The customer receives a prompt on their phone; they enter their M-Pesa PIN.
 * PayHero then POSTs the result to PAYHERO_CALLBACK_URL.
 */
export async function initiateStkPush(params: StkPushParams): Promise<StkPushResult> {
  const cfg = getConfig();

  const body = {
    amount: Math.round(params.amount),
    phone_number: normalisePhone(params.phone),
    channel_id: cfg.channelId,
    provider: "m-pesa",
    external_reference: params.externalReference,
    customer_name: params.customerName ?? "Chama Invest Customer",
    callback_url: cfg.callbackUrl,
    description: params.description ?? "Chama Invest Payment",
  };

  const res = await fetch(`${cfg.baseUrl}/payments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: authHeader(cfg),
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "(no body)");
    throw new Error(
      `PayHero STK Push failed: HTTP ${res.status} — ${text}`
    );
  }

  const j = (await res.json()) as {
    success: boolean;
    status: string;
    reference: string;
    CheckoutRequestID?: string;
  };

  return {
    success: j.success ?? false,
    status: j.status ?? "UNKNOWN",
    reference: j.reference ?? "",
    checkoutRequestId: j.CheckoutRequestID ?? "",
    raw: j,
  };
}

// ─── Transaction Status ───────────────────────────────────────────────────────

/**
 * Poll PayHero for the current status of a payment using your own reference.
 * Useful as a fallback when the callback is slow or for manual reconciliation.
 */
export async function getTransactionStatus(reference: string): Promise<unknown> {
  const cfg = getConfig();

  const res = await fetch(
    `${cfg.baseUrl}/transaction-status?reference=${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: authHeader(cfg) },
    }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`PayHero status check failed: HTTP ${res.status} — ${text}`);
  }

  return res.json();
}

// ─── Callback Handler ─────────────────────────────────────────────────────────

/**
 * PayHero callback payload (inbound POST to your PAYHERO_CALLBACK_URL):
 *
 * {
 *   "status": "SUCCESS" | "FAILED",
 *   "reference": "E8UWT7CLUW",          // PayHero short ref
 *   "CheckoutRequestID": "ws_CO_...",
 *   "MerchantRequestID": "29115-...",
 *   "amount": 500,
 *   "phone_number": "254712345678",
 *   "external_reference": "PKG-abc123", // your own ref
 *   "ResultCode": 0,
 *   "ResultDesc": "The service request is processed successfully."
 * }
 */
export type PayheroCallback = {
  status: string;
  reference: string;
  CheckoutRequestID?: string;
  MerchantRequestID?: string;
  amount?: number;
  phone_number?: string;
  external_reference?: string;
  ResultCode?: number;
  ResultDesc?: string;
};

export async function handlePayheroCallback(payload: PayheroCallback) {
  const sql = getDatabaseClient();

  const externalRef = payload.external_reference ?? "";
  const checkoutId = payload.CheckoutRequestID ?? "";
  const isSuccess = payload.status === "SUCCESS" || payload.ResultCode === 0;

  // Find matching payment row by external_reference or checkout_request_id
  const [payment] = await sql<{ id: string; status: string; package_id: string | null }[]>`
    SELECT id, status, package_id
    FROM mpesa_payments
    WHERE external_reference = ${externalRef}
       OR checkout_request_id = ${checkoutId}
    ORDER BY created_at DESC
    LIMIT 1
  `;

  if (!payment) {
    // Record unmatched callback for audit purposes
    await sql`
      INSERT INTO audit_log (actor_id, action, entity_type, entity_id, metadata)
      VALUES (
        NULL,
        'payhero.callback.unmatched',
        'payhero_callback',
        ${externalRef || checkoutId},
        ${JSON.stringify(payload)}::jsonb
      )
    `;
    throw new Error(`No payment matches reference=${externalRef}`);
  }

  // Idempotency: skip if already processed
  if (payment.status !== "pending") {
    return {
      ok: false,
      reason: "already_processed",
      paymentId: payment.id,
      currentStatus: payment.status,
    };
  }

  await sql.begin(async (tx) => {
    const updated = await tx<{ updated_count: number }[]>`
      UPDATE mpesa_payments
      SET status            = ${isSuccess ? "success" : "failed"},
          callback_payload  = ${JSON.stringify(payload)}::jsonb,
          checkout_request_id = COALESCE(checkout_request_id, ${checkoutId})
      WHERE id = ${payment.id} AND status = 'pending'
      RETURNING 1 AS updated_count
    `;

    if (!updated || updated.length === 0) return;

    if (payment.package_id) {
      if (isSuccess) {
        await tx`
          UPDATE investment_packages
          SET status     = 'active',
              matured_at = NOW() + (lock_period_days * INTERVAL '1 day')
          WHERE id = ${payment.package_id}
        `;
      } else {
        await tx`
          UPDATE investment_packages
          SET status = 'cancelled'
          WHERE id = ${payment.package_id}
        `;
      }
    }

    await tx`
      INSERT INTO audit_log (actor_id, action, entity_type, entity_id, metadata)
      VALUES (
        NULL,
        ${isSuccess ? "payhero.payment.success" : "payhero.payment.failed"},
        'mpesa_payment',
        ${payment.id},
        ${JSON.stringify({
          checkoutId,
          reference: payload.reference,
          resultCode: payload.ResultCode ?? null,
          resultDesc: payload.ResultDesc ?? null,
        })}::jsonb
      )
    `;
  });

  return {
    ok: true,
    paymentId: payment.id,
    packageId: payment.package_id,
    status: isSuccess ? "success" : "failed",
  };
}

// ─── DB helpers ──────────────────────────────────────────────────────────────

export async function recordPayment({
  userId,
  phone,
  amount,
  externalReference,
  checkoutRequestId = null,
  packageId = null,
}: {
  userId: string;
  phone: string;
  amount: number;
  externalReference: string;
  checkoutRequestId?: string | null;
  packageId?: string | null;
}): Promise<string> {
  const sql = getDatabaseClient();
  const [row] = await sql<{ id: string }[]>`
    INSERT INTO mpesa_payments (
      user_id, phone_number, amount,
      checkout_request_id, status,
      external_reference, package_id
    )
    VALUES (
      ${userId}, ${phone}, ${amount},
      ${checkoutRequestId}, 'pending',
      ${externalReference}, ${packageId}
    )
    RETURNING id
  `;
  return row.id;
}

// ─── Utilities ───────────────────────────────────────────────────────────────

/** Normalise a phone number to the 254XXXXXXXXX format PayHero expects. */
function normalisePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return "254" + digits.slice(1);
  if (digits.startsWith("7") || digits.startsWith("1")) return "254" + digits;
  return digits;
}

export default { initiateStkPush, handlePayheroCallback, recordPayment, getTransactionStatus };
