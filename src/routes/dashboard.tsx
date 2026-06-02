import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowRight, Calendar, Wallet, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { formatKES } from "@/lib/tiers";
import { getCurrentUserAction } from "@/lib/auth.actions";
import { getDashboardReportAction } from "@/lib/dashboard.actions";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: async () => {
    const currentUser = await getCurrentUserAction();
    if (!currentUser) {
      throw redirect({ to: "/login" });
    }

    return { currentUser };
  },
  head: () => ({
    meta: [
      { title: "Dashboard — Chama Invest" },
      { name: "description", content: "Track your active packages, growth curve, maturity dates, and transaction history." },
      { property: "og:title", content: "Dashboard — Chama Invest" },
      { property: "og:description", content: "Your portfolio, day-by-day." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { currentUser } = Route.useRouteContext();
  const [report, setReport] = useState<any | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void getDashboardReportAction()
      .then((data) => {
        if (active) {
          setReport(data);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : String(error));
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const summary = report?.summary ?? { principal: 0, growth: 0, total: 0, activePackageCount: 0 };
  const packages = report?.packages ?? [];
  const history = report?.transactionHistory ?? [];
  const auditTrail = report?.auditTrail ?? [];
  const growthSeries = report?.growthSeries ?? [];
  const nextMaturity = report?.nextMaturity ?? null;
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Portfolio</p>
              <h1 className="mt-2 font-display text-4xl tracking-tight md:text-5xl">Welcome back, {currentUser.fullName}.</h1>
            </div>
            <Button asChild size="lg">
              <Link to="/invest">New package <ArrowRight className="size-4" /></Link>
            </Button>
          </div>

          {loadError ? <p className="mt-4 text-sm text-destructive">{loadError}</p> : null}

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <Stat icon={Wallet} label="Total balance" value={formatKES(summary.total)} note="Principal + projected growth so far" highlight />
            <Stat icon={TrendingUp} label="Earned" value={formatKES(summary.growth)} note={`Across ${summary.activePackageCount} active packages`} />
            <Stat
              icon={Calendar}
              label="Next maturity"
              value={nextMaturity ? `${nextMaturity.daysRemaining} days` : "No active package"}
              note={nextMaturity ? `${nextMaturity.label} · ${formatKES(nextMaturity.amount)}` : "Create a package to see maturity timing"}
            />
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <article className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-2xl">Growth, last 30 days</h2>
                <span className="text-sm text-success">+ {formatKES(summary.growth)}</span>
              </div>
              <GrowthChart series={growthSeries} />
            </article>

            <article className="rounded-2xl border border-border bg-card p-6">
              <h2 className="font-display text-2xl">Active packages</h2>
              <ul className="mt-4 space-y-3">
                {packages.length > 0 ? packages.map((p: any) => {
                  return (
                    <li key={p.id} className="rounded-xl border border-border p-4">
                      <div className="flex items-baseline justify-between">
                        <p className="font-display text-lg">{p.tier} <span className="text-xs text-muted-foreground">· {p.status}</span></p>
                        <p className="text-sm">{formatKES(p.amount)}</p>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-mist">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${p.progress}%` }} />
                      </div>
                      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                        <span>{p.daysElapsed}/{p.lockDays} days · {(p.rate * 100).toFixed(0)}%</span>
                        <span className="text-success">+ {formatKES(p.earned)}</span>
                      </div>
                    </li>
                  );
                }) : (
                  <li className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                    No active packages yet. Start one from the invest page.
                  </li>
                )}
              </ul>
            </article>
          </div>

          <article className="mt-8 rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl">Transaction history</h2>
            <ul className="mt-4 divide-y divide-border">
              {history.length > 0 ? history.map((h: any) => (
                <li key={h.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium">{h.reference}</p>
                    <p className="text-xs text-muted-foreground">{new Date(h.created_at).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className={Number(h.amount) >= 0 ? "text-success" : "text-foreground"}>{Number(h.amount) >= 0 ? "+" : "-"}{formatKES(Math.abs(Number(h.amount)))}</p>
                    <p className="text-xs text-muted-foreground">Balance: {formatKES(Number(h.balance_after))}</p>
                  </div>
                </li>
              )) : (
                <li className="py-4 text-sm text-muted-foreground">No transaction entries yet.</li>
              )}
            </ul>
          </article>

          <article className="mt-8 rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl">Audit trail</h2>
            <p className="mt-1 text-sm text-muted-foreground">Support and debugging visibility for your latest account actions.</p>
            <ul className="mt-4 divide-y divide-border">
              {auditTrail.length > 0 ? auditTrail.map((entry: any) => (
                <li key={entry.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{entry.action}</p>
                      <p className="text-xs text-muted-foreground">{entry.entity_type} · {entry.entity_id}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">{new Date(entry.created_at).toLocaleString()}</p>
                  </div>
                </li>
              )) : (
                <li className="py-4 text-sm text-muted-foreground">No audit entries yet.</li>
              )}
            </ul>
          </article>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Stat({ icon: Icon, label, value, note, highlight }: { icon: any; label: string; value: string; note: string; highlight?: boolean }) {
  return (
    <div className={"rounded-2xl border p-6 " + (highlight ? "border-secondary bg-secondary text-secondary-foreground" : "border-border bg-card")}>
      <div className="flex items-center gap-2 text-xs uppercase tracking-widest opacity-70">
        <Icon className="size-4" /> {label}
      </div>
      <p className="mt-3 font-display text-4xl tracking-tight">{value}</p>
      <p className={"mt-2 text-xs " + (highlight ? "text-secondary-foreground/70" : "text-muted-foreground")}>{note}</p>
    </div>
  );
}

function GrowthChart({ series }: { series: Array<{ dayLabel: string; value: number }> }) {
  const points = series.length > 0 ? series.map((entry) => entry.value) : Array.from({ length: 30 }, (_, i) => 1000 + i * 10);
  const min = Math.min(...points);
  const max = Math.max(...points);
  const w = 600;
  const h = 220;
  const path = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - ((p - min) / (max - min)) * (h - 20) - 10;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const area = path + ` L${w},${h} L0,${h} Z`;
  return (
    <div className="mt-6 overflow-hidden">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-56 w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#g)" />
        <path d={path} stroke="var(--primary)" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <div className="mt-3 flex justify-between text-xs text-muted-foreground">
        <span>{series[0]?.dayLabel ?? "30 days ago"}</span><span>{series[series.length - 1]?.dayLabel ?? "Today"}</span>
      </div>
    </div>
  );
}
