import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { registerUserAction } from "@/lib/auth.actions";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create account — Chama Invest" },
      { name: "description", content: "Sign up with email, phone, name and a 4-digit PIN. M-Pesa verified." },
    ],
  }),
  component: Signup,
});

function Signup() {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setError(null);
  setStatus(null);

  const form = event.currentTarget;
  const formData = new FormData(form);

  try {
    const result = await registerUserAction({
      data: {
        fullName: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        pin: String(formData.get("pin") ?? ""),
      },
    });

    setStatus(`Account created for ${result.user.fullName}.`);

    form.reset();
  } catch (submitError) {
    setError(
      submitError instanceof Error
        ? submitError.message
        : "Unable to create account."
    );
  }
}

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto grid max-w-5xl gap-12 px-6 pb-20 pt-12 md:grid-cols-[1fr_1.1fr] md:gap-16">
          <div className="hidden md:flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Get started</p>
            <h1 className="mt-2 font-display text-5xl tracking-tight">Open your account.</h1>
            <p className="mt-4 max-w-md text-muted-foreground">A minute to sign up. Your first package can activate before lunch.</p>
            <ul className="mt-8 space-y-3 text-sm text-muted-foreground">
              <li>✓ Phone verified via M-Pesa Daraja</li>
              <li>✓ 4-digit PIN, never stored in plain text</li>
              <li>✓ Audit log for every money movement</li>
            </ul>
          </div>

          <div className="rounded-3xl border border-border bg-card p-8 md:p-10">
            <h2 className="font-display text-2xl">Create account</h2>
            <p className="mt-1 text-sm text-muted-foreground">Already have one? <Link to="/login" className="text-primary underline-offset-4 hover:underline">Log in</Link>.</p>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="name" name="name" label="Full name" placeholder="Amani Mwangi" />
                <Field id="email" name="email" label="Email" type="email" placeholder="you@example.com" />
              </div>
              <Field id="phone" name="phone" label="Phone (Safaricom)" placeholder="+254 7XX XXX XXX" />
              <Field id="pin" name="pin" label="4-digit PIN" type="password" inputMode="numeric" maxLength={4} placeholder="••••" />
              <Button type="submit" className="w-full" size="lg">Create account</Button>
              {status ? <p className="text-sm text-success">{status}</p> : null}
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <p className="text-center text-xs text-muted-foreground">By continuing you agree to our Terms and Risk Disclosure.</p>
            </form>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Field(props: { id: string; name: string; label: string; type?: string; placeholder?: string; inputMode?: any; maxLength?: number }) {
  const { id, name, label, ...rest } = props;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} {...rest} />
    </div>
  );
}
