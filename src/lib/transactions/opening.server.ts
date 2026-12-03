import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { readAllPages } from "./pages";

type Client = SupabaseClient<Database>;

const num = (v: unknown) => Number(v ?? 0) || 0;

/**
 * Cash and bank/UPI open at zero on the first day of every calendar month.
 * Only activity from that month's first day up to (but excluding) the requested
 * day is carried forward. Historical rows and stored opening balances remain
 * untouched, but a previous month's balance never flows into the new month.
 */
export async function computeOpening(
  supabase: Client,
  input: { branchId: string | null; from: string },
): Promise<{ cash: number; bank: number }> {
  const monthStart = `${input.from.slice(0, 7)}-01`;
  if (input.from <= monthStart) return { cash: 0, bank: 0 };

  let ex = supabase
    .from("daily_expenses")
    .select("amount, paid_from")
    .gte("expense_date", monthStart)
    .lt("expense_date", input.from);
  let dp = supabase
    .from("cash_deposits")
    .select("amount, deposit_to")
    .gte("deposit_date", monthStart)
    .lt("deposit_date", input.from);
  let bk = supabase
    .from("booking_transactions")
    .select("cash_amount, upi_amount, transaction_status, bookings!inner(booking_date, status, start_time, end_time)")
    .gte("bookings.booking_date", monthStart)
    .lt("bookings.booking_date", input.from);
  if (input.branchId) {
    ex = ex.eq("branch_id", input.branchId);
    dp = dp.eq("branch_id", input.branchId);
    bk = bk.eq("branch_id", input.branchId);
  }

  const [exRes, dpRes, bookingRows] = await Promise.all([
    ex,
    dp,
    readAllPages((from, to) => bk.range(from, to)),
  ]);

  const totals = { cash: 0, bank: 0 };
  for (const e of (exRes.data ?? []) as Record<string, unknown>[]) {
    if (e['paid_from'] === "bank") totals.bank -= num(e['amount']);
    else totals.cash -= num(e['amount']);
  }
  for (const d of (dpRes.data ?? []) as Record<string, unknown>[]) {
    if (d['deposit_to'] === "bank") totals.bank += num(d['amount']);
    else totals.cash += num(d['amount']);
  }
  for (const t of bookingRows as unknown as (Record<string, unknown> & {
    bookings: { status: string; start_time: string | null; end_time: string | null } | null;
  })[]) {
    const b = t.bookings;
    if (!b) continue;
    const status = String(t['transaction_status'] ?? "");
    if (status === "cancelled" || status === "refunded" || b.status === "cancelled") continue;
    // A confirmed session is only money once staff mark it completed.
    if (b.status === "confirmed" && b.start_time && b.end_time) continue;
    totals.cash += num(t['cash_amount']);
    totals.bank += num(t['upi_amount']);
  }

  return { cash: Math.round(totals.cash * 100) / 100, bank: Math.round(totals.bank * 100) / 100 };
}
