import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import neonCity from "@/assets/neon-city-sunset.jpg";

// GTA VI release: 19 Nov 2026, midnight IST
const RELEASE = new Date("2026-11-19T00:00:00+05:30").getTime();

function useCountdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = now === null ? 0 : Math.max(0, RELEASE - now);
  const s = Math.floor(diff / 1000);
  return {
    ready: now !== null,
    released: now !== null && diff === 0,
    days: Math.floor(s / 86400),
    hrs: Math.floor((s % 86400) / 3600),
    min: Math.floor((s % 3600) / 60),
    sec: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

function GtaTitle({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-extrabold italic tracking-tight ${className}`}>
      <span className="text-foreground">GTA</span>{" "}
      <span className="bg-gradient-to-b from-pink to-primary bg-clip-text text-transparent">VI</span>
    </span>
  );
}

function DatePill({ big = false }: { big?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-pink/60 bg-background/70 font-bold text-foreground ${
        big ? "px-5 py-2 text-base sm:text-lg" : "px-2 py-0.5 text-[0.62rem] sm:text-xs"
      }`}
    >
      <CalendarDays className={big ? "size-5 text-pink" : "size-3 text-pink"} />
      19 NOV 2026
    </span>
  );
}

/** Compact countdown banner shown at the top of every screen. */
export function GtaCountdownBanner({ className = "" }: { className?: string }) {
  const t = useCountdown();
  const cells: [number, string][] = [
    [t.days, "Days"],
    [t.hrs, "Hrs"],
    [t.min, "Min"],
    [t.sec, "Sec"],
  ];
  return (
    <div className={`mx-auto w-full max-w-xl px-4 ${className}`}>
      <div className="relative overflow-hidden rounded-2xl border border-pink/70 bg-background/80 shadow-[0_0_24px_-6px_var(--pink)] backdrop-blur-xl">
        <img
          src={neonCity}
          alt=""
          aria-hidden="true"
          className="absolute inset-y-0 left-0 h-full w-24 object-cover opacity-70 [mask-image:linear-gradient(to_right,black,transparent)]"
        />
        <div className="relative flex flex-col items-center gap-1.5 px-3 py-2">
          <div className="flex items-center gap-2">
            <GtaTitle className="text-sm sm:text-base" />
            <span className="text-xs font-bold uppercase tracking-widest text-foreground sm:text-sm">Launch</span>
            <DatePill />
          </div>
          {t.released ? (
            <p className="text-sm font-bold uppercase tracking-widest text-pink">Out now — come play!</p>
          ) : (
            <div className="grid grid-cols-4 gap-1.5">
              {cells.map(([v, l]) => (
                <div
                  key={l}
                  className="min-w-12 rounded-lg border border-pink/40 bg-background/70 px-2 py-0.5 text-center sm:min-w-16"
                >
                  <div className="font-display text-base font-extrabold leading-tight text-foreground tabular-nums sm:text-lg">
                    {t.ready ? pad(v) : "--"}
                  </div>
                  <div className="text-[0.5rem] font-semibold uppercase tracking-widest text-muted-foreground">{l}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Home-page countdown card shown at the very top of the hero, above the logo and Book Now. */
export function GtaCountdownSection() {
  const t = useCountdown();
  const cells: [number, string][] = [
    [t.days, "Days"],
    [t.hrs, "Hrs"],
    [t.min, "Min"],
    [t.sec, "Sec"],
  ];
  return (
    <section
      aria-label="GTA VI launch countdown"
      className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-pink/50 bg-background/60 shadow-[0_24px_70px_-30px_var(--pink)] backdrop-blur-xl"
    >
      <img
        src={neonCity}
        alt="Neon city skyline at sunset with palm trees and a sports car"
        width={1280}
        height={896}
        loading="lazy"
        className="h-[9.5rem] w-full object-cover sm:h-[11.5rem]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-b from-background/75 via-background/35 to-background/85"
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-4 text-center sm:gap-1.5">
        <div className="flex items-center gap-2 sm:gap-3">
          <GtaTitle className="text-3xl drop-shadow-[0_4px_18px_rgba(0,0,0,0.7)] sm:text-4xl" />
          <span className="text-[0.55rem] font-black uppercase tracking-[0.24em] text-foreground/85 sm:text-xs">
            Launch
          </span>
        </div>
        {t.released ? (
          <p className="text-sm font-bold uppercase tracking-widest text-pink sm:text-base">
            Out now — come play!
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {cells.map(([v, l]) => (
              <div
                key={l}
                className="min-w-14 rounded-xl border border-pink/40 bg-background/70 px-2 py-0.5 text-center sm:min-w-16 sm:px-3"
              >
                <div className="font-display text-lg font-extrabold leading-tight text-foreground tabular-nums sm:text-2xl">
                  {t.ready ? pad(v) : "--"}
                </div>
                <div className="text-[0.5rem] font-semibold uppercase tracking-widest text-muted-foreground">{l}</div>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2">
          <p className="font-display text-[0.6rem] font-extrabold uppercase italic text-foreground drop-shadow sm:text-xs">
            The countdown begins
          </p>
          <DatePill />
        </div>
      </div>
    </section>
  );
}
