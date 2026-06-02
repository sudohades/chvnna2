import { createFileRoute, Link } from "@tanstack/react-router";
import { Smartphone, SlidersHorizontal, TrendingUp, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How it works — Chama Invest" },
      { name: "description", content: "From signup to payout in four steps. M-Pesa native, transparent maturity, no hidden fees." },
      { property: "og:title", content: "How it works — Chama Invest" },
      { property: "og:description", content: "Signup, pick, pay, payout." },
    ],
  }),
  component: HowItWorks,
});

const STEPS = [
  { icon: Smartphone, t: "Sign up in 60 seconds", d: "Email, phone, name, 4-digit PIN. We verify your phone with a Daraja STK push." },
  { icon: SlidersHorizontal, t: "Pick a package", d: "Drag the slider between KES 349 and 5,000 in 500-step rungs. See the lock period and projected return live." },
  { icon: Wallet, t: "Pay with M-Pesa", d: "Confirm the STK push on your phone. The package activates the moment funds clear." },
  { icon: TrendingUp, t: "Watch and collect", d: "Day-by-day growth on your dashboard. At maturity, the payout lands back in your M-Pesa." },
];

function HowItWorks() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-6 pb-20 pt-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">How it works</p>
          <h1 className="mt-2 font-display text-5xl tracking-tight">From signup to payout in four steps.</h1>

          <ol className="mt-12 space-y-6">
            {STEPS.map((s, i) => (
              <li key={s.t} className="rounded-2xl border border-border bg-card p-8">
                <div className="flex items-start gap-6">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-mist text-primary">
                    <s.icon className="size-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Step {String(i + 1).padStart(2, "0")}</p>
                    <h2 className="mt-1 font-display text-2xl">{s.t}</h2>
                    <p className="mt-2 text-muted-foreground">{s.d}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-12 rounded-3xl bg-secondary p-10 text-secondary-foreground">
            <h2 className="font-display text-3xl">Risk and withdrawal, plainly.</h2>
            <ul className="mt-6 space-y-3 text-sm text-secondary-foreground/80">
              <li>· Funds are locked for the package's period — Starter to Summit, 1 week to 1 month.</li>
              <li>· Early withdrawal is allowed at any time with a 20% penalty on principal + accrued growth.</li>
              <li>· Returns are projections from our trading and portfolio management. Investing carries risk.</li>
              <li>· Top-ups aren't supported — hold multiple packages instead.</li>
            </ul>
            <Button asChild className="mt-8" size="lg">
              <Link to="/invest">Try the slider</Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
