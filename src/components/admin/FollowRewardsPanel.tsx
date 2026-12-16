import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { FOLLOW_PLATFORMS, FOLLOW_REWARDS, FOLLOW_REWARD_MINUTES, type FollowPlatform } from "@/lib/follow-rewards";
import { addFollowReward, listFollowRewards, removeFollowReward } from "@/lib/follow-rewards.functions";
import { AdminButton, Panel } from "./primitives";

/** Staff grant 30 free minutes to a phone number after checking the follow in store. */
export function FollowRewardsPanel() {
  const qc = useQueryClient();
  const listFn = useServerFn(listFollowRewards);
  const addFn = useServerFn(addFollowReward);
  const removeFn = useServerFn(removeFollowReward);
  const [phone, setPhone] = useState("");
  const [platform, setPlatform] = useState<FollowPlatform>("instagram");
  const [busy, setBusy] = useState(false);
  const { data = [], isLoading } = useQuery({ queryKey: ["admin-follow-rewards"], queryFn: () => listFn() });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-follow-rewards"] });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length !== 10) {
      toast.error("Enter a 10-digit mobile number.");
      return;
    }
    setBusy(true);
    try {
      const res = await addFn({ data: { phone, platform } });
      if (!res.ok) {
        toast.error(res.message ?? "Could not add the follow reward.");
        return;
      }
      toast.success(`${FOLLOW_REWARD_MINUTES} free minutes added for ${phone}.`);
      setPhone("");
      await refresh();
    } catch {
      toast.error("Enter a valid 10-digit mobile number.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    try {
      const res = await removeFn({ data: { id } });
      if (!res.ok) toast.error(res.message ?? "Could not remove the follow reward.");
      else toast.success("Follow reward removed.");
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={`Follow rewards · ${FOLLOW_REWARD_MINUTES} min free gaming`}>
      <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="tel"
          inputMode="numeric"
          maxLength={10}
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
          placeholder="Customer mobile number"
          aria-label="Customer mobile number"
          className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value as FollowPlatform)}
          aria-label="Followed on"
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold outline-none focus:border-primary"
        >
          {FOLLOW_PLATFORMS.map((p) => (
            <option key={p} value={p}>{FOLLOW_REWARDS[p].name}</option>
          ))}
        </select>
        <AdminButton type="submit" variant="primary" disabled={busy}>Add free {FOLLOW_REWARD_MINUTES} min</AdminButton>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">
        Check the customer's phone for the follow or subscribe, then add their number. Remove it once the free time has been given.
      </p>
      {isLoading ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>
      ) : data.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No follow rewards added yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {data.map((r) => (
            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-surface/50 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">
                  {r.phone}{r.customerName ? ` · ${r.customerName}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {FOLLOW_REWARDS[r.platform].emoji} {FOLLOW_REWARDS[r.platform].name} · {r.minutes} min free · added {r.createdAt.slice(0, 10)}
                </p>
              </div>
              <AdminButton variant="danger" disabled={busy} onClick={() => void remove(r.id)}>
                <Trash2 className="size-3.5" aria-hidden="true" /> Remove
              </AdminButton>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
