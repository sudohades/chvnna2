import { randomBytes } from "node:crypto";

import { getCurrentUser } from "./auth.server";
import { getDatabaseClient } from "./db.server";
import { calculateChamaBonusRate } from "./chama.config";

function generateJoinCode() {
  return randomBytes(4)
    .toString("base64")
    .replace(/[^A-Z0-9]/gi, "")
    .slice(0, 6)
    .toUpperCase();
}

function normalizeAmount(value: number | string) {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error("Amount must be a positive number.");
  }
  return Math.round(parsed * 100) / 100;
}

async function recalculateChamaState(tx: any, chamaId: string) {
  const [aggregate] = await tx<{ pooled_amount: string; member_count: number }[]>`
    select
      coalesce(sum(contribution_amount), 0)::numeric(12, 2) as pooled_amount,
      count(*)::int as member_count
    from chama_memberships
    where chama_id = ${chamaId}
  `;

  const pooledAmount = Number(aggregate?.pooled_amount ?? 0);
  const memberCount = Number(aggregate?.member_count ?? 0);
  const { bonusRate, bonusBps } = calculateChamaBonusRate({ memberCount, pooledAmount });

  await tx`
    update chamas
    set pooled_amount = ${pooledAmount},
        member_count = ${memberCount},
        bonus_rate = ${bonusRate},
        updated_at = now()
    where id = ${chamaId}
  `;

  return { pooledAmount, memberCount, bonusRate, bonusBps };
}

async function assertOwnership(tx: Parameters<ReturnType<typeof getDatabaseClient>["begin"]>[0], chamaId: string, userId: string) {
  const [row] = await tx<{ id: string }[]>`
    select id
    from chamas
    where id = ${chamaId} and owner_user_id = ${userId}
    limit 1
  `;

  if (!row) {
    throw new Error("Only the chama owner can perform this action.");
  }
}

export async function createChama({ name }: { name: string }) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Authentication required");

  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error("Chama name is required.");
  }

  const sql = getDatabaseClient();

  return sql.begin(async (tx) => {
    let code = generateJoinCode();
    for (let i = 0; i < 8; i++) {
      const [existing] = await tx<{ id: string }[]>`select id from chamas where join_code = ${code} limit 1`;
      if (!existing) break;
      code = generateJoinCode();
    }

    const [chamaRow] = await tx<{
      id: string;
      name: string;
      join_code: string;
      pooled_amount: string;
      member_count: number;
      bonus_rate: string;
    }[]>`
      insert into chamas (owner_user_id, name, join_code, pooled_amount, member_count, bonus_rate, status)
      values (${user.id}, ${trimmedName}, ${code}, 0, 1, 0, 'active')
      returning id, name, join_code, pooled_amount, member_count, bonus_rate
    `;

    await tx`
      insert into chama_memberships (chama_id, user_id, role, contribution_amount)
      values (${chamaRow.id}, ${user.id}, 'owner', 0)
    `;

    await tx`
      insert into audit_log (actor_id, action, entity_type, entity_id, metadata)
      values (
        ${user.id},
        'chama.created',
        'chama',
        ${chamaRow.id},
        ${JSON.stringify({ joinCode: code, name: trimmedName })}::jsonb
      )
    `;

    const recalculated = await recalculateChamaState(tx, chamaRow.id);

    return {
      id: chamaRow.id,
      name: chamaRow.name,
      joinCode: chamaRow.join_code,
      pooledAmount: recalculated.pooledAmount,
      memberCount: recalculated.memberCount,
      bonusRate: recalculated.bonusRate,
    };
  });
}

