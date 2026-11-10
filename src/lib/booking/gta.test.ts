import { describe, expect, it } from "vitest";
import {
  gtaBlockMinutes,
  gtaDurationAllowed,
  gtaExtensionPrice,
  gtaSessionPrice,
  GTA_HOUR_PASSES,
  isGtaConsole,
} from "./gta";

describe("GTA VI pricing", () => {
  it("charges ₹270 for 1 hour", () => expect(gtaSessionPrice(60)).toBe(270));
  it("charges ₹450 for 2 hours", () => expect(gtaSessionPrice(120)).toBe(450));
  it("adds ₹300 for every hour after two", () => {
    expect(gtaSessionPrice(180)).toBe(750);
    expect(gtaSessionPrice(240)).toBe(1050);
  });
  it("charges ₹300 per extension hour", () => expect(gtaExtensionPrice(60)).toBe(300));
  it("Day and Night Pass cost the ₹1080 early-bird price", () => {
    expect(gtaSessionPrice(600)).toBe(1080);
    expect(gtaSessionPrice(480)).toBe(1080);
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
