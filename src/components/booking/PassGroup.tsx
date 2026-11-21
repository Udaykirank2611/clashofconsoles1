import type { ReactNode } from "react";
import { CheckCircle2, Minus, Plus, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PassOption } from "@/lib/booking/types";
import { inr } from "@/lib/booking/pricing";

const TONES = {
  violet: {
    card: "border-violet/40 from-violet/15 via-surface/70 to-cyan/10 shadow-[0_30px_90px_-45px_var(--violet)]",
    cardOn: "border-transparent shadow-[0_0_0_2px_var(--violet),0_30px_90px_-45px_var(--violet)]",
    glow: "bg-[radial-gradient(120%_80%_at_15%_0%,color-mix(in_oklab,var(--violet)_28%,transparent),transparent_60%)]",
    chip: "border-violet/50 bg-violet/15 text-violet",
    badge: "border-violet/40 bg-violet/10 text-violet",
    itemOn: "border-transparent shadow-[0_0_0_2px_var(--violet)]",
    stepper: "hover:border-violet/50",
  },
  pink: {
    card: "border-pink/40 from-pink/15 via-surface/70 to-primary/10 shadow-[0_30px_90px_-45px_var(--pink)]",
    cardOn: "border-transparent shadow-[0_0_0_2px_var(--pink),0_30px_90px_-45px_var(--pink)]",
    glow: "bg-[radial-gradient(120%_80%_at_15%_0%,color-mix(in_oklab,var(--pink)_28%,transparent),transparent_60%)]",
    chip: "border-pink/50 bg-pink/15 text-pink",
    badge: "border-pink/40 bg-pink/10 text-pink",
    itemOn: "border-transparent shadow-[0_0_0_2px_var(--pink)]",
    stepper: "hover:border-pink/50",
  },
} as const;

/** A switchable group of passes the customer can add to the booking. */
export function PassGroup({
  chip,
  title,
  description,
  toggleLabel,
  tone = "violet",
  options,
  on,
  onToggle,
  quantities,
  onQuantity,
  children,
  first = false,
  bare = false,
  maxQty,
  optionNote,
}: {
  /** Highest quantity allowed per pass (unlimited when omitted). */
  maxQty?: (id: string) => number | undefined;
  /** Extra line shown on a pass card (e.g. its chosen start date). */
  optionNote?: (id: string) => ReactNode;
  /** Render only the pass cards (no header / switch), for use inside another block. */
  bare?: boolean;
  /** Show this group at the top of the gaming step instead of the bottom. */
  first?: boolean;
  chip: string;
  title: string;
  description: string;
  toggleLabel: string;
  tone?: keyof typeof TONES;
  options: PassOption[];
  on: boolean;
  onToggle: () => void;
  quantities: Record<string, number>;
  onQuantity: (id: string, n: number) => void;
  /** Extra cards shown after the pass options while the group is open. */
  children?: ReactNode;
}) {
  const t = TONES[tone];
  const grid = (
        <div className={cn("relative grid animate-[step-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] gap-4 sm:grid-cols-2 lg:grid-cols-3", !bare && "mt-6")}>
          {options.map((p) => {
            const qty = quantities[p.id] ?? 0;
            const max = maxQty?.(p.id);
            const note = qty > 0 ? optionNote?.(p.id) : null;
            return (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col rounded-3xl border border-border bg-background/60 p-5 text-left backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  qty > 0 && t.itemOn,
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold">{p.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs font-bold text-foreground">{p.subtitle}</p>
                  </div>
                  {p.badge ? (
                    <span
                      className={cn(
                        "shrink-0 rounded-full border px-2.5 py-1 text-[0.55rem] font-bold uppercase tracking-[0.16em]",
                        t.badge,
                      )}
                    >
                      {p.badge}
                    </span>
                  ) : null}
                </div>
                {p.perks.length ? (
                  <ul className="mt-3 space-y-1.5">
                    {p.perks.slice(0, 4).map((perk) => {
                      const hours = /^(\d+\s*hours?)(.*)$/i.exec(perk);
                      return (
                        <li key={perk} className="flex gap-2 text-[0.7rem] text-muted-foreground">
                          <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-cyan" />
                          {hours ? (
                            <span>
                              <span className="font-black text-cyan">{hours[1]}</span>
                              {hours[2]}
                            </span>
                          ) : (
                            perk
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {note ? <div className="mt-3">{note}</div> : null}
                <div className="mt-4 flex items-end justify-between gap-3 pt-1">
                  <span>
                    {p.was && p.was > p.price ? (
                      <span className="block text-[0.65rem] text-muted-foreground line-through">
                        {inr(p.was)}
                      </span>
                    ) : null}
                    <span className="block text-lg font-black text-cyan">{inr(p.price)}</span>
                    {p.validity ? (
                      <span className="block text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">
                        {p.validity}
                      </span>
                    ) : null}
                  </span>
                  <div className="flex shrink-0 items-center gap-2 rounded-full border border-border bg-surface/70 p-1">
                    <button
                      type="button"
                      aria-label={`Remove one ${p.name}`}
                      disabled={qty === 0}
                      onClick={() => onQuantity(p.id, qty - 1)}
                      className={cn(
                        "grid size-8 place-items-center rounded-full border border-border transition-colors disabled:opacity-40",
                        t.stepper,
                      )}
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="w-5 text-center text-sm font-black">{qty}</span>
                    <button
                      type="button"
                      aria-label={`Add one ${p.name}`}
                      disabled={max !== undefined && qty >= max}
                      onClick={() => onQuantity(p.id, qty + 1)}
                      className={cn(
                        "grid size-8 place-items-center rounded-full border border-border transition-colors disabled:opacity-40",
                        t.stepper,
                      )}
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {children}
        </div>
  );
  if (bare) return grid;
  return (
    <div
      className={cn(
        first ? "order-first" : "order-last",
        "relative overflow-hidden rounded-[2rem] border bg-linear-to-br p-5 backdrop-blur-xl transition-all duration-500 sm:p-6",
        t.card,
        on && t.cardOn,
      )}
    >
      <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0", t.glow)} />
      <div
        onClick={onToggle}
        className="relative grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4"
      >
        <div className="min-w-0">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.55rem] font-black uppercase tracking-[0.22em]",
              t.chip,
            )}
          >
            <Sparkles className="size-3" aria-hidden="true" /> {chip}
          </span>
          <h3 className="mt-3 text-xl font-black sm:text-2xl">{title}</h3>
          <p className="mt-1 max-w-xl text-xs text-muted-foreground sm:text-sm">{description}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={toggleLabel}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className={cn(
            "relative h-7 w-13 shrink-0 rounded-full border transition-all duration-300",
            on ? "border-transparent bg-linear-to-r from-primary via-cyan to-violet" : "border-border bg-muted/40",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 size-6 rounded-full bg-foreground transition-all duration-300",
              on ? "left-6" : "left-0.5",
            )}
          />
        </button>
      </div>

      {on ? grid : null}
    </div>
  );
}
