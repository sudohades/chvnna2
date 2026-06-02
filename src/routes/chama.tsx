import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Users, Plus, ArrowRight, Copy, Shield, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  createChamaAction,
  joinChamaAction,
  getMyChamasAction,
  recordChamaContributionAction,
  removeChamaMemberAction,
} from "@/lib/chama.actions";
import { formatBonusPercent } from "@/lib/chama.config";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { formatKES } from "@/lib/tiers";
import { getCurrentUserAction } from "@/lib/auth.actions";

export const Route = createFileRoute("/chama")({
  beforeLoad: async () => {
    const currentUser = await getCurrentUserAction();
    if (!currentUser) {
      throw redirect({ to: "/login" });
    }

    return { currentUser };
  },
  head: () => ({
    meta: [
      { title: "Chamas — Chama Invest" },
      { name: "description", content: "Invest as a group. Pool members commit to a tier and unlock a higher return bracket." },
      { property: "og:title", content: "Chamas — Chama Invest" },
      { property: "og:description", content: "Stronger returns, together." },
    ],
  }),
  component: ChamaPage,
});

function ChamaPage() {
  const [creating, setCreating] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);
  const [myChamas, setMyChamas] = useState<Array<any>>([]);
  const [loadingChamas, setLoadingChamas] = useState(true);
  const [contributionInputs, setContributionInputs] = useState<Record<string, string>>({});
  const [memberRemovalErrors, setMemberRemovalErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    void getMyChamasAction()
      .then((items) => {
        if (active) {
          setMyChamas(items as Array<any>);
        }
      })
      .catch(() => {
        if (active) {
          setMyChamas([]);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingChamas(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function refreshChamas() {
    const items = await getMyChamasAction();
    setMyChamas(items as Array<any>);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Chamas</p>
              <h1 className="mt-2 font-display text-4xl tracking-tight md:text-5xl">Pool up. Earn more.</h1>
              <p className="mt-3 max-w-xl text-muted-foreground">Invite friends or family with a join code. Every active member adds to the pool and the whole chama unlocks a +2 to +5% bonus on top of the tier rate.</p>
            </div>
            <div className="flex gap-2">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setJoinError(null);
                  setJoinSuccess(null);

                  try {
                    const result = await joinChamaAction({ data: { joinCode } });
                    if (result.joined) {
                      setJoinSuccess('Joined chama successfully');
                    } else {
                      setJoinError(result.message ?? 'Unable to join');
                    }
                    setJoinCode('');
                  } catch (err) {
                    setJoinError(err instanceof Error ? err.message : String(err));
                  }
                }}
                className="flex items-center gap-2"
              >
                <Input placeholder="Join code" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} />
                <Button type="submit" variant="ghost">Join</Button>
              </form>

              <div>
                <Button onClick={() => setCreating((v) => !v)}><Plus className="size-4" /> Create chama</Button>
              </div>
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {loadingChamas ? (
              <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">Loading your chamas…</div>
            ) : myChamas.length > 0 ? (
              myChamas.map((c) => (
                <article key={c.chamaId} className="rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-center justify-between">
                    <Users className="size-5 text-primary" />
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
                      {formatBonusPercent(c.bonusRate)}
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-2xl">{c.name}</h3>
                  <p className="text-sm text-muted-foreground">{c.memberCount} members · {c.role} · {c.joinCode}</p>
                  <div className="mt-6 flex items-baseline justify-between">
                    <span className="text-xs text-muted-foreground">Pooled</span>
                    <span className="font-display text-2xl">{formatKES(c.pooledAmount)}</span>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between text-sm text-muted-foreground">
                    <span>Your contribution</span>
                    <span>{formatKES(c.contributionAmount)}</span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      className="justify-between"
                      onClick={async () => {
                        await navigator.clipboard.writeText(c.joinCode);
                      }}
                    >
                      <Copy className="size-4" /> Copy code
                    </Button>
                    <Button asChild variant="ghost" className="justify-between">
                      <Link to="/dashboard">View chama <ArrowRight className="size-4" /></Link>
                    </Button>
                  </div>

                  <form
                    className="mt-4 space-y-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const amount = Number(contributionInputs[c.chamaId] ?? 0);
                      if (!amount || amount <= 0) {
                        setCreateError("Enter a valid contribution amount.");
                        return;
                      }
                      await recordChamaContributionAction({ data: { chamaId: c.chamaId, amount } });
                      await refreshChamas();
                    }}
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor={`contrib-${c.chamaId}`}>Add contribution</Label>
                      <Input
                        id={`contrib-${c.chamaId}`}
                        inputMode="decimal"
                        placeholder="KES amount"
                        value={contributionInputs[c.chamaId] ?? ""}
                        onChange={(e) => setContributionInputs((prev) => ({ ...prev, [c.chamaId]: e.target.value }))}
                      />
                    </div>
                    <Button type="submit" className="w-full">Record contribution</Button>
                  </form>

                  {c.role === "owner" ? (
                    <div className="mt-4 rounded-xl border border-dashed border-border p-4">
                      <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
                        <Shield className="size-4" /> Owner controls
                      </div>
                      <ul className="mt-3 space-y-2 text-sm">
                        {c.members.map((member: any) => (
                          <li key={member.user_id} className="flex items-center justify-between gap-2">
                            <span>{member.full_name} · {formatKES(Number(member.contribution_amount))}</span>
                            {member.role !== "owner" ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={async () => {
                                  try {
                                    await removeChamaMemberAction({ data: { chamaId: c.chamaId, memberUserId: member.user_id } });
                                    setMemberRemovalErrors((prev) => ({ ...prev, [c.chamaId]: "" }));
                                    await refreshChamas();
                                  } catch (err) {
                                    setMemberRemovalErrors((prev) => ({
                                      ...prev,
                                      [c.chamaId]: err instanceof Error ? err.message : String(err),
                                    }));
                                  }
                                }}
                              >
                                <Trash2 className="size-4" /> Remove
                              </Button>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                      {memberRemovalErrors[c.chamaId] ? <p className="mt-2 text-xs text-destructive">{memberRemovalErrors[c.chamaId]}</p> : null}
                    </div>
                  ) : null}
                </article>
              ))
            ) : (
              <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
                You are not in any chamas yet. Create one or join with a code to get started.
              </div>
            )}
          </div>

          {creating ? (
            <section className="mt-8 rounded-2xl border border-border bg-card p-6">
              <h3 className="font-display text-xl">Create a new chama</h3>
              <form
                className="mt-4 space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setCreateError(null);
                  setCreateSuccess(null);
                  const form = e.currentTarget as HTMLFormElement;
                  const name = (form.elements.namedItem('chamaName') as HTMLInputElement).value;
                  try {
                    const res = await createChamaAction({ data: { name } });
                    setCreateSuccess(`Created chama: ${res.name} (${res.joinCode})`);
                  } catch (err) {
                    setCreateError(err instanceof Error ? err.message : String(err));
                  }
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="chamaName">Chama name</Label>
                  <Input id="chamaName" name="chamaName" placeholder="My Savings Group" />
                </div>
                <Button type="submit" className="mt-3">Create</Button>
                {createSuccess ? <p className="text-success mt-2">{createSuccess}</p> : null}
                {createError ? <p className="text-destructive mt-2">{createError}</p> : null}
              </form>
            </section>
          ) : null}

          <section className="mt-16 rounded-3xl border border-border bg-card p-10 md:p-14">
            <h2 className="font-display text-3xl tracking-tight md:text-4xl">How the chama bonus stacks</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-4">
              {[
                { t: "Starter", solo: "20%", chama: "22%" },
                { t: "Grow", solo: "28%", chama: "31%" },
                { t: "Build", solo: "34%", chama: "38%" },
                { t: "Summit", solo: "40%", chama: "45%" },
              ].map((r) => (
                <div key={r.t} className="rounded-2xl bg-mist/40 p-6">
                  <p className="font-display text-lg">{r.t}</p>
                  <div className="mt-4 flex items-baseline justify-between text-sm">
                    <span className="text-muted-foreground">Solo</span><span>{r.solo}</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between text-sm">
                    <span className="text-muted-foreground">Chama</span><span className="font-display text-xl text-primary">{r.chama}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
