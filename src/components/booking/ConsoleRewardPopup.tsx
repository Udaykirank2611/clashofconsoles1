import { CupSoda, Gamepad2, Percent, Popcorn, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { ConsoleReward } from "@/lib/loyalty";

export function ConsoleRewardPopup({ open, onOpenChange, visit, reward, eligible }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visit: number;
  reward: ConsoleReward;
  eligible: boolean;
}) {
  const Icon = reward.kind === "soft_drink" ? CupSoda : reward.kind === "snack" ? Popcorn : reward.kind === "discount" ? Percent : Timer;
  const suffix = visit % 100 >= 11 && visit % 100 <= 13 ? "th" : visit % 10 === 1 ? "st" : visit % 10 === 2 ? "nd" : visit % 10 === 3 ? "rd" : "th";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="console-reward-popup w-[calc(100%-2rem)] max-w-lg max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto rounded-[32px] px-5 py-7 text-center sm:rounded-[40px] sm:px-8 sm:py-9">
        <div className="reward-gift-stage relative flex h-32 items-center justify-center sm:h-40" aria-hidden="true">
          <Gamepad2 className="absolute left-3 top-8 size-12 -rotate-12 text-violet/60 sm:size-16" />
          <span className="reward-gift text-[96px] leading-none sm:text-[120px]">🎁</span>
          <span className="absolute right-3 top-10 font-display text-4xl font-black italic text-violet/60">VI</span>
        </div>
        <DialogTitle className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1 font-display text-2xl font-black italic leading-tight sm:text-4xl">
          <span className="text-[var(--reward-gold)]">{visit}<sup className="ml-0.5 text-sm sm:text-xl">{suffix}</sup></span>
          <span>Visit Reward!</span>
        </DialogTitle>
        <div className="reward-prize flex min-h-28 items-center justify-center gap-4 rounded-[28px] px-4 py-5 sm:min-h-32">
          <Icon className="size-14 shrink-0 text-[var(--reward-gold)] sm:size-16" strokeWidth={1.6} aria-hidden="true" />
          <p className="max-w-64 text-left font-display text-2xl font-black italic leading-tight text-[var(--reward-gold)] sm:text-3xl">{reward.label}</p>
        </div>
        <DialogDescription className="reward-eligibility flex items-center justify-center gap-3 rounded-[28px] px-4 py-4 text-sm font-semibold leading-relaxed text-foreground sm:text-base">
          <Gamepad2 className="size-9 shrink-0 text-[var(--reward-gold)]" aria-hidden="true" />
          <span>{eligible ? "Your selected console session qualifies." : "Choose a paid console session during reward hours."}<br /><span className="font-black italic text-[var(--reward-gold)]">Weekdays from 4 PM · All day Saturday and Sunday</span></span>
        </DialogDescription>
        <Button className="reward-confirm mx-auto h-14 w-4/5 rounded-full text-2xl font-black" onClick={() => onOpenChange(false)}>OK</Button>
      </DialogContent>
    </Dialog>
  );
}
