import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { KIND_LABEL, PROMO_MAX_LENGTH, WHATSAPP_TEMPLATES, indiaNow } from "@/lib/whatsapp/config";
import {
  addWhatsAppOptOut,
  countWhatsAppAudience,
  getWhatsAppOverview,
  removeWhatsAppOptOut,
  runWhatsAppQueue,
  saveWhatsAppSettings,
  sendWhatsAppOffer,
  submitWhatsAppTemplates,
  type TemplateState,
  type WhatsAppOverview,
} from "@/lib/whatsapp.functions";
import { AdminButton, Panel, Pill } from "./primitives";

const OVERVIEW_KEY = ["admin-whatsapp-overview"] as const;
const field =
  "min-w-0 rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary";

/** Sends waiting WhatsApp messages once a minute while the admin panel is open. */
export function useWhatsAppQueue(active: boolean) {
  const run = useServerFn(runWhatsAppQueue);
  const qc = useQueryClient();
  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let running = false;
    const tick = async () => {
      if (running || stopped || document.hidden) return;
      running = true;
      try {
        const r = await run();
        if (!stopped && r.sent + r.failed > 0) void qc.invalidateQueries({ queryKey: OVERVIEW_KEY });
      } catch {
        /* tried again on the next tick */
      } finally {
        running = false;
      }
    };
    void tick();
    const timer = window.setInterval(() => void tick(), 60_000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [active, run, qc]);
}

const TEMPLATE_TONE: Record<TemplateState, "good" | "warn" | "bad" | "muted"> = {
  approved: "good",
  pending: "warn",
  rejected: "bad",
  missing: "muted",
  unknown: "muted",
};
const TEMPLATE_TEXT: Record<TemplateState, string> = {
  approved: "Approved",
  pending: "Waiting for approval",
  rejected: "Rejected",
  missing: "Not sent for approval",
  unknown: "Not checked",
};
const STATUS_TEXT: Record<string, string> = {
  queued: "Waiting",
  sending: "Sending",
  accepted: "Sent",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
  failed: "Failed",
  skipped: "Not sent",
};
const statusTone = (s: string): "good" | "warn" | "bad" | "muted" =>
  s === "failed" ? "bad" : s === "skipped" ? "muted" : s === "queued" || s === "sending" ? "warn" : "good";

