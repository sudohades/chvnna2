export const dbSchema = {
  users: "users",
  sessions: "sessions",
  investmentPackages: "investment_packages",
  chamas: "chamas",
  chamaMemberships: "chama_memberships",
  walletLedgerEntries: "wallet_ledger_entries",
  mpesaPayments: "mpesa_payments",
  payouts: "payouts",
  auditLog: "audit_log",
} as const;

export type DbTableName = (typeof dbSchema)[keyof typeof dbSchema];

export type PaymentStatus = "pending" | "success" | "failed" | "reversed";
export type PackageStatus = "pending" | "active" | "matured" | "cancelled";
export type ChamaStatus = "active" | "paused" | "closed";

export interface DatabaseTimestampedRow {
  id: string;
  createdAt: string;
}

export interface UserRow extends DatabaseTimestampedRow {
  fullName: string;
  email: string;
  phone: string;
  pinHash: string;
  verificationStatus: "pending" | "verified" | "blocked";
  updatedAt: string;
}

export interface SessionRow extends DatabaseTimestampedRow {
  userId: string;
  sessionToken: string;
  expiresAt: string;
}

export interface InvestmentPackageRow extends DatabaseTimestampedRow {
  userId: string;
  tier: string;
  amount: string;
  rate: string;
  lockPeriodDays: number;
  status: PackageStatus;
  maturedAt: string | null;
}

export interface ChamaRow extends DatabaseTimestampedRow {
  ownerUserId: string | null;
  name: string;
  joinCode: string;
  pooledAmount: string;
  memberCount: number;
  bonusRate: string;
  status: ChamaStatus;
}

export interface ChamaMembershipRow extends DatabaseTimestampedRow {
  chamaId: string;
  userId: string;
  role: "owner" | "member";
  contributionAmount: string;
  joinedAt: string;
}

export interface WalletLedgerEntryRow extends DatabaseTimestampedRow {
  userId: string;
  entryType: "deposit" | "growth" | "payout" | "penalty" | "adjustment";
  amount: string;
  reference: string;
  balanceAfter: string;
  metadata: Record<string, unknown>;
}

export interface MpesaPaymentRow extends DatabaseTimestampedRow {
  userId: string;
  checkoutRequestId: string | null;
  merchantRequestId: string | null;
  phoneNumber: string;
  amount: string;
  status: PaymentStatus;
  callbackPayload: Record<string, unknown> | null;
}

export interface PayoutRow extends DatabaseTimestampedRow {
  userId: string;
  packageId: string | null;
  amount: string;
  status: PaymentStatus;
  mpesaReceipt: string | null;
}

export interface AuditLogRow extends DatabaseTimestampedRow {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
}