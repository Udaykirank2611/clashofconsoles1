import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  CalendarCheck,
  Gamepad2,
  Star,
  Ticket,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { AmbientBackground } from "@/components/site/AmbientBackground";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { Reveal } from "@/components/site/primitives";
import { TiltCard } from "@/components/site/TiltCard";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Check, Gift, Lock, User } from "lucide-react";
import { lookupCustomer, type LoyaltyCustomer } from "@/lib/loyalty.functions";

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
    <div className="mt-10 space-y-5">
      <div className="gradient-ring rounded-3xl border border-border bg-surface/90 p-6 backdrop-blur-xl sm:p-8">
        {!customer ? (
          <form onSubmit={check}>
            <p className="text-xl font-black">Check your rewards</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter the mobile number you book with to see your visits and rewards.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                type="tel"
                inputMode="numeric"
                maxLength={14}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="flex-1 rounded-2xl border border-border bg-surface-2 px-4 py-3 text-base outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-2xl bg-primary px-6 py-3 text-sm font-black uppercase tracking-[0.18em] text-primary-foreground disabled:opacity-60"
              >
                {busy ? "Checking…" : "Show rewards"}
              </button>
            </div>
            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
          </form>
        ) : (
          <div>
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-primary/60 bg-surface-2">
                <User className="size-8" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-2xl font-black leading-tight">
                  Welcome Back, {customer.name?.split(" ")[0] || "Gamer"}! 👑
                </p>
                <button
                  type="button"
                  onClick={() => { setCustomer(null); setPhone(""); }}
                  className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground hover:text-primary"
                >
                  Change number
                </button>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5 text-center">
              <div>
                <p className="text-sm text-muted-foreground">Your Visits</p>
                <p className="mt-1 text-4xl font-black">
                  {visits} <span className="text-2xl text-muted-foreground">/ 10</span>
                </p>
              </div>
              <div className="border-l border-border">
                <p className="text-sm text-muted-foreground">Next Reward</p>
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
                    i < visits ? "border-cyan bg-cyan text-background" : "border-border text-muted-foreground",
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

      <div className="rounded-3xl border border-border bg-surface/80 p-5 backdrop-blur-xl sm:p-6">
        <p className="flex items-center gap-2 text-xl font-black">
          <Gift className="size-6 text-primary" aria-hidden="true" /> Your Rewards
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
                  next ? "border-primary/60 bg-primary/15" : "border-border bg-surface-2/60",
                )}
              >
                <span className="w-20 shrink-0 rounded-lg bg-surface px-2 py-1 text-center text-xs font-bold text-muted-foreground">
                  {ordinal(i + 1)} Visit
                </span>
                <span className="flex-1 text-sm font-semibold">{r}</span>
                {done ? (
                  <span className="grid size-6 place-items-center rounded-full bg-cyan text-background">
                    <Check className="size-4" aria-hidden="true" />
                  </span>
                ) : next ? (
                  <Gift className="size-5 text-primary" aria-hidden="true" />
                ) : (
                  <Lock className="size-5 text-muted-foreground" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

const TITLE = "Play — Clash of Consoles Hyderabad";
const DESC =
  "Five quick ways into Clash of Consoles: book a bay, check your rewards, browse the food menu, leave a Google review and see every game in our library.";

/**
 * Google review link for the "Google Review" card.
 * Paste the share link here as soon as it's ready — the card opens it in a new tab.
 */
const GOOGLE_REVIEW_URL = "";

export const Route = createFileRoute("/play")({
  component: PlayPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: "https://www.clashofconsoles.com/play" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: "https://www.clashofconsoles.com/play" }],
  }),
});

/** Shared surface for every card on the page. */
const CARD =
  "relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface/80 px-6 py-7 text-left backdrop-blur-xl transition-colors duration-500 group-hover/tilt:border-primary/50 sm:px-8 sm:py-9";