export async function joinChama({ joinCode }: { joinCode: string }) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Authentication required");

  const normalizedJoinCode = joinCode.trim().toUpperCase();
  if (!normalizedJoinCode) {
    throw new Error("Join code is required.");
  }

  const sql = getDatabaseClient();

  return sql.begin(async (tx) => {
    const [chama] = await tx<{ id: string; name: string }[]>`
      select id, name
      from chamas
      where join_code = ${normalizedJoinCode} and status = 'active'
      limit 1
    `;

    if (!chama) throw new Error("Invalid join code");

    const [existing] = await tx<{ id: string }[]>`
      select id
      from chama_memberships
      where chama_id = ${chama.id} and user_id = ${user.id}
      limit 1
    `;

    if (existing) {
      return { joined: false, message: "Already a member", chamaId: chama.id };
    }

    await tx`
      insert into chama_memberships (chama_id, user_id, role, contribution_amount)
      values (${chama.id}, ${user.id}, 'member', 0)
    `;

    const recalculated = await recalculateChamaState(tx, chama.id);

    await tx`
      insert into audit_log (actor_id, action, entity_type, entity_id, metadata)
      values (
        ${user.id},
        'chama.joined',
        'chama',
        ${chama.id},
        ${JSON.stringify({ joinCode: normalizedJoinCode })}::jsonb
      )
    `;

    return { joined: true, chamaId: chama.id, bonusRate: recalculated.bonusRate };
  });
}

export async function recordChamaContribution({ chamaId, amount }: { chamaId: string; amount: number }) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Authentication required");

  const normalizedAmount = normalizeAmount(amount);
  if (normalizedAmount <= 0) {
    throw new Error("Contribution amount must be greater than zero.");
  }

  const sql = getDatabaseClient();

  return sql.begin(async (tx) => {
    const [membership] = await tx<{ id: string; contribution_amount: string; role: string }[]>`
      select id, contribution_amount, role
      from chama_memberships
      where chama_id = ${chamaId} and user_id = ${user.id}
      limit 1
    `;

    if (!membership) {
      throw new Error("You are not a member of this chama.");
    }

    const nextContribution = Number(membership.contribution_amount) + normalizedAmount;

    await tx`
      update chama_memberships
      set contribution_amount = ${nextContribution},
          joined_at = coalesce(joined_at, now())
      where id = ${membership.id}
    `;

    const recalculated = await recalculateChamaState(tx, chamaId);

    await tx`
      insert into audit_log (actor_id, action, entity_type, entity_id, metadata)
      values (
        ${user.id},
        'chama.contribution_recorded',
        'chama',
        ${chamaId},
        ${JSON.stringify({ amount: normalizedAmount, totalContribution: nextContribution })}::jsonb
      )
    `;

    return { chamaId, contributionAmount: nextContribution, pooledAmount: recalculated.pooledAmount, bonusRate: recalculated.bonusRate };
  });
}

export async function leaveChama({ chamaId }: { chamaId: string }) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Authentication required");

  const sql = getDatabaseClient();

  return sql.begin(async (tx) => {
    const [chama] = await tx<{ owner_user_id: string | null }[]>`
      select owner_user_id
      from chamas
      where id = ${chamaId}
      limit 1
    `;

    if (!chama) {
      throw new Error("Chama not found.");
    }

    if (chama.owner_user_id === user.id) {
      throw new Error("The owner must transfer ownership before leaving the chama.");
    }

    await tx`
      delete from chama_memberships
      where chama_id = ${chamaId} and user_id = ${user.id}
    `;

    const recalculated = await recalculateChamaState(tx, chamaId);

    await tx`
      insert into audit_log (actor_id, action, entity_type, entity_id, metadata)
      values (
        ${user.id},
        'chama.left',
        'chama',
        ${chamaId},
        ${JSON.stringify({ userId: user.id })}::jsonb
      )
    `;

    return { left: true, pooledAmount: recalculated.pooledAmount, memberCount: recalculated.memberCount };
  });
}

