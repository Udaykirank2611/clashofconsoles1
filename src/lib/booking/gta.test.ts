import { describe, expect, it } from "vitest";
import {
  gtaBlockMinutes,
  gtaDurationAllowed,
  gtaExtensionPrice,
  gtaSessionPrice,
  GTA_HOUR_PASSES,
  gtaHourPassPrice,
  isGtaConsole,
  GTA_DAY_PASS,
  GTA_NIGHT_PASS,
  gtaHourPassLabel,
  gtaPassStartAllowed,
  gtaPassStartMin,
  gtaPassStartOf,
  gtaWindowAllows,
  gtaWindowPassLabel,
  gtaWindowPassOf,
} from "./gta";

describe("GTA VI pricing", () => {
  const early = new Date("2026-11-12T06:00:00Z");
  const after = new Date("2026-11-18T18:31:00Z"); // 12:01 AM IST on 19 Nov
  it("charges ₹270 for 1 hour till 18 Nov", () => expect(gtaSessionPrice(60, early)).toBe(270));
  it("charges ₹450 for 2 hours till 18 Nov", () => expect(gtaSessionPrice(120, early)).toBe(450));
  it("charges ₹300 for 1 hour from 19 Nov", () => expect(gtaSessionPrice(60, after)).toBe(300));
  it("charges ₹500 for 2 hours from 19 Nov", () => expect(gtaSessionPrice(120, after)).toBe(500));
  it("adds ₹300 for every hour after two", () => {
    expect(gtaSessionPrice(180, early)).toBe(750);
    expect(gtaSessionPrice(240, early)).toBe(1050);
  });
  it("charges ₹300 per extension hour", () => expect(gtaExtensionPrice(60)).toBe(300));
  it("Day and Night Pass cost the ₹1080 early-bird price", () => {
    const early = new Date("2026-11-12T06:00:00Z");
    expect(gtaSessionPrice(600, early)).toBe(1080);
    expect(gtaSessionPrice(480, early)).toBe(1080);
  });
  it("Day Pass starts at 10 AM and Night Pass at 8 PM only", () => {
    expect(gtaDurationAllowed(600, "10:00:00")).toBe(true);
    expect(gtaDurationAllowed(600, "11:00:00")).toBe(false);
    expect(gtaDurationAllowed(480, "20:00:00")).toBe(true);
    expect(gtaDurationAllowed(480, "19:00:00")).toBe(false);
  });
  it("Night Pass blocks the console until midnight on the booking date", () =>
    expect(gtaBlockMinutes(480)).toBe(239));
});

describe("GTA VI consoles", () => {
  const c = (name: string) => ({ name, station_type: "console" });
  it("Vanasthalipuram uses Console 1 and 3", () => {
    expect(isGtaConsole("vanasthalipuram", c("Console 1"))).toBe(true);
    expect(isGtaConsole("vanasthalipuram", c("Console 3"))).toBe(true);
    expect(isGtaConsole("vanasthalipuram", c("Console 2"))).toBe(false);
  });
  it("Sheriguda uses Console 1 and 2", () => {
    expect(isGtaConsole("sheriguda-ibp", c("Console 2"))).toBe(true);
    expect(isGtaConsole("sheriguda-ibp", c("Console 3"))).toBe(false);
  });
});

describe("GTA VI hour passes", () => {
  it("match the price list", () =>
    expect(GTA_HOUR_PASSES.map((p) => [p.hours, p.price, p.days])).toEqual([
      [10, 1620, 15],
      [20, 2700, 25],
      [40, 4800, 45],
      [80, 8000, 100],
    ]));
  it("show the regular price crossed out", () =>
    expect(GTA_HOUR_PASSES.map((p) => [p.hours, p.was])).toEqual([
      [10, 1800],
      [20, 3000],
      [40, 5000],
      [80, 10000],
    ]));
});

describe("GTA VI early bird (till 18 Nov 2026, IST)", () => {
  const nov18Late = new Date("2026-11-18T18:00:00Z"); // 11:30 PM IST on 18 Nov
  const nov19 = new Date("2026-11-18T18:31:00Z"); // 12:01 AM IST on 19 Nov
  it("Day and Night Pass cost ₹1080 up to 18 Nov and ₹1200 after", () => {
    expect(gtaSessionPrice(600, nov18Late)).toBe(1080);
    expect(gtaSessionPrice(480, nov18Late)).toBe(1080);
    expect(gtaSessionPrice(600, nov19)).toBe(1200);
    expect(gtaSessionPrice(480, nov19)).toBe(1200);
  });
  it("hour passes cost the regular price from 19 Nov", () =>
    expect(GTA_HOUR_PASSES.map((p) => gtaHourPassPrice(p, nov19))).toEqual([1800, 3000, 5000, 10000]));
  it("hour passes keep the early-bird price on 18 Nov", () =>
    expect(GTA_HOUR_PASSES.map((p) => gtaHourPassPrice(p, nov18Late))).toEqual([1620, 2700, 4800, 8000]));
});

describe("GTA VI pass start dates", () => {
  const before = new Date("2026-11-15T06:00:00Z");
  const later = new Date("2026-11-25T06:00:00Z");
  it("passes bought before launch can start no earlier than 19 Nov", () => {
    expect(gtaPassStartMin(before)).toBe("2026-11-19");
    expect(gtaPassStartAllowed("2026-11-18", before)).toBe(false);
    expect(gtaPassStartAllowed("2026-11-22", before)).toBe(true);
  });
  it("passes bought after launch can start no earlier than today", () => {
    expect(gtaPassStartAllowed("2026-11-24", later)).toBe(false);
    expect(gtaPassStartAllowed("2026-11-25", later)).toBe(true);
  });
  it("reads the chosen start day and pass type from the pass name", () => {
    expect(gtaPassStartOf(gtaHourPassLabel(GTA_HOUR_PASSES[0]!, "2026-11-21"))).toBe("2026-11-21");
    expect(gtaWindowPassOf(gtaWindowPassLabel(GTA_DAY_PASS, "2026-11-21"))).toBe(GTA_DAY_PASS);
    expect(gtaWindowPassOf(gtaWindowPassLabel(GTA_NIGHT_PASS, "2026-11-21"))).toBe(GTA_NIGHT_PASS);
    expect(gtaWindowPassOf(gtaHourPassLabel(GTA_HOUR_PASSES[0]!, "2026-11-21"))).toBe(null);
  });
  it("Day Pass sessions must sit between 10 AM and 8 PM", () => {
    expect(gtaWindowAllows(GTA_DAY_PASS, "10:00:00", 360)).toBe(true);
    expect(gtaWindowAllows(GTA_DAY_PASS, "19:00:00", 120)).toBe(false);
    expect(gtaWindowAllows(GTA_DAY_PASS, "09:00:00", 60)).toBe(false);
  });
  it("Night Pass sessions start from 8 PM", () => {
    expect(gtaWindowAllows(GTA_NIGHT_PASS, "20:00:00", 120)).toBe(true);
    expect(gtaWindowAllows(GTA_NIGHT_PASS, "19:00:00", 60)).toBe(false);
  });
});
