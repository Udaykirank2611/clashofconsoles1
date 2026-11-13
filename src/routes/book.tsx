import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AmbientBackground } from "@/components/site/AmbientBackground";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { DussehraOfferPopup } from "@/components/site/DussehraOfferPopup";
import { ArrowLeft, Ticket } from "lucide-react";
// TEMPORARY GTA VI theme for the booking page — remove this import and <GtaThemeBackdrop /> when the promo ends.
import gtaBackdrop from "@/assets/gta-booking-backdrop.jpg";

const TITLE = "Book a Session — Clash of Consoles Hyderabad";
const DESC =
  "Reserve your PlayStation 5, Xbox or driving simulator bay at Clash of Consoles Hyderabad in under a minute. Pick a branch, date, time and station.";

export const Route = createFileRoute("/book")({
  component: BookPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
  }),
});

function BookPage() {
  const [step, setStep] = useState(0);
  // Home and "Already booked?" are hidden on the gaming step.
  const onGamingStep = step === 1;
  return (
    <div className="relative min-h-screen">
      <AmbientBackground />
      <GtaThemeBackdrop />
      {/* Festival offer popup */}
      <DussehraOfferPopup onBookingPage />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-8 sm:px-6">
        {onGamingStep ? (
          <span />
        ) : (
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-2xl border border-border bg-surface/60 px-5 py-3 text-sm font-extrabold uppercase tracking-[0.2em] backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-cyan/50 hover:text-cyan sm:text-base"
          >
            <ArrowLeft className="size-5" /> Home
          </Link>
        )}

        <div className="flex items-center gap-3">
          {onGamingStep ? null : (
            <Link
              to="/status"
              className="inline-flex items-center gap-1.5 rounded-full border border-cyan/40 bg-cyan/10 px-4 py-2 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-cyan transition-all hover:-translate-y-0.5"
            >
              <Ticket className="size-3.5" aria-hidden="true" /> Already booked? Know your status
            </Link>
          )}
          <span className="hidden items-center rounded-full border border-pink/45 bg-[linear-gradient(120deg,color-mix(in_oklab,var(--pink)_22%,transparent),color-mix(in_oklab,var(--primary)_20%,transparent))] px-4 py-2 text-[0.68rem] font-black uppercase tracking-[0.3em] text-foreground shadow-[0_18px_50px_-26px_var(--pink)] sm:inline-flex">
            Clash of Consoles
          </span>

        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6">
        <h1 className="sr-only">Book a gaming session at Clash of Consoles</h1>
        <BookingFlow onStepChange={setStep} />
      </main>
    </div>
  );
}

/** TEMPORARY GTA VI theme: Vice City-style neon backdrop behind the booking page. */
function GtaThemeBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-40 overflow-hidden">
      <img
        src={gtaBackdrop}
        alt=""
        width={1920}
        height={1088}
        className="absolute inset-0 size-full object-cover object-[30%_center] opacity-40"
      />
      <span className="absolute inset-0 bg-linear-to-b from-background/70 via-background/55 to-background/90" />
      <span className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-pink via-primary to-cyan" />
    </div>
  );
}
