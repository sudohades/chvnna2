import { useEffect, useState } from "react";

import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { getCurrentUserAction } from "@/lib/auth.actions";

export function SiteHeader() {
  const [currentUser, setCurrentUser] = useState<any | null>(null);

  useEffect(() => {
    let active = true;
    void getCurrentUserAction()
      .then((u) => {
        if (active) setCurrentUser(u);
      })
      .catch(() => {
        if (active) setCurrentUser(null);
      });

    return () => {
      active = false;
    };
  }, []);

  const isAuthed = !!currentUser;


  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-md bg-secondary text-secondary-foreground font-display text-base">C</span>
          <span className="font-display text-lg tracking-tight">Chama Invest</span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <Link to="/invest" className="transition-colors hover:text-foreground" activeProps={{ className: "text-foreground" }}>
            Invest
          </Link>
          <Link to="/chama" className="transition-colors hover:text-foreground" activeProps={{ className: "text-foreground" }}>
            Chamas
          </Link>
          <Link to="/how-it-works" className="transition-colors hover:text-foreground" activeProps={{ className: "text-foreground" }}>
            How it works
          </Link>
          {isAuthed ? (
            <Link to="/dashboard" className="transition-colors hover:text-foreground" activeProps={{ className: "text-foreground" }}>
              Dashboard
            </Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-2">
          {isAuthed ? (
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/logout">Log out</Link>
            </Button>
          ) : (
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/login">Log in</Link>
            </Button>
          )}

          {isAuthed ? (
            <Button asChild size="sm">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <Button asChild size="sm">
              <Link to="/signup">Get started</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}


