export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-secondary text-secondary-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 md:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-md bg-background/10 font-display text-base">C</span>
            <span className="font-display text-lg">Chama Invest</span>
          </div>
          <p className="text-sm text-secondary-foreground/70 max-w-xs">Watch your money grow steadily. Built for the Kenyan saver.</p>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-secondary-foreground/60">Product</h4>
          <ul className="mt-4 space-y-2 text-sm text-secondary-foreground/80">
            <li>Investment packages</li>
            <li>Chama groups</li>
            <li>Maturity calendar</li>
            <li>Early withdrawal</li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-secondary-foreground/60">Company</h4>
          <ul className="mt-4 space-y-2 text-sm text-secondary-foreground/80">
            <li>About</li>
            <li>How returns are generated</li>
            <li>Security</li>
            <li>Contact</li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-secondary-foreground/60">Legal</h4>
          <ul className="mt-4 space-y-2 text-sm text-secondary-foreground/80">
            <li>Terms</li>
            <li>Privacy</li>
            <li>Risk disclosure</li>
            <li>CMA compliance</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-background/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-5 text-xs text-secondary-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Chama Invest. Pay-ins via M-Pesa Daraja.</p>
          <p>Investments carry risk. Returns are projections, not guarantees.</p>
        </div>
      </div>
    </footer>
  );
}
