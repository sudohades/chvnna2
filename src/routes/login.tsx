import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { loginUserAction } from "@/lib/auth.actions";
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in — Chama Invest" },
      { name: "description", content: "Welcome back. Log in with your phone or email and PIN." },
    ],
  }),
  component: Login,
});
const navigate = useNavigate();

function Login() {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const result = await loginUserAction({
        data: {
          identifier: String(formData.get("identifier") ?? ""),
          pin: String(formData.get("pin") ?? ""),
        },
      });

      setStatus(`Welcome back, ${result.user.fullName}.`);
      form.reset();

      await navigate({
        to: "/dashboard",
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Unable to log in."
      );
    }
  }


  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-md px-6 pb-20 pt-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Welcome back</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight">Log in to your account.</h1>

          <div className="mt-8 rounded-3xl border border-border bg-card p-8">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-1.5">
                <Label htmlFor="id">Phone or email</Label>
                <Input id="identifier" name="identifier" placeholder="+254 7XX XXX XXX" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pin">4-digit PIN</Label>
                <Input id="pin" name="pin" type="password" inputMode="numeric" maxLength={4} placeholder="••••" />
              </div>
              <Button type="submit" className="w-full" size="lg">Log in</Button>
              {status ? <p className="text-sm text-success">{status}</p> : null}
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </form>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              No account yet? <Link to="/signup" className="text-primary underline-offset-4 hover:underline">Create one</Link>
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
