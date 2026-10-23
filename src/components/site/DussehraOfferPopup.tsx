import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import offerPoster from "@/assets/dussehra-special-offer.png";

export function DussehraOfferPopup() {
  const [open, setOpen] = useState(true);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="h-[100svh] w-full max-w-none grid-rows-[1fr_auto] gap-0 overflow-hidden rounded-none border-0 bg-background p-0 shadow-none sm:h-auto sm:w-auto sm:max-w-[min(94vw,38rem)] sm:grid-rows-1 sm:rounded-2xl sm:border sm:border-cyan/30 sm:shadow-[0_30px_100px_-20px_var(--pink)] [&>button]:right-2 [&>button]:top-2 [&>button]:z-10 [&>button]:grid [&>button]:size-10 [&>button]:place-items-center [&>button]:rounded-full [&>button]:bg-background/85 [&>button]:text-foreground [&>button]:opacity-100">
        <DialogTitle className="sr-only">Dussehra special gaming offer</DialogTitle>
        <DialogDescription className="sr-only">
          Special PS5, Cockpit Racing, Virtual Reality, Snooker and Private Theatre prices from 10 AM to 4 PM throughout October.
        </DialogDescription>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 scale-110 bg-cover bg-center opacity-80 blur-2xl"
          style={{ backgroundImage: `url(${offerPoster})` }}
        />
        <img
          src={offerPoster}
          alt="Dussehra special offer for PS5, Cockpit Racing, Virtual Reality, Snooker and Private Theatre, valid 10 AM to 4 PM throughout October"
          className="h-full min-h-0 w-full object-contain sm:h-auto sm:max-h-[82svh] sm:w-auto sm:max-w-full"
        />
        <div className="flex items-center justify-center border-t border-border bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button asChild className="h-11 min-w-44 rounded-full px-8 font-extrabold uppercase">
            <Link to="/book" onClick={() => setOpen(false)}>Book this offer</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