export async function removeChamaMember({ chamaId, memberUserId }: { chamaId: string; memberUserId: string }) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Authentication required");

  const sql = getDatabaseClient();

  return sql.begin(async (tx) => {
    await assertOwnership(tx, chamaId, user.id);

    const [membership] = await tx<{ id: string; role: string }[]>`
      select id, role
      from chama_memberships
      where chama_id = ${chamaId} and user_id = ${memberUserId}
      limit 1
    `;

    if (!membership) {
      throw new Error("Member not found.");
    }

    if (membership.role === "owner") {
      throw new Error("The owner cannot be removed.");
    }

    await tx`
      delete from chama_memberships
      where chama_id = ${chamaId} and user_id = ${memberUserId}
    `;

    const recalculated = await recalculateChamaState(tx, chamaId);

    await tx`
      insert into audit_log (actor_id, action, entity_type, entity_id, metadata)
      values (
        ${user.id},
        'chama.member_removed',
        'chama',
        ${chamaId},
        ${JSON.stringify({ memberUserId })}::jsonb
      )
    `;

    return { removed: true, pooledAmount: recalculated.pooledAmount, memberCount: recalculated.memberCount };
  });
}

export async function getMyChamas() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Authentication required");

  const sql = getDatabaseClient();

  const rows = await sql<{
    chama_id: string;
    name: string;
    join_code: string;
    pooled_amount: string;
    member_count: number;
    bonus_rate: string;
    role: string;
    contribution_amount: string;
  }[]>`
    select
      c.id as chama_id,
      c.name,
      c.join_code,
      c.pooled_amount,
      c.member_count,
      c.bonus_rate,
      m.role,
      m.contribution_amount
    from chama_memberships m
    inner join chamas c on c.id = m.chama_id
    where m.user_id = ${user.id}
    order by c.created_at desc
  `;

  if (rows.length === 0) {
    return [];
  }

  const membersByChama = await sql<{
    chama_id: string;
    user_id: string;
    role: string;
    contribution_amount: string;
    full_name: string;
    email: string;
  }[]>`
    select
      m.chama_id,
      m.user_id,
      m.role,
      m.contribution_amount,
      u.full_name,
      u.email
    from chama_memberships m
    inner join users u on u.id = m.user_id
    where m.chama_id = any(${rows.map((row) => row.chama_id)})
    order by m.created_at asc
  `;

  const chamas = rows.map((row) => ({
    chamaId: row.chama_id,
    name: row.name,
    joinCode: row.join_code,
    pooledAmount: Number(row.pooled_amount),
    memberCount: row.member_count,
    bonusRate: Number(row.bonus_rate),
    role: row.role,
    contributionAmount: Number(row.contribution_amount),
    members: membersByChama.filter((member) => member.chama_id === row.chama_id),
  }));

  return chamas;
}

export async function getChamaDetails({ joinCode }: { joinCode: string }) {
  const sql = getDatabaseClient();
  const normalizedJoinCode = joinCode.trim().toUpperCase();

  const [chama] = await sql<{
    id: string;
    name: string;
    join_code: string;
    pooled_amount: string;
    member_count: number;
    bonus_rate: string;
    owner_user_id: string | null;
  }[]>`
    select id, name, join_code, pooled_amount, member_count, bonus_rate, owner_user_id
    from chamas
    where join_code = ${normalizedJoinCode}
    limit 1
  `;

  if (!chama) return null;

  const members = await sql<{
    user_id: string;
    role: string;
    contribution_amount: string;
    full_name: string;
    email: string;
  }[]>`
    select m.user_id, m.role, m.contribution_amount, u.full_name, u.email
    from chama_memberships m
    inner join users u on u.id = m.user_id
    where m.chama_id = ${chama.id}
    order by m.created_at asc
  `;

  return {
    ...chama,
    pooledAmount: Number(chama.pooled_amount),
    memberCount: chama.member_count,
    bonusRate: Number(chama.bonus_rate),
    members,
  };
}

export default {
  createChama,
  joinChama,
  leaveChama,
  removeChamaMember,
  recordChamaContribution,
  getMyChamas,
  getChamaDetails,
};
