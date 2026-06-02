import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

import { getDatabaseClient } from "./db.server";
import { readSessionToken, setSessionCookie } from "./session.server";

type AuthProfile = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  verificationStatus: string;
};

type AuthResult = {
  user: AuthProfile;
};

type SignupInput = {
  fullName: string;
  email: string;
  phone: string;
  pin: string;
};

type LoginInput = {
  identifier: string;
  pin: string;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function normalizePhone(phone: string) {
  return phone.trim().replace(/\s+/g, "");
}

function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(pin, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

function verifyPin(pin: string, storedHash: string) {
  const [salt, hashed] = storedHash.split(":");

  if (!salt || !hashed) {
    return false;
  }

  const derivedKey = scryptSync(pin, salt, 64);
  const expected = Buffer.from(hashed, "hex");

  return expected.length === derivedKey.length && timingSafeEqual(expected, derivedKey);
}

function createSessionToken() {
  return randomBytes(32).toString("hex");
}

function toAuthProfile(row: {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  verification_status: string;
}): AuthProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    verificationStatus: row.verification_status,
  };
}

export async function registerUser(input: SignupInput): Promise<AuthResult> {
  const sql = getDatabaseClient();
  const fullName = input.fullName.trim();
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone);
  const pin = input.pin.trim();

  if (!fullName || !email || !phone || pin.length < 4) {
    throw new Error("Please provide a full name, email, phone, and 4-digit PIN.");
  }

  return sql.begin(async (tx) => {
    const [existing] = await tx<{ id: string }[]>`
      select id
      from users
      where email = ${email} or phone = ${phone}
      limit 1
    `;

    if (existing) {
      throw new Error("An account with that email or phone already exists.");
    }

    const pinHash = hashPin(pin);
    const sessionToken = createSessionToken();

    const [userRow] = await tx<{
      id: string;
      full_name: string;
      email: string;
      phone: string;
      verification_status: string;
    }[]>`
      insert into users (full_name, email, phone, pin_hash, verification_status)
      values (${fullName}, ${email}, ${phone}, ${pinHash}, 'pending')
      returning id, full_name, email, phone, verification_status
    `;

    await tx`
      insert into sessions (user_id, session_token, expires_at)
      values (${userRow.id}, ${sessionToken}, now() + interval '30 days')
    `;

    await tx`
      insert into audit_log (actor_id, action, entity_type, entity_id, metadata)
      values (${userRow.id}, 'user.registered', 'user', ${userRow.id}, ${JSON.stringify({ method: 'signup' })}::jsonb)
    `;

    setSessionCookie(sessionToken);

    return {
      user: toAuthProfile(userRow),
    };
  });
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const sql = getDatabaseClient();
  const identifier = input.identifier.trim();
  const pin = input.pin.trim();

  if (!identifier || !pin) {
    throw new Error("Please provide a phone/email and PIN.");
  }

  return sql.begin(async (tx) => {
    const [userRow] = await tx<{
      id: string;
      full_name: string;
      email: string;
      phone: string;
      pin_hash: string;
      verification_status: string;
    }[]>`
      select id, full_name, email, phone, pin_hash, verification_status
      from users
      where email = ${normalizeEmail(identifier)} or phone = ${normalizePhone(identifier)}
      limit 1
    `;

    if (!userRow) {
      throw new Error("No account matches that phone or email.");
    }

    if (!verifyPin(pin, userRow.pin_hash)) {
      throw new Error("Invalid PIN.");
    }

    const sessionToken = createSessionToken();

    await tx`
      insert into sessions (user_id, session_token, expires_at)
      values (${userRow.id}, ${sessionToken}, now() + interval '30 days')
    `;

    await tx`
      insert into audit_log (actor_id, action, entity_type, entity_id, metadata)
      values (${userRow.id}, 'user.logged_in', 'user', ${userRow.id}, ${JSON.stringify({ method: 'login' })}::jsonb)
    `;

    setSessionCookie(sessionToken);

    return {
      user: toAuthProfile(userRow),
    };
  });
}

export async function getCurrentUser() {
  const token = readSessionToken();
  if (!token) {
    return null;
  }

  const sql = getDatabaseClient();

  const [sessionRow] = await sql<{
    user_id: string;
    full_name: string;
    email: string;
    phone: string;
    verification_status: string;
  }[]>`
    select u.id as user_id, u.full_name, u.email, u.phone, u.verification_status
    from sessions s
    inner join users u on u.id = s.user_id
    where s.session_token = ${token}
      and s.expires_at > now()
    limit 1
  `;

  if (!sessionRow) {
    return null;
  }

  return {
    id: sessionRow.user_id,
    fullName: sessionRow.full_name,
    email: sessionRow.email,
    phone: sessionRow.phone,
    verificationStatus: sessionRow.verification_status,
  } satisfies AuthProfile;
}

