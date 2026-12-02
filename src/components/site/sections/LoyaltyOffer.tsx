import { Gift, Smartphone } from "lucide-react";
import { Reveal } from "../primitives";
import { consoleRewardForVisit } from "@/lib/loyalty";

/** The same repeating console reward schedule used during booking. */
export function LoyaltyOffer() {
  return (
    <section id="loyalty" className="relative py-12">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[1.75rem] border border-cyan/35 bg-surface/60 p-6 backdrop-blur-2xl sm:p-8">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-cyan/20 blur-[90px]"
            />
            <div className="relative flex flex-wrap items-center gap-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-primary to-violet">
                <Gift className="size-6 text-primary-foreground" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.28em] text-cyan">
                  Loyalty Reward
                </p>
                <h2 className="mt-2 text-balance text-2xl font-black leading-tight sm:text-3xl">
                  Play more, <span className="text-gradient">play free.</span>
                </h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {Array.from({ length: 9 }, (_, i) => ({ visit: `On Visit ${i + 2}`, reward: consoleRewardForVisit(i + 2)?.label })).map((m) => (
                    <li
                      key={m.visit}
                      className="rounded-2xl border border-border bg-background/40 px-4 py-3"
                    >
                      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        {m.visit}
                      </p>
                      <p className="mt-1 text-sm font-black text-gradient">→ {m.reward}</p>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <Smartphone className="size-3.5 shrink-0 text-cyan" aria-hidden="true" />
                  Only paid PS5 and GTA VI console bookings starting at or after 4 PM count and receive rewards — not happy-hour bookings, other games or pass redemptions.
                  Rewards apply only on their matching visit. After visit 10, the cycle starts again.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
