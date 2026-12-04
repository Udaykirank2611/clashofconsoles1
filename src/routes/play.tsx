
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  Gamepad2,
  Star,
  Ticket,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { Navbar } from "@/components/site/Navbar";
import { cn } from "@/lib/utils";

const TITLE = "Play — Clash of Consoles Hyderabad";

const DESC =
  "Book a gaming session, check rewards, browse the menu, leave a Google review or explore the games at Clash of Consoles.";

const GOOGLE_REVIEW_URL =
  "https://www.google.com/search?q=clash+of+consoles+reviews&si=AE1YtOqiKPb2pdLXAi8quZ9vbH4aVq_aX8-3H9iFBLpRNK95c9Iz-LtuwXENUJpjLU12JkQHn0R_bRHNQglPIGg5hI6GzVw4i8-9aB5GNJiJUStJht9NOXXebMb0oQcvOwDp5YN2hYklFs3p1rzxe0VTa9hqpUSzwQ%3D%3D#ebo=4";

const MENU_URL = "https://www.clashofconsoles.com/#rates";

export const Route = createFileRoute("/play")({
  component: PlayPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      {
        property: "og:url",
        content: "https://www.clashofconsoles.com/play",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [
      {
        rel: "canonical",
        href: "https://www.clashofconsoles.com/play",
      },
    ],
  }),
});

const ACTIONS: {
  label: string;
  Icon: LucideIcon;
  to?: "/book" | "/play/rewards" | "/games";
  href?: string;
  newTab?: boolean;
}[] = [
  {
    label: "Book Now",
    Icon: CalendarCheck,
    to: "/book",
  },
  {
    label: "Rewards",
    Icon: Ticket,
    to: "/play/rewards",
  },
  {
    label: "Menu",
    Icon: UtensilsCrossed,
    href: MENU_URL,
    newTab: false,
  },
  {
    label: "Google Review",
    Icon: Star,
    href: GOOGLE_REVIEW_URL,
    newTab: true,
  },
  {
    label: "Games List",
    Icon: Gamepad2,
    to: "/games",
  },
];

const buttonClass =
  "group flex h-16 w-full items-center justify-center gap-2 rounded-2xl border border-primary/15 bg-surface px-3 text-sm font-extrabold text-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/45 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-18 sm:text-base";

function ActionContent({
  Icon,
  label,
}: {
  Icon: LucideIcon;
  label: string;
}) {
  return (
    <>
      <Icon
        className="size-5 shrink-0 text-primary transition-colors group-hover:text-primary-foreground"
        aria-hidden="true"
      />
      <span>{label}</span>
    </>
  );
}

function PlayPage() {
  return (
    <div className="play-theme relative min-h-screen overflow-hidden bg-background text-foreground">
      <div
        className="pointer-events-none absolute -left-24 top-24 size-64 rounded-full bg-primary/5 blur-3xl"
        aria-hidden="true"
      />

      <div
        className="pointer-events-none absolute -right-24 bottom-10 size-64 rounded-full bg-cyan/10 blur-3xl"
        aria-hidden="true"
      />

      <Navbar />

      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-5 pb-8 pt-24 sm:max-w-lg">
        <h1 className="mb-7 text-center text-3xl font-black tracking-normal text-foreground sm:text-4xl">
          Play, enjoy every visit🎮
        </h1>

        <div className="grid w-full grid-cols-2 gap-3 sm:gap-4">
          {ACTIONS.map(
            ({ label, Icon, to, href, newTab }, index) => (
              <div
                key={label}
                className={cn(
                  index === ACTIONS.length - 1 &&
                    "col-span-2 mx-auto w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.5rem)]"
                )}
              >
                {href ? (
                  <a
                    href={href}
                    target={newTab ? "_blank" : "_self"}
                    rel={newTab ? "noopener noreferrer" : undefined}
                    className={buttonClass}
                    aria-label={label}
                  >
                    <ActionContent Icon={Icon} label={label} />
                  </a>
                ) : to ? (
                  <Link
                    to={to}
                    className={buttonClass}
                    aria-label={label}
                  >
                    <ActionContent Icon={Icon} label={label} />
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={buttonClass}
                    aria-label={label}
                    disabled
                  >
                    <ActionContent Icon={Icon} label={label} />
                  </button>
                )}
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}
