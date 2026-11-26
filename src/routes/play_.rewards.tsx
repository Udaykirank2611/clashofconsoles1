import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Check, Gift, Lock, User } from "lucide-react";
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
    <div className="min-h-screen px-4 pb-16 pt-6" style={{ background: "linear-gradient(180deg,#0b0630 0%,#1a0f55 100%)" }}>
      <div className="mx-auto flex max-w-xl items-center justify-between pb-6">
        <img src={cocLogo} alt="Clash of Consoles" className="h-14 w-auto" />
        <Link to="/play" className="inline-flex items-center gap-1 text-sm font-semibold text-white/80 hover:text-white">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back
        </Link>
      </div>
      <RewardsPanel />
    </div>
  );
}

/** Visit-by-visit rewards ladder shown on the Rewards panel (10-visit cycle). */
const REWARDS_LIST = [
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
const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

function RewardsPanel() {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [customer, setCustomer] = useState<LoyaltyCustomer | null>(null);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await lookupCustomer({ data: { phone } });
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
  const visits = customer ? (total > 0 && total % 10 === 0 ? 10 : total % 10) : 0;
  const nextIdx = visits < 10 ? visits : -1;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="rounded-3xl border border-primary/40 p-6 text-white shadow-2xl sm:p-8" style={{ background: "linear-gradient(135deg,#1b1060 0%,#2a1580 55%,#120a45 100%)" }}>
        {!customer ? (
          <form onSubmit={check}>
            <p className="text-xl font-black">Check your rewards</p>
            <p className="mt-1 text-sm text-white/70">
              Enter the mobile number you book with to see your visits and rewards.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                type="tel"
                inputMode="numeric"
                maxLength={14}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, ""))}
                autoComplete="tel"
                placeholder="10-digit mobile number"
                className="flex-1 w-full rounded-2xl border border-white/30 bg-white px-4 py-3 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-amber-300"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-2xl bg-primary px-6 py-3 text-sm font-black uppercase tracking-[0.18em] text-primary-foreground disabled:opacity-60"
              >
                {busy ? "Checking…" : "Show rewards"}
              </button>
            </div>
            {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
          </form>
        ) : (
          <div>
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-white/60 bg-white/10">
                <User className="size-8" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-2xl font-black leading-tight">
                  Welcome Back, {customer.name?.split(" ")[0] || "Gamer"}! 👑
                </p>
                <button
                  type="button"
                  onClick={() => { setCustomer(null); setPhone(""); }}
                  className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-white/70 hover:text-primary"
                >
                  Change number
                </button>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/20 pt-5 text-center">
              <div>
                <p className="text-sm text-white/70">Your Visits</p>
                <p className="mt-1 text-4xl font-black">
                  {visits} <span className="text-2xl text-white/70">/ 10</span>
                </p>
              </div>
              <div className="border-l border-white/20">
                <p className="text-sm text-white/70">Next Reward</p>
                <p className="mt-2 flex items-center justify-center gap-2 text-base font-black sm:text-lg">
                  <Gift className="size-6 text-primary" aria-hidden="true" />
                  {nextIdx >= 0 ? REWARDS_LIST[nextIdx] : "All unlocked!"}
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-1.5 sm:gap-2">
              {Array.from({ length: 10 }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "grid size-7 place-items-center rounded-full border-2 text-xs font-bold sm:size-9",
                    i < visits ? "border-white bg-blue-500 text-white" : "border-white/50 text-white/80",
                  )}
                >
                  {i < visits ? <Check className="size-4" aria-hidden="true" /> : i + 1}
                </span>
              ))}
            </div>
            <p className="mt-5 text-center text-sm font-semibold">Keep visiting to unlock more rewards! 🚀</p>
          </div>
        )}
      </div>

      <div className="rounded-3xl bg-white p-5 text-slate-900 shadow-2xl sm:p-6">
        <p className="flex items-center gap-2 text-xl font-black">
          <Gift className="size-6 text-red-500" aria-hidden="true" /> Your Rewards
        </p>
        <ul className="mt-4 space-y-2">
          {REWARDS_LIST.map((r, i) => {
            const done = customer && i < visits;
            const next = customer && i === nextIdx;
            return (
              <li
                key={i}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border px-3 py-2.5",
                  next ? "border-amber-300 bg-amber-100" : "border-slate-200 bg-white",
                )}
              >
                <span className="w-20 shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-center text-xs font-bold text-slate-600">
                  {ordinal(i + 1)} Visit
                </span>
                <span className="flex-1 text-sm font-semibold">{r}</span>
                {done ? (
                  <span className="grid size-6 place-items-center rounded-full bg-green-500 text-white">
                    <Check className="size-4" aria-hidden="true" />
                  </span>
                ) : next ? (
                  <Gift className="size-5 text-red-500" aria-hidden="true" />
                ) : (
                  <Lock className="size-5 text-slate-400" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

