import { useServerFn } from "@tanstack/react-start";
import { consoleRewardForVisit } from "@/lib/loyalty";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Check, Gift, LoaderCircle, Lock, Menu, Smartphone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { lookupCustomer, type LoyaltyCustomer } from "@/lib/loyalty.functions";
import { lookupFollowRewards } from "@/lib/follow-rewards.functions";
import { FOLLOW_PLATFORMS, FOLLOW_REWARDS, FOLLOW_REWARD_MINUTES, type FollowPlatform } from "@/lib/follow-rewards";
import cocLogo from "@/assets/coc-logo.png";

const TITLE = "Rewards — Clash of Consoles Hyderabad";
const DESC = "Enter your mobile number to see your visits, unlocked rewards and what's next at Clash of Consoles.";

export const Route = createFileRoute("/play_/rewards")({
  component: RewardsPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://www.clashofconsoles.com/play/rewards" }],
  }),
});

const REWARD_LABELS = [
  "Welcome to COC!",
  "Free 15 Min Gaming",
  "10% OFF on Gaming Session",
  "Free 15 Min Gaming",
  "Free Soft Drink",
  "15% OFF on Gaming Session",
  "Free 30 Min Gaming",
  "Free Snack",
  "20% OFF on Gaming Session",
  "Free 1 Hour Gaming",
];
const REWARD_EMOJIS = ["👑", "🎮", "⚡", "🕹️", "🎁", "🥤", "🎮", "🍟", "⚡", "🏆"];
const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

function RewardsPage() {
  return (
    <div className="rewards-theme min-h-screen bg-background px-3 pb-5 text-foreground sm:px-6">
      <header className="mx-auto flex h-20 max-w-md items-center justify-between border-b border-border px-1">
        <Link to="/play" aria-label="Back to Play" className="flex items-center">
          <img src={cocLogo} alt="Clash of Consoles Gaming Cafe" className="h-16 w-auto max-w-52 object-contain" />
        </Link>
        <Button asChild variant="ghost" size="icon" className="size-10 text-foreground" aria-label="Open Play menu">
          <Link to="/play"><Menu className="size-7" aria-hidden="true" /></Link>
        </Button>
      </header>
      <main className="mx-auto max-w-md py-3">
        <RewardsPanel />
      </main>
    </div>
  );
}

