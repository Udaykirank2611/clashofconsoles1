import { describe, expect, it } from "vitest";
import { computeOpening } from "./opening.server";

type Client = Parameters<typeof computeOpening>[0];
type Row = Record<string, unknown>;

function mockClient(tables: Record<string, Row[]>, lowerBounds: string[] = []) {
  const client = {
    from: (table: string) => {
      const rows = tables[table] ?? [];
      const builder = {
        select: () => builder,
        gte: (_column: string, value: string) => {
          lowerBounds.push(value);
          return builder;
        },
        lt: () => builder,
        eq: () => builder,
        range: (from: number, to: number) =>
          Promise.resolve({ data: rows.slice(from, to + 1), error: null }),
        then: (resolve: (value: { data: Row[]; error: null }) => unknown) =>
          Promise.resolve({ data: rows, error: null }).then(resolve),
      };
      return builder;
    },
  };
  return client as unknown as Client;
}

describe("monthly cash and UPI opening balances", () => {
  it("opens at zero on the first day of the month without reading old balances", async () => {
    const client = mockClient({});
    await expect(computeOpening(client, { branchId: null, from: "2026-12-01" })).resolves.toEqual({
      cash: 0,
      bank: 0,
    });
  });

  it("carries only current-month activity into later opening balances", async () => {
    const lowerBounds: string[] = [];
    const client = mockClient(
      {
        daily_expenses: [{ amount: 50, paid_from: "cash" }],
        cash_deposits: [{ amount: 100, deposit_to: "bank" }],
        booking_transactions: [
          {
            cash_amount: 200,
            upi_amount: 300,
            transaction_status: "completed",
            bookings: { status: "completed", start_time: "18:00", end_time: "19:00" },
          },
        ],
      },
      lowerBounds,
    );

    await expect(computeOpening(client, { branchId: null, from: "2026-12-03" })).resolves.toEqual({
      cash: 150,
      bank: 400,
    });
    expect(lowerBounds).toEqual(["2026-12-01", "2026-12-01", "2026-12-01"]);
  });
});
