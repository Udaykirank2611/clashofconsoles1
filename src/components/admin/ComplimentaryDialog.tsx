import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { addComplimentaryToBooking } from "@/lib/booking-admin.functions";
import type { AdminBooking, AdminMenuItem } from "@/lib/admin/useBranchData";
import { isComplimentaryItem } from "@/lib/booking/complimentary";
import { AdminButton } from "./primitives";
import { ModalPortal } from "./ModalPortal";
import { cn } from "@/lib/utils";

/** Shown after an offer-hour extension: pick the free mocktail / fries, or None. */
export function ComplimentaryDialog({
  booking,
  allowance,
  menu,
  onClose,
  onSaved,
}: {
  booking: AdminBooking;
  allowance: number;
  menu: AdminMenuItem[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const items = menu.filter((m) => m.is_available && isComplimentaryItem(m));
  const [qty, setQty] = useState<Record<string, number>>({});
  const [none, setNone] = useState(false);
  const [saving, setSaving] = useState(false);
  const save = useServerFn(addComplimentaryToBooking);
  const picked = Object.values(qty).reduce((a, b) => a + b, 0);

  const change = (id: string, d: number) => {
    setNone(false);
    setQty((q) => {
      const next = Math.max(0, (q[id] ?? 0) + d);
      if (d > 0 && picked >= allowance) return q;
      return { ...q, [id]: next };
    });
  };

  const submit = async () => {
    if (!none && picked === 0) {
      toast.error("Choose the free items or select None.");
      return;
    }
    if (none) {
      onClose();
      return;
    }
    setSaving(true);
    const res = await save({
      data: {
        bookingId: booking.id,
        items: Object.entries(qty)
          .filter(([, n]) => n > 0)
          .map(([menuItemId, quantity]) => ({ menuItemId, quantity })),
      },
    });
    setSaving(false);
    if (!res.ok) {
      toast.error(res.message ?? "Could not save the complimentary items.");
      return;
    }
    toast.success(res.message ?? "Complimentary items saved.");
    onSaved();
    onClose();
  };

  return (
    <ModalPortal onClose={onClose}>
      <div className="mx-auto w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-2xl">
        <h3 className="text-sm font-black uppercase tracking-[0.18em]">🎁 Complimentary confirmation</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          This extension earns {allowance} free item{allowance === 1 ? "" : "s"}. Choose up to {allowance}.
        </p>
        <div className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto">
          {items.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-xl border border-border px-3 py-2">
              <span className="text-sm font-bold">{m.name}</span>
              <div className="flex items-center gap-2">
                <AdminButton onClick={() => change(m.id, -1)} disabled={!qty[m.id]}>−</AdminButton>
                <span className="w-5 text-center font-black">{qty[m.id] ?? 0}</span>
                <AdminButton onClick={() => change(m.id, 1)} disabled={picked >= allowance}>+</AdminButton>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              setNone(true);
              setQty({});
            }}
            className={cn(
              "w-full rounded-xl border px-3 py-2 text-left text-sm font-bold",
              none ? "border-primary bg-primary/10 text-primary" : "border-border",
            )}
          >
            None
          </button>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <AdminButton onClick={onClose}>Cancel</AdminButton>
          <AdminButton variant="primary" disabled={saving} onClick={() => void submit()}>
            {saving ? "Saving…" : "Save"}
          </AdminButton>
        </div>
      </div>
    </ModalPortal>
  );
}