const daysAgo = (days: number) => {
  const d = new Date(`${indiaNow().date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

type SettingsForm = Omit<WhatsAppOverview["settings"], "notice">;

/** Automatic WhatsApp messages: switches, offer broadcasts, the exception list and the log. */
export function WhatsAppPanel({ branches }: { branches: { id: string; name: string }[] }) {
  const qc = useQueryClient();
  const overviewFn = useServerFn(getWhatsAppOverview);
  const saveFn = useServerFn(saveWhatsAppSettings);
  const addFn = useServerFn(addWhatsAppOptOut);
  const removeFn = useServerFn(removeWhatsAppOptOut);
  const countFn = useServerFn(countWhatsAppAudience);
  const offerFn = useServerFn(sendWhatsAppOffer);
  const submitFn = useServerFn(submitWhatsAppTemplates);

  const { data, isLoading, isError } = useQuery({ queryKey: OVERVIEW_KEY, queryFn: () => overviewFn() });
  const refresh = () => qc.invalidateQueries({ queryKey: OVERVIEW_KEY });

  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [from, setFrom] = useState(() => daysAgo(30));
  const [to, setTo] = useState(() => indiaNow().date);
  const [branchId, setBranchId] = useState("");
  const [count, setCount] = useState<number | null>(null);

  const saved = data?.settings;
  useEffect(() => {
    if (saved) {
      setForm({
        enabled: saved.enabled,
        bookingEnabled: saved.bookingEnabled,
        thanksEnabled: saved.thanksEnabled,
        reminderEnabled: saved.reminderEnabled,
        reminderDays: saved.reminderDays,
      });
    }
  }, [saved]);
  useEffect(() => setCount(null), [from, to, branchId]);

  if (isLoading) return <p className="py-10 text-center text-sm text-muted-foreground">Loading WhatsApp messages…</p>;
  if (isError || !data || !form) {
    return (
      <Panel title="WhatsApp automatic messages">
        <p className="text-sm text-muted-foreground">Could not load the WhatsApp message settings. Reload the page to try again.</p>
      </Panel>
    );
  }
  if (!data.allowed) return null;

  const act = async (work: () => Promise<{ ok: boolean; message?: string }>, done: string) => {
    setBusy(true);
    try {
      const res = await work();
      if (res.ok) toast.success(res.message ?? done);
      else toast.error(res.message ?? "That did not work. Please try again.");
      await refresh();
      return res.ok;
    } catch {
      toast.error("That did not work. Please check the details and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const update = (patch: Partial<SettingsForm>) => {
    const next = { ...form, ...patch };
    setForm(next);
    void act(() => saveFn({ data: next }), "Message settings saved.");
  };

  const audience = { from, to, branchId: branchId || null };
  const datesOk = Boolean(from && to && from <= to);

  const countAudience = async () => {
    if (!datesOk) {
      toast.error("The start date must be on or before the end date.");
      return;
    }
    setBusy(true);
    try {
      setCount((await countFn({ data: audience })).count);
    } catch {
      toast.error("Could not count the customers.");
    } finally {
      setBusy(false);
    }
  };

  const sendOffer = async () => {
    if (!datesOk) {
      toast.error("The start date must be on or before the end date.");
      return;
    }
    if (message.trim().length < 10) {
      toast.error("Type the offer message first (at least 10 characters).");
      return;
    }
    if (!window.confirm("Send this offer on WhatsApp to every customer who booked between these dates?")) return;
    setBusy(true);
    try {
      const res = await offerFn({ data: { ...audience, message: message.trim() } });
      if (res.ok) {
        toast.success(`Offer is going out to ${res.recipients ?? 0} customers.`);
        setMessage("");
        setCount(null);
      } else toast.error(res.message ?? "The offer could not be sent.");
      await refresh();
    } catch {
      toast.error("The offer could not be sent.");
    } finally {
      setBusy(false);
    }
  };

  const addOptOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length !== 10) {
      toast.error("Enter a 10-digit mobile number.");
      return;
    }
    const ok = await act(
      () => addFn({ data: { phone, ...(note.trim() ? { note: note.trim() } : {}) } }),
      `${phone} will not receive any WhatsApp message.`,
    );
    if (ok) {
      setPhone("");
      setNote("");
    }
  };

  const needsApproval = data.templates.some((t) => t.state === "missing");
  const toggles: { key: "bookingEnabled" | "thanksEnabled" | "reminderEnabled"; label: string; hint: string }[] = [
    { key: "bookingEnabled", label: "Booking confirmation", hint: "Sent as soon as a booking is confirmed." },
    { key: "thanksEnabled", label: "Thank-you + next reward", hint: "Sent when the visit is completed, with the reward for the next visit." },
    { key: "reminderEnabled", label: "Come-back reminder", hint: "Sent between 10 AM and 8 PM to customers who have not visited." },
  ];

  return (
    <div className="space-y-6">
      <Panel
        title="WhatsApp automatic messages"
        action={<Pill tone={data.connected ? "good" : "warn"}>{data.connected ? "WhatsApp linked" : "WhatsApp not linked yet"}</Pill>}
      >
        {!data.connected ? (
          <p className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Everything below is ready. No message is sent until WhatsApp is linked — once it is, these messages start on
            their own.
          </p>
        ) : null}
        {data.settings.notice ? (
          <p className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">{data.settings.notice}</p>
        ) : null}

        <label className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface-2 px-4 py-3">
          <span className="min-w-0">
            <span className="block text-sm font-bold">Send WhatsApp messages</span>
            <span className="block text-xs text-muted-foreground">Switch off to stop every automatic message and offer.</span>
          </span>
          <Switch checked={form.enabled} disabled={busy} onCheckedChange={(v) => update({ enabled: v })} aria-label="Send WhatsApp messages" />
        </label>

        <ul className="mt-3 space-y-2">
          {toggles.map((t) => (
            <li key={t.key}>
              <label className="flex items-center justify-between gap-4 rounded-2xl border border-border px-4 py-3">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{t.label}</span>
                  <span className="block text-xs text-muted-foreground">{t.hint}</span>
                </span>
                <Switch
                  checked={form[t.key]}
                  disabled={busy || !form.enabled}
                  onCheckedChange={(v) => update({ [t.key]: v })}
                  aria-label={t.label}
                />
              </label>
            </li>
          ))}
        </ul>

        <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          Remind customers who have not visited for
          <input
            type="number"
            min={1}
            max={90}
            value={form.reminderDays}
            disabled={busy}
            onChange={(e) => setForm({ ...form, reminderDays: Number(e.target.value) })}
            onBlur={() => {
              const days = Math.min(90, Math.max(1, Math.round(form.reminderDays) || 5));
              if (days !== saved?.reminderDays || days !== form.reminderDays) update({ reminderDays: days });
            }}
            aria-label="Reminder after days"
            className={`${field} w-20 text-center font-bold`}
          />
          days
        </label>
        {data.queued > 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">
            {data.queued} message{data.queued === 1 ? " is" : "s are"} waiting to go out. Messages are sent while this admin panel is open.
          </p>
        ) : null}
      </Panel>

      <Panel
        title="Message wording"
        action={
          data.connected && needsApproval ? (
            <AdminButton variant="primary" disabled={busy} onClick={() => void act(() => submitFn(), "Sent for approval.")}>
              Send for approval
            </AdminButton>
          ) : null
        }
      >
        <p className="mb-3 text-xs text-muted-foreground">
          WhatsApp must approve this wording before it can be sent (up to 48 hours). The numbered parts are filled in for each customer.
        </p>
        <ul className="space-y-3">
          {data.templates.map((t) => {
            const spec = WHATSAPP_TEMPLATES[t.kind];
            return (
              <li key={t.kind} className="rounded-2xl border border-border px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold">{KIND_LABEL[t.kind]}</p>
                  {data.connected ? <Pill tone={TEMPLATE_TONE[t.state]}>{TEMPLATE_TEXT[t.state]}</Pill> : null}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {spec.body.replace(/\{\{(\d+)\}\}/g, (_, n: string) => `[${spec.variables[Number(n) - 1] ?? n}]`)}
                </p>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Send an offer to customers">
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, PROMO_MAX_LENGTH))}
          rows={4}
          placeholder="Type your offer, e.g. This weekend PS5 gaming starts at just ₹100 per hour."
          aria-label="Offer message"
          className="w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm leading-relaxed outline-none focus:border-primary"
        />
        <p className="mt-1 text-right text-[0.65rem] text-muted-foreground">
          {message.length}/{PROMO_MAX_LENGTH}
        </p>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
            Customers who booked from
            <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={`${field} text-foreground`} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
            To
            <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={`${field} text-foreground`} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
            Branch
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={`${field} font-bold text-foreground`}>
              <option value="">All branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <AdminButton disabled={busy} onClick={() => void countAudience()}>
            Count customers
          </AdminButton>
          <AdminButton variant="primary" disabled={busy || !data.connected} onClick={() => void sendOffer()}>
            <Send className="size-3.5" aria-hidden="true" /> Send offer
          </AdminButton>
          {count !== null ? (
            <p className="text-sm font-semibold">
              {count} customer{count === 1 ? "" : "s"} will receive it
            </p>
          ) : null}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {data.connected
            ? "Numbers on the exception list are left out automatically."
            : "Sending is available once WhatsApp is linked. You can already count customers for any dates."}
        </p>
        {data.campaigns.length ? (
          <div className="mt-5">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Offers sent</p>
            <ul className="mt-2 divide-y divide-border">
              {data.campaigns.map((c) => (
                <li key={c.id} className="py-2">
                  <p className="text-sm">{c.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.recipients} customers · booked {c.fromDate} to {c.toDate} · sent {c.createdAt.slice(0, 10)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Panel>

      <Panel title="Exception list · no messages to these numbers">
        <p className="mb-3 text-xs text-muted-foreground">
          Numbers added here never receive any WhatsApp message — not even a booking confirmation.
        </p>
        <form onSubmit={(e) => void addOptOut(e)} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="Mobile number"
            aria-label="Mobile number to exclude"
            className={`${field} sm:w-44`}
          />
          <input
            value={note}
            maxLength={120}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional)"
            aria-label="Note"
            className={`${field} flex-1`}
          />
          <AdminButton type="submit" variant="primary" disabled={busy}>
            Add number
          </AdminButton>
        </form>
        {data.optouts.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No numbers on the exception list.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {data.optouts.map((o) => (
              <li key={o.phone} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold">{o.phone}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {o.note ? `${o.note} · ` : ""}added {o.createdAt.slice(0, 10)}
                  </p>
                </div>
                <AdminButton
                  variant="danger"
                  disabled={busy}
                  onClick={() => void act(() => removeFn({ data: { phone: o.phone } }), `${o.phone} can receive messages again.`)}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" /> Remove
                </AdminButton>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Recent WhatsApp messages" action={<AdminButton onClick={() => void refresh()}>Refresh</AdminButton>}>
        {data.messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">No WhatsApp messages yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.messages.map((m) => (
              <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {KIND_LABEL[m.kind] ?? m.kind} · {m.phone}
                    {m.name ? ` · ${m.name}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">{new Date(m.createdAt).toLocaleString("en-IN")}</p>
                  {m.error ? <p className="mt-0.5 break-words text-xs text-rose-700">{m.error}</p> : null}
                </div>
                <Pill tone={statusTone(m.status)}>{STATUS_TEXT[m.status] ?? m.status}</Pill>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
