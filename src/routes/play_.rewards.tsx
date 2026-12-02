import { useServerFn } from "@tanstack/react-start";
import { consoleRewardForVisit } from "@/lib/loyalty";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Gift, Lock, Smartphone, Sparkles, Trophy, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { lookupCustomer, type LoyaltyCustomer } from "@/lib/loyalty.functions";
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
  }),
});

function RewardsPage() {
  return (
    <div className="rewards-theme min-h-screen bg-background px-4 pb-12 pt-5 text-foreground sm:px-8">
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-border pb-4">
        <Link to="/play" className="flex items-center gap-3" aria-label="Clash of Consoles — Play">
          <img src={cocLogo} alt="Clash of Consoles" className="h-16 w-16 object-contain sm:h-20 sm:w-20" />
          <span className="hidden text-sm font-extrabold leading-relaxed sm:block">CLASH OF<br /><span className="text-cyan">CONSOLES</span></span>
        </Link>
        <Button asChild variant="outline" className="border-border bg-surface text-foreground">
          <Link to="/play"><ArrowLeft aria-hidden="true" /> Back to Play</Link>
        </Button>
      </header>
      <main className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-4 py-8 sm:py-10">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase text-cyan"><Sparkles className="size-4" aria-hidden="true" /> COC Rewards Club</p>
            <h1 className="mt-3 text-3xl font-black tracking-normal sm:text-5xl">More play. <span className="text-orange">More perks.</span></h1>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">Your next visit could be your next reward. 🎮</p>
          </div>
          <span aria-hidden="true" className="hidden -rotate-12 text-6xl sm:block">🏆</span>
        </div>
        <RewardsPanel />
        <p className="mt-10 text-center text-xs font-semibold text-muted-foreground">Made for our players. With love, COC. 💜</p>
      </main>
    </div>
  );
}

/** Visit-by-visit rewards ladder shown on the Rewards panel (10-visit cycle). */
const REWARDS_LIST = Array.from({ length: 10 }, (_, i) => consoleRewardForVisit(i + 1)?.label ?? "Welcome to COC!");
const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
const REWARD_EMOJIS = ["👋", "🎮", "⚡", "🕹️", "🥤", "🔥", "⏱️", "🍟", "💎", "🏆"];

