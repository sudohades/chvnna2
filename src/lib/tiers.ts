export interface Tier {
  name: string;
  min: number;
  max: number;
  lockDays: number;
  lockLabel: string;
  rate: number; // decimal e.g. 0.20
  groupBonus: number;
}

export const TIERS: Tier[] = [
  { name: "Starter", min: 349, max: 999, lockDays: 7, lockLabel: "1 week", rate: 0.2, groupBonus: 0.02 },
  { name: "Grow", min: 1000, max: 2499, lockDays: 14, lockLabel: "2 weeks", rate: 0.28, groupBonus: 0.03 },
  { name: "Build", min: 2500, max: 4499, lockDays: 21, lockLabel: "3 weeks", rate: 0.34, groupBonus: 0.04 },
  { name: "Summit", min: 4500, max: 5000, lockDays: 30, lockLabel: "1 month", rate: 0.4, groupBonus: 0.05 },
];

export function tierFor(amount: number): Tier {
  return TIERS.find((t) => amount >= t.min && amount <= t.max) ?? TIERS[0];
}

export function formatKES(n: number): string {
  return new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(n);
}

/** Slider increments: 349 floor, then 500-step rungs up to 5000. */
export function snapAmount(value: number): number {
  if (value <= 349) return 349;
  if (value >= 5000) return 5000;
  // Snap to nearest 500 above 349
  const stepped = Math.round(value / 500) * 500;
  return Math.min(5000, Math.max(500, stepped));
}
