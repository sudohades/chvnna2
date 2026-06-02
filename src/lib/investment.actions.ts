/**
 * investment.actions.ts
 * Server actions for creating investment packages and initiating PayHero
 * STK Push payments.
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDatabaseClient } from "./db.server";
import { getSessionUser } from "./auth.server";
import { tierFor } from "./tiers";
import { initiateStkPush, recordPayment } from "./payhero.server";

const CreateOrderSchema = z.object({
  amount: z.number().min(349).max(5000),
  mode: z.enum(["solo", "chama"]),
  chamaId: z.string().nullable().optional(),
  phone: z.string().min(9),
});

export const createInvestmentOrderAction = createServerFn({ method: "POST" })
  .validator((d: unknown) => CreateOrderSchema.parse(d))
  .handler(async ({ data }) => {
    const sql = getDatabaseClient();
    const user = await getSessionUser();

    if (!user) throw new Error("You must be logged in to invest.");

    const tier = tierFor(data.amount);
    const rate =
      data.mode === "chama" ? tier.rate + tier.groupBonus : tier.rate;

    // 1. Create a pending investment package
    const [pkg] = await sql<{ id: string }[]>`
      INSERT INTO investment_packages (
        user_id, tier, amount, rate, lock_period_days, status
      )
      VALUES (
        ${user.id},
        ${tier.name},
        ${data.amount},
        ${rate},
        ${tier.lockDays},
        'pending'
      )
      RETURNING id
    `;

    // 2. Generate a unique external reference for reconciliation
    const externalReference = `PKG-${pkg.id.slice(0, 8).toUpperCase()}`;

    // 3. Record a pending payment row BEFORE the STK push
    const paymentId = await recordPayment({
      userId: user.id,
      phone: data.phone,
      amount: data.amount,
      externalReference,
      packageId: pkg.id,
    });

    // 4. Trigger the PayHero STK Push
    let stkResult;
    try {
      stkResult = await initiateStkPush({
        phone: data.phone,
        amount: data.amount,
        externalReference,
        customerName: user.fullName,
        description: `Chama Invest — ${tier.name} package`,
      });
    } catch (err) {
      // Mark payment + package as failed if STK push itself errors
      await sql`
        UPDATE mpesa_payments SET status = 'failed' WHERE id = ${paymentId}
      `;
      await sql`
        UPDATE investment_packages SET status = 'cancelled' WHERE id = ${pkg.id}
      `;
      throw err;
    }

    // 5. Persist the checkout request ID returned by PayHero
    if (stkResult.checkoutRequestId) {
      await sql`
        UPDATE mpesa_payments
        SET checkout_request_id = ${stkResult.checkoutRequestId}
        WHERE id = ${paymentId}
      `;
    }

    return {
      packageId: pkg.id,
      paymentId,
      externalReference,
      stkReference: stkResult.reference,
      checkoutRequestId: stkResult.checkoutRequestId,
      status: stkResult.status,
      message:
        stkResult.status === "QUEUED"
          ? "Check your phone — an M-Pesa prompt has been sent."
          : `Payment status: ${stkResult.status}`,
    };
  });
