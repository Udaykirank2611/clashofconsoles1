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
              <Link to="/play/rewards" className={CARD}>
                <CardFace
                  Icon={Ticket}
                  label="Rewards"
                  blurb="Loyalty free time and rewards you've earned from your visits."
                  action="Open"
                />
              </Link>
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
