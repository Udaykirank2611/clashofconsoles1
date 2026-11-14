import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
// Previous Diwali poster: import offerPoster from "@/assets/dussehra-special-offer.png";
import offerPoster from "@/assets/gta-vi-packages-poster.png";

export function DussehraOfferPopup({ onBookingPage = false }: { onBookingPage?: boolean }) {
  const [open, setOpen] = useState(true);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[min(90vw,38rem)] max-w-none gap-0 overflow-hidden rounded-2xl border border-cyan/30 bg-background p-0 shadow-[0_30px_100px_-20px_var(--pink)] [&>button]:right-2 [&>button]:top-2 [&>button]:z-10 [&>button]:grid [&>button]:size-9 [&>button]:place-items-center [&>button]:rounded-full [&>button]:bg-background/85 [&>button]:text-foreground [&>button]:opacity-100">
        <DialogTitle className="sr-only">GTA VI gaming packages</DialogTitle>
        <DialogDescription className="sr-only">
          GTA VI hourly sessions, hour passes, Day Pass and Night Pass with 10% off early bookings until 18 November 2026.
        </DialogDescription>
        <img
          src={offerPoster}
          alt="GTA VI gaming packages: 1 hour ₹270, 2 hours ₹450, 10 hours ₹1,620, 20 hours ₹2,700, 40 hours ₹4,800, 80 hours ₹8,000, Day and Night Pass ₹1,080. 10% off early bookings, ends 18 Nov 2026"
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
