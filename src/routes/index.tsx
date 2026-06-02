import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Sparkles, Users, ShieldCheck, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { TIERS, formatKES } from "@/lib/tiers";
import heroImg from "@/assets/hero-growth.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Chama Invest — Watch your money grow steadily" },
      { name: "description", content: "Invest from KES 349. Pick a package, lock it for a short period, and earn 20–40% returns. Solo or as a chama, paid via M-Pesa." },
      { property: "og:title", content: "Chama Invest — Watch your money grow steadily" },
      { property: "og:description", content: "Invest from KES 349. Earn 20–40% returns. Solo or as a chama, paid via M-Pesa." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <TrustStrip />
        <Tiers />
        <HowItWorks />
        <ChamaBlock />
        <Faq />
        <CtaBlock />
      </main>
      <SiteFooter />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-16 md:grid-cols-[1.05fr_1fr] md:gap-16 md:pt-24">
        <div className="flex flex-col justify-center">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" />
            New in Kenya · Daraja-powered
          </span>
          <h1 className="mt-6 font-display text-5xl leading-[1.05] tracking-tight text-foreground sm:text-6xl md:text-7xl">
            Watch your money <span className="italic text-primary">grow steadily</span>.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">
            Pick a package from KES 349. Lock it for a week to a month. Earn 20–40% — solo, or higher as a chama. Payouts to your M-Pesa.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link to="/invest">Start investing <ArrowUpRight className="size-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link to="/how-it-works">See how it works</Link>
            </Button>
          </div>
          <dl className="mt-12 grid grid-cols-3 gap-6 border-t border-border pt-8 text-sm">
            <div>
              <dt className="text-muted-foreground">Min deposit</dt>
              <dd className="mt-1 font-display text-2xl">KES 349</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Max return</dt>
              <dd className="mt-1 font-display text-2xl">40%</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Lock</dt>
              <dd className="mt-1 font-display text-2xl">1w–1m</dd>
            </div>
          </dl>
        </div>
        <div className="relative">
          <div className="absolute inset-0 -z-10 rounded-3xl bg-mist blur-3xl opacity-60" aria-hidden />
          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-lift">
            <img
              src={heroImg}
              alt="Abstract illustration of steady financial growth"
              width={1600}
              height={1200}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute -bottom-6 -left-6 hidden rounded-2xl border border-border bg-card p-4 shadow-soft sm:block">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Today</p>
            <p className="mt-1 font-display text-2xl">{formatKES(2812)}</p>
            <p className="text-xs text-success">+ {formatKES(312)} this week</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  const items = [
    { icon: ShieldCheck, label: "M-Pesa Daraja secured" },
    { icon: TrendingUp, label: "Transparent maturity" },
    { icon: Users, label: "Chama group bonus" },
    { icon: Sparkles, label: "Pay-out in 24 hours" },
  ];
  return (
    <section className="border-y border-border bg-card/60">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-6 py-6 text-sm text-muted-foreground sm:grid-cols-4">
        {items.map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center gap-2">
            <Icon className="size-4 text-primary" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Tiers() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Packages</p>
          <h2 className="mt-2 font-display text-4xl tracking-tight md:text-5xl">Pick a tier that fits your week.</h2>
        </div>
        <p className="max-w-md text-muted-foreground">Slider moves in KES 500 increments from KES 349 to 5,000. Lock period and rate scale with the amount.</p>
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {TIERS.map((t, i) => (
          <article
            key={t.name}
            className={
              "group flex flex-col rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:shadow-lift " +
              (i === TIERS.length - 1 ? "bg-secondary text-secondary-foreground border-secondary" : "")
            }
          >
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-xl">{t.name}</h3>
              <span className={"text-xs " + (i === TIERS.length - 1 ? "text-secondary-foreground/70" : "text-muted-foreground")}>{t.lockLabel}</span>
            </div>
            <p className="mt-6 font-display text-3xl tracking-tight">{(t.rate * 100).toFixed(0)}%</p>
            <p className={"text-xs " + (i === TIERS.length - 1 ? "text-secondary-foreground/70" : "text-muted-foreground")}>projected return</p>
            <div className="mt-6 space-y-1 text-sm">
              <p>{formatKES(t.min)} – {formatKES(t.max)}</p>
              <p className={i === TIERS.length - 1 ? "text-secondary-foreground/70" : "text-muted-foreground"}>
                Chama bonus +{(t.groupBonus * 100).toFixed(0)}%
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { n: "01", t: "Pick your amount", d: "Drag the slider. We snap to KES 500 rungs and show your matching tier, lock period and projected return." },
    { n: "02", t: "Pay with M-Pesa", d: "An STK push lands on your phone. Confirm with your PIN — your package activates the moment funds clear." },
    { n: "03", t: "Watch it grow", d: "Day-by-day growth curve on your dashboard. At maturity, payout lands back in your M-Pesa automatically." },
  ];
  return (
    <section className="bg-mist/40">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">How it works</p>
        <h2 className="mt-2 max-w-2xl font-display text-4xl tracking-tight md:text-5xl">Three steps. No paperwork.</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="rounded-2xl border border-border bg-card p-8">
              <p className="font-display text-sm text-primary">{s.n}</p>
              <h3 className="mt-4 font-display text-2xl">{s.t}</h3>
              <p className="mt-3 text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ChamaBlock() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="grid gap-10 rounded-3xl border border-border bg-card p-10 md:grid-cols-[1fr_1.1fr] md:p-14">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Chama mode</p>
          <h2 className="mt-2 font-display text-4xl tracking-tight md:text-5xl">Stronger together.</h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            Form a chama with friends or family. Each member commits to a tier, and the group unlocks a higher return bracket — up to +5% over the solo rate.
          </p>
          <Button asChild className="mt-6" variant="secondary">
            <Link to="/chama">Explore chamas</Link>
          </Button>
        </div>
        <div className="rounded-2xl bg-mist/60 p-6">
          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            {[
              { l: "Members", v: "8" },
              { l: "Pooled", v: formatKES(36000) },
              { l: "Bonus", v: "+4%" },
            ].map((s) => (
              <div key={s.l} className="rounded-xl bg-card p-4">
                <p className="text-xs text-muted-foreground">{s.l}</p>
                <p className="mt-1 font-display text-2xl">{s.v}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 space-y-3">
            {["Wanjiru K.", "Brian O.", "Achieng' M.", "Kibet S."].map((n, i) => (
              <div key={n} className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 place-items-center rounded-full bg-mist font-display text-sm">{n[0]}</span>
                  <span>{n}</span>
                </div>
                <span className="text-muted-foreground">{formatKES([4500, 5000, 3500, 2500][i])}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const faqs = [
    { q: "How are returns generated?", a: "Pooled funds are deployed across trading desks and short-term portfolios managed by the company. Returns are projections at the package's lock period." },
    { q: "Can I withdraw early?", a: "Yes — early withdrawal is allowed with a 20% penalty on principal plus accrued growth. Maturity payout has zero fees." },
    { q: "Can I top up an active package?", a: "Top-ups aren't supported. You can hold multiple packages in parallel instead." },
    { q: "What does it cost?", a: "No platform fees. M-Pesa Daraja transaction charges apply on deposits and payouts." },
  ];
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">FAQ</p>
      <h2 className="mt-2 font-display text-4xl tracking-tight md:text-5xl">The fine print, plainly.</h2>
      <dl className="mt-10 grid gap-6 md:grid-cols-2">
        {faqs.map((f) => (
          <div key={f.q} className="rounded-2xl border border-border bg-card p-6">
            <dt className="font-display text-lg">{f.q}</dt>
            <dd className="mt-2 text-sm text-muted-foreground">{f.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function CtaBlock() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-24">
      <div className="rounded-3xl bg-secondary px-8 py-14 text-secondary-foreground md:px-14 md:py-20">
        <div className="grid items-end gap-8 md:grid-cols-[1.4fr_1fr]">
          <h2 className="font-display text-4xl tracking-tight md:text-5xl">
            Your first package can land<br />before lunch.
          </h2>
          <div className="flex flex-wrap items-center justify-start gap-3 md:justify-end">
            <Button asChild size="lg" variant="default">
              <Link to="/signup">Create account</Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="text-secondary-foreground hover:bg-background/10 hover:text-secondary-foreground">
              <Link to="/invest">Try the slider</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
