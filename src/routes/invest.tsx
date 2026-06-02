import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Users, User as UserIcon, ArrowRight, CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { TIERS, formatKES, snapAmount, tierFor } from "@/lib/tiers";
import { createInvestmentOrderAction } from "@/lib/investment.actions";

export const Route = createFileRoute("/invest")({
  head: () => ({
    meta: [
      { title: "Invest — Chama Invest" },
      { name: "description", content: "Pick an amount from KES 349 to 5,000 and preview your projected growth before you pay via M-Pesa through PayHero." },
    ],
  }),
  component: InvestPage,
});

function InvestPage() {
  const [raw, setRaw] = useState(1000);
  const [mode, setMode] = useState<"solo" | "chama">("solo");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const amount = snapAmount(raw);
  const tier = tierFor(amount);
  const rate = mode === "chama" ? tier.rate + tier.groupBonus : tier.rate;
  const projected = useMemo(() => Math.round(amount * (1 + rate)), [amount, rate]);
  const earned = projected - amount;

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (!phone) { setError("Enter your Safaricom phone number."); return; }
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const result = await createInvestmentOrderAction({
        data: { amount, mode, phone, chamaId: null },
      });
      setSuccess(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment initiation failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-6 pb-20 pt-12 md:pt-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Build your package</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight md:text-5xl">How much do you want to grow?</h1>

          <div className="mt-10 grid gap-8 md:grid-cols-[1.2fr_1fr]">
            {/* ── Slider card ─────────────────────────────────────────── */}
            <div className="rounded-3xl border border-border bg-card p-8">
              <div className="flex items-baseline justify-between">
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="font-display text-5xl tracking-tight md:text-6xl">{formatKES(amount)}</p>
              </div>
              <Slider
                value={[raw]}
                min={349}
                max={5000}
                step={1}
                onValueChange={(v) => setRaw(v[0])}
                className="mt-6"
              />
              <div className="mt-3 flex justify-between text-xs text-muted-foreground">
                <span>KES 349</span>
                <span>Snaps to 500-step rungs</span>
                <span>KES 5,000</span>
              </div>

              {/* Solo / Chama toggle */}
              <div className="mt-8 flex rounded-xl bg-mist/60 p-1">
                <button
                  type="button"
                  onClick={() => setMode("solo")}
                  className={
                    "flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors " +
                    (mode === "solo" ? "bg-card shadow-soft text-foreground" : "text-muted-foreground")
                  }
                >
                  <UserIcon className="size-4" /> Solo
                </button>
                <button
                  type="button"
                  onClick={() => setMode("chama")}
                  className={
                    "flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors " +
                    (mode === "chama" ? "bg-card shadow-soft text-foreground" : "text-muted-foreground")
                  }
                >
                  <Users className="size-4" /> Chama (+{(tier.groupBonus * 100).toFixed(0)}%)
                </button>
              </div>

              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-border pt-6 text-sm">
                <div>
                  <dt className="text-muted-foreground">Tier</dt>
                  <dd className="mt-1 font-display text-xl">{tier.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Lock</dt>
                  <dd className="mt-1 font-display text-xl">{tier.lockLabel}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Rate</dt>
                  <dd className="mt-1 font-display text-xl text-primary">{(rate * 100).toFixed(0)}%</dd>
                </div>
              </dl>
            </div>

            {/* ── Summary + PayHero pay card ───────────────────────────── */}
            <aside className="rounded-3xl bg-secondary p-8 text-secondary-foreground">
              <p className="text-xs uppercase tracking-widest text-secondary-foreground/60">At maturity</p>
              <p className="mt-3 font-display text-5xl tracking-tight">{formatKES(projected)}</p>
              <p className="mt-2 text-sm text-secondary-foreground/70">
                You earn <span className="font-medium text-secondary-foreground">{formatKES(earned)}</span> over {tier.lockLabel}.
              </p>

              <div className="mt-8 space-y-3 text-sm">
                <Row label="Principal" value={formatKES(amount)} />
                <Row label="Projected growth" value={`+ ${formatKES(earned)}`} positive />
                <Row label="Early-withdraw penalty" value="20%" muted />
                <Row label="Payout" value="M-Pesa, auto" muted />
                <Row label="Payment via" value="PayHero" muted />
              </div>

              {/* ── Phone & pay form ──── */}
              {success ? (
                <div className="mt-8 rounded-2xl bg-background/10 p-5 text-center">
                  <CheckCircle className="mx-auto size-8 text-success" />
                  <p className="mt-3 text-sm font-medium">{success}</p>
                  <p className="mt-1 text-xs text-secondary-foreground/70">
                    Enter your M-Pesa PIN when prompted. Your dashboard updates once confirmed.
                  </p>
                  <Button asChild variant="ghost" className="mt-4 w-full text-secondary-foreground hover:bg-background/10">
                    <Link to="/dashboard">Go to dashboard <ArrowRight className="size-4" /></Link>
                  </Button>
                </div>
              ) : (
                <form className="mt-8 space-y-4" onSubmit={handlePay}>
                  <div className="space-y-1.5">
                    <Label htmlFor="invest-phone" className="text-secondary-foreground/80 text-xs uppercase tracking-widest">
                      Safaricom number
                    </Label>
                    <Input
                      id="invest-phone"
                      name="phone"
                      type="tel"
                      placeholder="+254 7XX XXX XXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="bg-background/10 border-background/20 text-secondary-foreground placeholder:text-secondary-foreground/40"
                    />
                  </div>

                  {error && <p className="text-xs text-destructive">{error}</p>}

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    size="lg"
                  >
                    {submitting ? (
                      <><Loader2 className="size-4 animate-spin" /> Sending STK push…</>
                    ) : (
                      <>Pay {formatKES(amount)} via M-Pesa <ArrowRight className="size-4" /></>
                    )}
                  </Button>
                  <p className="text-center text-xs text-secondary-foreground/60">
                    Powered by PayHero · M-Pesa STK Push
                  </p>
                  <p className="text-center text-xs text-secondary-foreground/50">
                    Don't have an account?{" "}
                    <Link to="/signup" className="underline underline-offset-2 hover:text-secondary-foreground">
                      Sign up first
                    </Link>
                  </p>
                </form>
              )}
            </aside>
          </div>

          {/* ── All tiers table ───────────────────────────────────────── */}
          <div className="mt-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">All tiers</p>
            <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
              <table className="w-full text-left text-sm">
                <thead className="bg-mist/40 text-muted-foreground">
                  <tr>
                    <Th>Tier</Th><Th>Amount</Th><Th>Lock</Th><Th>Solo</Th><Th>Chama</Th>
                  </tr>
                </thead>
                <tbody>
                  {TIERS.map((t) => (
                    <tr key={t.name} className={"border-t border-border " + (t.name === tier.name ? "bg-mist/30" : "")}>
                      <Td className="font-display text-base">{t.name}</Td>
                      <Td>{formatKES(t.min)} – {formatKES(t.max)}</Td>
                      <Td>{t.lockLabel}</Td>
                      <Td>{(t.rate * 100).toFixed(0)}%</Td>
                      <Td className="text-primary">{((t.rate + t.groupBonus) * 100).toFixed(0)}%</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Row({ label, value, positive, muted }: { label: string; value: string; positive?: boolean; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-background/10 pb-2 last:border-0">
      <span className="text-secondary-foreground/70">{label}</span>
      <span className={positive ? "text-success" : muted ? "text-secondary-foreground/70" : "text-secondary-foreground"}>{value}</span>
    </div>
  );
}
function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-5 py-3 text-xs font-semibold uppercase tracking-widest">{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={"px-5 py-4 " + className}>{children}</td>;
}