function CardFace({
  Icon,
  label,
  blurb,
  action,
}: {
  Icon: LucideIcon;
  label: string;
  blurb: string;
  action: string;
}) {
  return (
    <>
      <span className="grid size-14 place-items-center rounded-2xl border border-border bg-surface-2 text-cyan transition-colors duration-500 group-hover/tilt:border-cyan/50">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <span className="mt-5 block text-xl font-black tracking-tight sm:text-2xl">{label}</span>
      <span className="mt-2 block flex-1 text-sm leading-relaxed text-muted-foreground">
        {blurb}
      </span>
      <span className="mt-6 inline-flex items-center gap-1.5 text-[0.7rem] font-black uppercase tracking-[0.22em] text-primary">
        {action}
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </span>
    </>
  );
}

function PlayPage() {
  const [showRewards, setShowRewards] = useState(false);
  return (
    <div className="theme-neon-pink relative min-h-screen bg-background text-foreground">
      <AmbientBackground />
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-28 pt-56 sm:px-6 sm:pt-60">
        <Reveal>
          <p className="text-[0.65rem] font-black uppercase tracking-[0.3em] text-primary">
            Clash of Consoles
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-black leading-[1.05] sm:text-6xl">
            Pick how you want to{" "}
            <span className="text-gradient">play</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Everything you need in one screen — grab a bay, eat something, see what&apos;s on the
            floor, and tell the world how it went.
          </p>
        </Reveal>

        {showRewards && <RewardsPanel />}

        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {/* 1 — Book Now */}
          <Reveal as="li" className="sm:col-span-2 lg:col-span-3">
            <TiltCard max={7} glare contentClassName="group/tilt h-full">
              <Link to="/book" className={cn(CARD, "gradient-ring !bg-surface")}>
                <CardFace
                  Icon={CalendarCheck}
                  label="Book Now"
                  blurb="Reserve a PS5 bay, cockpit, VR rig, snooker table or the private theatre in a few taps."
                  action="Start booking"
                />
              </Link>
            </TiltCard>
          </Reveal>

          {/* 2 — Rewards */}
          <Reveal as="li" delay={70}>
            <TiltCard max={9} glare contentClassName="group/tilt h-full">
              <button
                type="button"
                className={CARD}
                onClick={() => {
                  setShowRewards(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <CardFace
                  Icon={Ticket}
                  label="Rewards"
                  blurb="Loyalty free time and rewards you've earned from your visits."
                  action="Open"
                />
              </button>
            </TiltCard>
          </Reveal>

          {/* 3 — Menu */}
          <Reveal as="li" delay={140}>
            <TiltCard max={9} glare contentClassName="group/tilt h-full">
              <Link to="/menu" className={CARD}>
                <CardFace
                  Icon={UtensilsCrossed}
                  label="Menu"
                  blurb="Kitchen-fresh food and cold drinks, delivered straight to your bay."
                  action="See menu"
                />
              </Link>
            </TiltCard>
          </Reveal>

          {/* 4 — Google Review */}
          <Reveal as="li" delay={210}>
            <TiltCard max={9} glare contentClassName="group/tilt h-full">
              {GOOGLE_REVIEW_URL ? (
                <a
                  href={GOOGLE_REVIEW_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={CARD}
                >
                  <CardFace
                    Icon={Star}
                    label="Google Review"
                    blurb="Spent a good session? A minute on Google helps other players find us."
                    action="Leave a review"
                  />
                </a>
              ) : (
                <button type="button" className={CARD}>
                  <CardFace
                    Icon={Star}
                    label="Google Review"
                    blurb="Spent a good session? A minute on Google helps other players find us."
                    action="Leave a review"
                  />
                </button>
              )}
            </TiltCard>
          </Reveal>

          {/* 5 — Games List */}
          <Reveal as="li" delay={280} className="sm:col-span-2 lg:col-span-3">
            <TiltCard max={7} glare contentClassName="group/tilt h-full">
              <Link to="/games" className={cn(CARD, "gradient-ring")}>
                <CardFace
                  Icon={Gamepad2}
                  label="Games List"
                  blurb="Search every PS5, VR, racing and lounge title playable on our floor."
                  action="Browse the library"
                />
              </Link>
            </TiltCard>
          </Reveal>
        </ul>

        <Reveal delay={120}>
          <p className="mt-12 text-center text-xs font-semibold uppercase tracking-[0.26em] text-muted-foreground">
            Clash of Consoles · Vanasthalipuram &amp; Sheriguda · Hyderabad
          </p>
        </Reveal>
      </main>

      <Footer />
    </div>
  );
}
