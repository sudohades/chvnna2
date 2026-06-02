import { getCurrentUser } from "./auth.server";
import { getDatabaseClient } from "./db.server";

type PackageRow = {
  id: string;
  tier: string;
  amount: string;
  rate: string;
  lock_period_days: number;
  status: string;
  matured_at: string | null;
  created_at: string;
};

type WalletRow = {
  id: string;
  entry_type: string;
  amount: string;
  reference: string;
  balance_after: string;
  created_at: string;
};

type AuditRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

function parseAmount(value: string | number | null | undefined) {
  return Number(value ?? 0);
}

function calculatePackageGrowth(packageRow: PackageRow) {
  const amount = parseAmount(packageRow.amount);
  const rate = parseAmount(packageRow.rate);
  const createdAt = new Date(packageRow.created_at).getTime();
  const daysElapsed = Math.max(0, Math.floor((Date.now() - createdAt) / (1000 * 60 * 60 * 24)));
  const earned = Math.min(amount * rate, amount * rate * (daysElapsed / Math.max(1, packageRow.lock_period_days)));

  return {
    amount,
    rate,
    lockDays: packageRow.lock_period_days,
    daysElapsed,
    earned: Math.round(earned),
    progress: Math.min(100, (daysElapsed / Math.max(1, packageRow.lock_period_days)) * 100),
  };
}

function buildGrowthSeries(packages: PackageRow[]) {
  const days = Array.from({ length: 30 }, (_, index) => 29 - index);

  return days.reverse().map((dayIndex) => {
    const cutoff = Date.now() - dayIndex * 24 * 60 * 60 * 1000;
    const value = packages.reduce((sum, packageRow) => {
      const createdAt = new Date(packageRow.created_at).getTime();
      if (createdAt > cutoff || packageRow.status === "cancelled") {
        return sum;
      }

      const packageGrowth = calculatePackageGrowth(packageRow);
      return sum + Math.min(packageGrowth.amount * packageGrowth.rate, packageGrowth.earned);
    }, 0);

    return {
      dayLabel: `${dayIndex + 1}d`,
      value: Math.round(value),
    };
  });
}

export async function getDashboardReport() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    throw new Error("Authentication required");
  }

  const sql = getDatabaseClient();

  const packages = await sql<PackageRow[]>`
    select id, tier, amount, rate, lock_period_days, status, matured_at, created_at
    from investment_packages
    where user_id = ${currentUser.id}
    order by created_at desc
  `;

  const ledgerEntries = await sql<WalletRow[]>`
    select id, entry_type, amount, reference, balance_after, created_at
    from wallet_ledger_entries
    where user_id = ${currentUser.id}
    order by created_at desc
    limit 10
  `;

  const auditEntries = await sql<AuditRow[]>`
    select id, action, entity_type, entity_id, metadata, created_at
    from audit_log
    where actor_id = ${currentUser.id}
    order by created_at desc
    limit 10
  `;

  const activePackages = packages.filter((packageRow) => packageRow.status === "active" || packageRow.status === "pending");
  const packageViews = activePackages.map((packageRow) => {
    const totals = calculatePackageGrowth(packageRow);
    return {
      id: packageRow.id,
      tier: packageRow.tier,
      amount: totals.amount,
      rate: totals.rate,
      lockDays: totals.lockDays,
      daysElapsed: totals.daysElapsed,
      earned: totals.earned,
      progress: totals.progress,
      status: packageRow.status,
      maturedAt: packageRow.matured_at,
    };
  });

  const principal = packageViews.reduce((sum, packageRow) => sum + packageRow.amount, 0);
  const growth = packageViews.reduce((sum, packageRow) => sum + packageRow.earned, 0);
  const total = principal + growth;
  const nextMaturity = packageViews
    .filter((packageRow) => Boolean(packageRow.maturedAt))
    .map((packageRow) => ({
      id: packageRow.id,
      daysRemaining: Math.max(0, Math.ceil((new Date(String(packageRow.maturedAt)).getTime() - Date.now()) / (1000 * 60 * 60 * 24))),
      label: packageRow.tier,
      amount: packageRow.amount,
    }))
    .sort((a, b) => a.daysRemaining - b.daysRemaining)[0] ?? null;

  const growthSeries = buildGrowthSeries(packages);

  return {
    user: currentUser,
    summary: {
      principal,
      growth,
      total,
      activePackageCount: packageViews.length,
    },
    packages: packageViews,
    nextMaturity,
    transactionHistory: ledgerEntries,
    auditTrail: auditEntries,
    growthSeries,
  };
}

export default { getDashboardReport };
