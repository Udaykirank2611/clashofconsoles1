import { describe, expect, it } from "vitest";
import { isTheatreFreeTier, theatreFreeHourApplies, dussehraExperiencePrice, dussehraPs5Price, offerExtensionPrice } from "./dussehra-offer";
import { complimentaryAllowance } from "./complimentary";

// Normal PS5 1-player ladder: 1h ₹200, 2h ₹300, +₹150/h after.
const ps5Normal = (m: number) => ({ 60: 200, 120: 300, 180: 450 } as Record<number, number>)[m] ?? null;
const D = "2026-11-10";

describe("Diwali PS5 prices (10 AM–4 PM)", () => {
  it("₹120 / ₹200 / ₹250 / ₹300 per hour for 1–4 players", () => {
    expect(dussehraPs5Price(D, "11:00:00", 1, 60)).toBe(120);
    expect(dussehraPs5Price(D, "11:00:00", 2, 60)).toBe(200);
    expect(dussehraPs5Price(D, "11:00:00", 3, 60)).toBe(250);
    expect(dussehraPs5Price(D, "11:00:00", 4, 60)).toBe(300);
  });
  it("2 offer hours = ₹240", () => {
    expect(dussehraPs5Price(D, "13:00:00", 1, 120, ps5Normal)).toBe(240);
  });
  it("no offer before November or after December", () => {
    expect(dussehraPs5Price("2027-01-01", "11:00:00", 1, 60)).toBeNull();
    expect(dussehraPs5Price("2026-11-01", "11:00:00", 1, 60)).toBeNull();
  });
});

describe("Diwali extensions", () => {
  it("extension ending by 4 PM adds ₹120", () => {
    expect(offerExtensionPrice(D, "14:00:00", 60, 60, 120, ps5Normal)).toBe(120);
  });
  it("first hour after 4 PM is ₹200, the next makes the two normal hours ₹300", () => {
    expect(offerExtensionPrice(D, "14:00:00", 120, 60, 120, ps5Normal)).toBe(200);
    expect(offerExtensionPrice(D, "14:00:00", 180, 60, 120, ps5Normal)).toBe(100);
  });
});

describe("Diwali experiences", () => {
  it("Cockpit and VR ₹250/h, Snooker ₹150/h", () => {
    expect(dussehraExperiencePrice(D, "11:00:00", "driving_simulator", 60)).toBe(250);
    expect(dussehraExperiencePrice(D, "11:00:00", "vr", 60)).toBe(250);
    expect(dussehraExperiencePrice(D, "11:00:00", "snooker", 60)).toBe(150);
  });
  it("private theatre: paid packages keep normal price; free hour is its own option", () => {
    const t = { fullPrice: 999, freeHourValue: 500 };
    expect(dussehraExperiencePrice(D, "14:00:00", "private_theatre", 120, null, undefined, t)).toBeNull();
    expect(isTheatreFreeTier({ price: 0, duration_minutes: 60 })).toBe(true);
    expect(isTheatreFreeTier({ price: 999, duration_minutes: 120 })).toBe(false);
    expect(theatreFreeHourApplies(D, "15:00:00")).toBe(true);
    expect(theatreFreeHourApplies(D, "15:30:00")).toBe(false);
  });
});

describe("December prices (10 AM–4 PM)", () => {
  const Dec = "2026-12-01";
  it("charges ₹100 / ₹150 / ₹200 / ₹250 per hour for 1–4 players", () => {
    expect(dussehraPs5Price(Dec, "11:00:00", 1, 60)).toBe(100);
    expect(dussehraPs5Price(Dec, "11:00:00", 2, 60)).toBe(150);
    expect(dussehraPs5Price(Dec, "11:00:00", 3, 60)).toBe(200);
    expect(dussehraPs5Price(Dec, "11:00:00", 4, 60)).toBe(250);
  });
  it("charges two one-player offer hours at ₹200", () => {
    expect(dussehraPs5Price(Dec, "13:00:00", 1, 120, ps5Normal)).toBe(200);
  });
  it("charges 3–5 PM as one ₹100 offer hour plus one normal ₹200 hour", () => {
    expect(dussehraPs5Price(Dec, "15:00:00", 1, 120, ps5Normal)).toBe(300);
  });
  it("adds ₹100 for an extension ending by 4 PM", () => {
    expect(offerExtensionPrice(Dec, "14:00:00", 60, 60, 100, ps5Normal)).toBe(100);
  });
  it("uses the normal ladder after 4 PM", () => {
    expect(offerExtensionPrice(Dec, "14:00:00", 120, 60, 100, ps5Normal)).toBe(200);
    expect(offerExtensionPrice(Dec, "14:00:00", 180, 60, 100, ps5Normal)).toBe(100);
  });
  it("charges Cockpit and VR at ₹200/h and ends the Snooker offer", () => {
    expect(dussehraExperiencePrice(Dec, "11:00:00", "driving_simulator", 60)).toBe(200);
    expect(dussehraExperiencePrice(Dec, "11:00:00", "vr", 60)).toBe(200);
    expect(dussehraExperiencePrice(Dec, "11:00:00", "snooker", 60)).toBeNull();
  });
  it("ends the free theatre hour", () => {
    expect(theatreFreeHourApplies(Dec, "15:00:00")).toBe(false);
  });
});

describe("Complimentary items", () => {
  it("2h PS5 + 1h VR = 3 free items", () => {
    expect(
      complimentaryAllowance({
        date: D,
        sessionMinutes: 120,
        extras: [{ stationType: "vr", startTime: "16:00:00", minutes: 60 }],
      }),
    ).toBe(3);
  });
  it("the free theatre hour earns no free item", () => {
    expect(
      complimentaryAllowance({
        date: D,
        sessionMinutes: 0,
        extras: [{ stationType: "private_theatre", startTime: "12:00:00", minutes: 120, freeHour: true }],
      }),
    ).toBe(1);
  });
  it("a booking made with a membership or pass earns no free item", () => {
    expect(
      complimentaryAllowance({
        date: D,
        sessionMinutes: 120,
        extras: [{ stationType: "vr", startTime: "16:00:00", minutes: 60 }],
        passUsed: true,
      }),
    ).toBe(0);
  });
  it("December bookings earn no complimentary items", () => {
    expect(
      complimentaryAllowance({
        date: "2026-12-01",
        sessionMinutes: 120,
        extras: [{ stationType: "vr", startTime: "12:00:00", minutes: 60 }],
      }),
    ).toBe(0);
  });
});