function RewardsPanel() {
  const lookupFn = useServerFn(lookupCustomer);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [customer, setCustomer] = useState<LoyaltyCustomer | null>(null);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await lookupFn({ data: { phone } });
      if (!res.found || !res.customer) {
        setCustomer(null);
        setError("No visits found for this number yet. Book your first session to start earning!");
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

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
      <section className="rewards-passport relative overflow-hidden rounded-3xl border border-border bg-surface p-6 sm:p-8 lg:sticky lg:top-8">
        <div className="mb-8 flex items-center justify-between border-b border-foreground/15 pb-4">
          <span className="flex items-center gap-2 text-xs font-extrabold uppercase text-cyan"><Trophy className="size-4" aria-hidden="true" /> Player Passport</span>
          <span className="text-xs font-semibold text-foreground/60">10 visits · 10 milestones</span>
        </div>
        {!customer ? (
          <form onSubmit={check}>
            <span className="mb-5 block text-5xl" aria-hidden="true">🎁</span>
            <h2 className="text-2xl font-black tracking-normal sm:text-3xl">Good times.<br />Great rewards.</h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-foreground/70">
              Enter your mobile number to find your visits and unlocked rewards.
            </p>
            <label htmlFor="rewards-phone" className="mt-7 block text-xs font-bold text-foreground/80">Mobile number</label>
            <div className="mt-2 flex h-14 items-center gap-3 rounded-lg border border-input bg-card px-4 text-card-foreground focus-within:ring-2 focus-within:ring-ring">
              <Smartphone className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                id="rewards-phone"
                type="tel"
                inputMode="numeric"
                maxLength={14}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, ""))}
                autoComplete="tel"
                placeholder="Your 10-digit mobile number"
                className="min-w-0 flex-1 bg-transparent py-3 text-base text-card-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-none"
              />
            </div>
            <Button type="submit" disabled={busy} className="mt-3 h-12 w-full rounded-lg text-sm font-extrabold">
              {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Gift aria-hidden="true" />}
              {busy ? "Checking…" : "Unlock my rewards"}
              {!busy && <ArrowRight aria-hidden="true" />}
            </Button>
            {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
            <div className="mt-7 flex items-center gap-3 border-t border-foreground/15 pt-5">
              <span className="text-2xl" aria-hidden="true">✨</span>
              <p className="text-xs leading-relaxed text-foreground/65">Gaming time, tasty treats & more.<br /><span className="font-bold text-foreground/90">Only paid PS5 and GTA VI console visits count.</span></p>
            </div>
          </form>
        ) : (
          <div>
            <div className="flex items-center gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-full border border-cyan/40 bg-cyan/10 text-3xl" aria-hidden="true">
                😎
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-2xl font-black leading-tight">
                  Welcome Back, {customer.name?.split(" ")[0] || "Gamer"}! 👑
                </p>
                <Button
                  variant="link"
                  type="button"
                  onClick={() => { setCustomer(null); setPhone(""); }}
                  className="mt-1 h-auto p-0 text-xs font-semibold text-cyan"
                >
                  Change number
                </Button>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-foreground/20 pt-5 text-center">
              <div>
                <p className="text-sm text-foreground/70">Your Visits</p>
                <p className="mt-1 text-4xl font-black">
                  {visits} <span className="text-2xl text-foreground/50">/ 10</span>
                </p>
              </div>
              <div className="border-l border-foreground/20 pl-3">
                <p className="text-sm text-foreground/70">Next Reward</p>
                <p className="mt-2 flex items-center justify-center gap-2 text-base font-black sm:text-lg">
                  <Gift className="size-6 shrink-0 text-orange" aria-hidden="true" />
                  {nextIdx >= 0 ? REWARDS_LIST[nextIdx] : "All unlocked!"}
                </p>
              </div>
            </div>
            <div className="mt-7 grid grid-cols-5 justify-items-center gap-3">
              {Array.from({ length: 10 }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "grid size-10 place-items-center rounded-full border-2 text-sm font-bold",
                    i < visits ? "border-cyan bg-cyan text-primary-foreground" : "border-foreground/25 text-foreground/60",
                  )}
                >
                  {i < visits ? <Check className="size-4" aria-hidden="true" /> : i + 1}
                </span>
              ))}
            </div>
            <p className="mt-5 text-center text-sm font-semibold">Only paid console bookings starting at or after 4 PM count and redeem rewards. Happy-hour bookings (10 AM–4 PM) are excluded. Rewards apply only on their matching visit. Your cycle restarts after visit 10. 🚀</p>
          </div>
        )}
      </section>

      <section className="min-w-0">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl font-black tracking-normal"><Gift className="size-5 text-orange" aria-hidden="true" /> Your reward trail</h2>
          <span className="text-xs font-semibold text-muted-foreground">01 — 10</span>
        </div>
        <ul className="space-y-2.5">
          {REWARDS_LIST.map((r, i) => {
            const done = customer && i < visits;
            const next = customer && i === nextIdx;
            return (
              <li
                key={i}
                className={cn(
                  "group flex min-h-20 items-center gap-3 rounded-lg border p-3 text-card-foreground transition-transform motion-safe:hover:translate-x-1 sm:gap-4 sm:p-4",
                  next ? "border-orange bg-card ring-2 ring-orange/40" : "border-input bg-card",
                )}
              >
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-lg text-2xl", done ? "bg-cyan/15" : "bg-muted")} aria-hidden="true">
                  {REWARD_EMOJIS[i]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-[10px] font-extrabold uppercase text-muted-foreground">{ordinal(i + 1)} Visit{next ? " · Up next" : done ? " · Past visit" : ""}</p>
                  <p className="text-sm font-extrabold leading-snug">{r}</p>
                </div>
                {done ? (
                  <span aria-label="Past visit" className="grid size-7 shrink-0 place-items-center rounded-full bg-cyan text-primary-foreground">
                    <Check className="size-4" aria-hidden="true" />
                  </span>
                ) : next ? (
                  <Gift className="size-5 shrink-0 text-orange" aria-label="Next reward" />
                ) : (
                  <Lock className="size-4 shrink-0 text-muted-foreground/60" aria-label="Locked" />
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

