import { Snowflake, Sparkles } from "lucide-react";

/** December homepage hero content; the existing booking actions stay below it. */
export function ChristmasHero() {
  return (
    <div
      aria-label="Merry Christmas from Clash of Consoles"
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

      {/* Santa's sleigh flies across the top of the section. */}
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-28 w-screen -translate-x-1/2 overflow-hidden sm:h-32">
        <div className="santa-flight absolute left-0 top-7 flex w-max items-end whitespace-nowrap text-4xl leading-none sm:top-8 sm:text-5xl">
          <span className="santa-bob flex items-end drop-shadow-[0_0_14px_var(--christmas-gold)]">
            <span>🦌</span>
            <span className="-ml-2">🦌</span>
            <span className="-ml-2">🦌</span>
            <span className="relative ml-1">
              🛷
              <span className="absolute -top-[55%] left-[30%] text-[0.75em]">🎅</span>
            </span>
            <span className="ml-1 text-[0.5em] text-christmas-gold">✨ ✨ ✨</span>
          </span>
        </div>
      </div>

      <h1 className="flex flex-col items-center leading-none">
        <span className="mt-24 font-festive text-[clamp(3.6rem,12vw,9rem)] leading-[0.95] sm:mt-28 text-foreground [text-shadow:0_0_12px_var(--christmas-red),0_0_36px_color-mix(in_oklab,var(--christmas-red)_70%,transparent)]">
          Merry Christmas
        </span>
      </h1>

      <p className="mt-5 flex items-center gap-2 text-[0.65rem] font-medium text-foreground/85 sm:text-sm">
        <Sparkles className="size-3.5 text-christmas-gold" aria-hidden="true" />
        Play • Compete • Chill • Celebrate together!
        <Sparkles className="size-3.5 text-christmas-gold" aria-hidden="true" />
      </p>
    </div>
  );
}
