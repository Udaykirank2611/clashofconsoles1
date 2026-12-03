import { CalendarDays, Gamepad2, Gift, Snowflake, Sparkles } from "lucide-react";

/** December homepage hero content; the existing booking actions stay below it. */
export function ChristmasHero() {
  return (
    <div
      aria-label="Christmas Gaming Season at Clash of Consoles"
      className="relative flex w-full max-w-5xl flex-col items-center text-center"
      style={{ animation: "coc-rise 1s .15s both" }}
    >
      <Snowflake
        aria-hidden="true"
        className="absolute -left-2 top-24 size-8 rotate-12 text-cyan/70 [animation:coc-float_8s_ease-in-out_infinite] sm:left-8 sm:size-12"
      />
      <Snowflake
        aria-hidden="true"
        className="absolute -right-1 top-16 size-6 -rotate-12 text-foreground/60 [animation:coc-float_10s_ease-in-out_1s_infinite] sm:right-10 sm:size-10"
      />

      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-christmas-gold/45 bg-background/55 px-4 py-1.5 text-[0.58rem] font-bold uppercase tracking-[0.2em] text-christmas-gold shadow-[0_0_28px_-10px_var(--christmas-gold)] backdrop-blur-md sm:gap-3 sm:px-5 sm:text-xs">
        <Gift className="size-3.5 sm:size-4" aria-hidden="true" />
        Christmas Season
        <span aria-hidden="true" className="text-foreground/40">•</span>
        Dec 2026
      </div>

      <h1 className="flex flex-col items-center leading-none">
        <span className="font-festive text-[clamp(4.5rem,13vw,9rem)] leading-[0.82] text-foreground [text-shadow:0_0_12px_var(--christmas-red),0_0_36px_color-mix(in_oklab,var(--christmas-red)_70%,transparent)]">
          Christmas
        </span>
        <span className="mt-3 flex items-center justify-center gap-2 font-display text-[clamp(1.25rem,4vw,2.8rem)] font-extrabold tracking-tight text-foreground drop-shadow-[0_3px_16px_var(--background)] sm:gap-4">
          <Gamepad2 className="size-7 text-pink drop-shadow-[0_0_12px_var(--pink)] sm:size-10" aria-hidden="true" />
          Gaming Season
          <Gamepad2 className="size-7 -scale-x-100 text-pink drop-shadow-[0_0_12px_var(--pink)] sm:size-10" aria-hidden="true" />
        </span>
      </h1>

      <div className="relative mt-4 w-full max-w-3xl px-2 sm:mt-5">
        <div className="rounded-md border-y-2 border-christmas-gold/65 bg-christmas-red px-3 py-2 shadow-[0_10px_36px_-12px_var(--christmas-red)] sm:py-2.5">
          <p className="font-display text-[0.58rem] font-extrabold uppercase tracking-[0.09em] text-foreground sm:text-sm sm:tracking-[0.12em]">
            Festive Gaming <span className="text-christmas-gold">•</span> Special Offers <span className="text-christmas-gold">•</span> Holiday Rewards
          </p>
        </div>
      </div>

      <p className="mt-4 text-[0.58rem] font-bold uppercase tracking-[0.24em] text-foreground/85 sm:text-xs sm:tracking-[0.32em]">
        Join the celebration at COC
      </p>
      <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-pink/60 bg-background/60 px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-foreground shadow-[0_0_24px_-10px_var(--pink)] backdrop-blur-md sm:px-5 sm:text-base">
        <CalendarDays className="size-4 text-pink sm:size-5" aria-hidden="true" />
        Dec 1 – Dec 31, 2026
      </div>
      <p className="mt-3 flex items-center gap-2 text-[0.65rem] font-medium text-foreground/85 sm:text-sm">
        <Sparkles className="size-3.5 text-christmas-gold" aria-hidden="true" />
        Play • Compete • Chill • Celebrate together!
        <Sparkles className="size-3.5 text-christmas-gold" aria-hidden="true" />
      </p>
    </div>
  );
}
