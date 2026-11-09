import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import offerPoster from "@/assets/dussehra-special-offer.png";

export function DussehraOfferPopup({ onBookingPage = false }: { onBookingPage?: boolean }) {
  const [open, setOpen] = useState(true);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[min(90vw,38rem)] max-w-none gap-0 overflow-hidden rounded-2xl border border-cyan/30 bg-background p-0 shadow-[0_30px_100px_-20px_var(--pink)] [&>button]:right-2 [&>button]:top-2 [&>button]:z-10 [&>button]:grid [&>button]:size-9 [&>button]:place-items-center [&>button]:rounded-full [&>button]:bg-background/85 [&>button]:text-foreground [&>button]:opacity-100">
        <DialogTitle className="sr-only">Diwali special gaming offer</DialogTitle>
        <DialogDescription className="sr-only">
          Special PS5, Cockpit Racing, Virtual Reality, Snooker and Private Theatre prices from 10 AM to 4 PM from 2 to 30 November.
        </DialogDescription>
        <img
          src={offerPoster}
          alt="Diwali offer: PS5 ₹120, Cockpit Racing ₹250, VR ₹250, Snooker ₹150 per hour and free Private Theatre, 10 AM to 4 PM, 2–30 November"
          className="mx-auto block max-h-[72svh] w-auto max-w-full object-contain sm:max-h-[82svh]"
        />
        <div className="flex items-center justify-center border-t border-border bg-background p-3">
          {onBookingPage ? (
            <Button
              type="button"
              onClick={() => setOpen(false)}
              className="h-11 min-w-44 rounded-full px-8 font-extrabold uppercase"
            >
              BOOK NOW
            </Button>
          ) : (
            <Button asChild className="h-11 min-w-44 rounded-full px-8 font-extrabold uppercase">
              <Link to="/book" onClick={() => setOpen(false)}>BOOK NOW</Link>
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