function RewardsPanel() {
  const lookupFn = useServerFn(lookupCustomer);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [customer, setCustomer] = useState<LoyaltyCustomer | null>(null);
  const followFn = useServerFn(lookupFollowRewards);
  const [followed, setFollowed] = useState<FollowPlatform[]>([]);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const [res, follow] = await Promise.all([
        lookupFn({ data: { phone } }),
        followFn({ data: { phone } }).catch(() => ({ platforms: [] as FollowPlatform[] })),
      ]);
      setFollowed(follow.platforms);
      if (!res.found || !res.customer) {
        setCustomer(null);
        setError("No visits found for this number yet.");
      } else setCustomer(res.customer);
    } catch {
      setError("Please enter a valid 10-digit mobile number.");
    } finally {
      setBusy(false);
    }
  };

  const total = customer?.totalVisits ?? 0;
  const visits = customer ? total % 10 : 0;
  const nextIdx = visits;
  const nextReward = customer ? consoleRewardForVisit(nextIdx + 1) : null;

  return (
    <div>
      <section className="rewards-passport relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 text-foreground">
        {!customer ? (
          <form onSubmit={check}>
            <div className="mb-3 flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-primary/70 bg-primary/10 text-xl" aria-hidden="true">🎁</span>
              <div>
                <h1 className="text-xl font-black">COC Rewards</h1>
                <p className="text-xs text-foreground/70">Enter your number to view your rewards.</p>
              </div>
            </div>
            <label htmlFor="rewards-phone" className="sr-only">Mobile number</label>
            <div className="flex h-11 items-center gap-2 rounded-xl border border-input bg-card px-3 text-card-foreground focus-within:ring-2 focus-within:ring-ring">
              <Smartphone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                id="rewards-phone"
                type="tel"
                inputMode="numeric"
                pattern="[0-9]{10}"
                maxLength={10}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                autoComplete="tel"
                placeholder="10-digit mobile number"
                className="min-w-0 flex-1 bg-transparent text-sm text-card-foreground outline-none placeholder:text-muted-foreground"
              />
            </div>
            <Button type="submit" disabled={busy || phone.length !== 10} className="mt-2 h-10 w-full rounded-xl text-xs font-extrabold">
              {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Gift aria-hidden="true" />}
              {busy ? "Checking…" : "View Rewards"}
              {!busy && <ArrowRight aria-hidden="true" />}
            </Button>
            {error && <p role="alert" className="mt-2 text-center text-xs text-destructive">{error}</p>}
          </form>
        ) : (
          <div>
            <div className="flex items-center gap-3 border-b border-foreground/15 pb-3">
              <span className="grid size-14 shrink-0 place-items-center rounded-full border-2 border-primary/70 bg-primary/10">
                <UserRound className="size-8" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1 className="text-xl font-black leading-tight sm:text-2xl">Welcome Back,<br />{customer.name?.split(" ")[0] || "Gamer"}! 👑</h1>
                <button type="button" onClick={() => { setCustomer(null); setPhone(""); setFollowed([]); }} className="mt-1 text-[10px] font-semibold text-cyan underline">Change number</button>
              </div>
            </div>
            <div className="grid grid-cols-2 py-3 text-center">
              <div>
                <p className="text-xs text-foreground/75">Your Visits</p>
                <p className="mt-1 text-3xl font-black">{visits} <span className="text-xl text-foreground/60">/ 10</span></p>
              </div>
              <div className="border-l border-foreground/20 pl-2">
                <p className="text-xs text-foreground/75">Next Reward</p>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold leading-tight">
                  <Gift className="size-5 shrink-0 text-orange" aria-hidden="true" />
                  {REWARD_LABELS[nextIdx] ?? "Welcome to COC!"}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-1">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className={cn("grid size-7 shrink-0 place-items-center rounded-full border text-[10px] font-bold", i < visits ? "reward-step-done border-cyan bg-cyan text-primary-foreground" : "border-foreground/30 text-foreground/65")}>
                  {i < visits ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                </span>
              ))}
            </div>
            <p className="mt-3 text-center text-[11px] font-semibold">Keep visiting to unlock more rewards! 🚀</p>
            <span className="sr-only">{nextReward?.label ?? "No reward on the next visit"}</span>
          </div>
        )}
      </section>

      <section className="mt-4">
        <h2 className="mb-2 flex items-center gap-2 text-lg font-black"><Gift className="size-5 text-orange" aria-hidden="true" /> Your Rewards</h2>
        <ul className="space-y-1.5">
          {REWARD_LABELS.map((reward, i) => {
            const done = Boolean(customer && i < visits);
            const next = Boolean(customer && i === nextIdx);
            return (
              <li key={`${i}-${reward}`} className={cn("flex h-11 items-center gap-2 rounded-xl border px-2.5 text-card-foreground", next ? "reward-next border-orange/40" : "border-input/70 bg-card")}>
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-muted text-base" aria-hidden="true">{REWARD_EMOJIS[i]}</span>
                <span className="w-[4.6rem] shrink-0 rounded-md bg-muted px-1.5 py-1 text-center text-[10px] font-bold">{ordinal(i + 1)} Visit</span>
                <span className="min-w-0 flex-1 text-[11px] font-bold leading-tight sm:text-xs">{reward}</span>
                {done ? (
                  <span className="reward-done grid size-5 shrink-0 place-items-center rounded-full" aria-label="Unlocked"><Check className="size-3.5 text-primary-foreground" aria-hidden="true" /></span>
                ) : next ? (
                  <Gift className="size-4 shrink-0 text-orange" aria-label="Next reward" />
                ) : (
                  <Lock className="size-3.5 shrink-0 text-muted-foreground/60" aria-label="Locked" />
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-center text-[9px] leading-relaxed text-muted-foreground">Earn visits and use rewards on paid console sessions starting from 4 PM on weekdays or anytime on weekends. Pass redemptions are excluded.</p>
      </section>

      <section className="mt-5">
        <h2 className="mb-1 flex items-center gap-2 text-lg font-black"><span aria-hidden="true">🎮</span> Follow for Free Gaming</h2>
        <p className="mb-2 text-[11px] text-muted-foreground">Follow us, show it at the counter and get free gaming time.</p>
        <ul className="space-y-1.5">
          {FOLLOW_PLATFORMS.map((p) => {
            const item = FOLLOW_REWARDS[p];
            const unlocked = followed.includes(p);
            return (
              <li key={p}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn("flex min-h-12 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-card-foreground", unlocked ? "reward-next border-orange/40" : "border-input/70 bg-card")}
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-md bg-muted text-base" aria-hidden="true">{item.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold leading-tight sm:text-xs">{item.action}</span>
                    <span className="block text-[10px] text-muted-foreground">
                      {unlocked ? `Free ${FOLLOW_REWARD_MINUTES} min unlocked — ask at the counter` : `Get ${FOLLOW_REWARD_MINUTES} min free gaming`}
                    </span>
                  </span>
                  {unlocked ? (
                    <span className="reward-done grid size-5 shrink-0 place-items-center rounded-full" aria-label="Unlocked"><Check className="size-3.5 text-primary-foreground" aria-hidden="true" /></span>
                  ) : (
                    <ArrowRight className="size-4 shrink-0 text-orange" aria-hidden="true" />
                  )}
                </a>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-center text-[9px] leading-relaxed text-muted-foreground">Our staff check your follow or subscription at the store and add the free time to your mobile number.</p>
      </section>
    </div>
  );
}
