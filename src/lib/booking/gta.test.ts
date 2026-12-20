import { describe, expect, it } from "vitest";
import {
  gtaBookingPrice,
  gtaPreviewTime,
  gtaRepricedBookingPrice,
  gtaBookingExtensionPrice,
  gtaBlockMinutes,
  gtaDurationAllowed,
  gtaExtensionPrice,
  gtaSessionPrice,
  GTA_HOUR_PASSES,
  gtaHourPassPrice,
  gtaDecemberOn,
  isGtaConsole,
  GTA_DAY_PASS,
  GTA_NIGHT_PASS,
  gtaHourPassLabel,
  gtaPassStartAllowed,
  gtaPassStartMin,
  gtaPassStartOf,
  gtaWindowAllows,
  gtaWindowStarts,
  passExpiryLabel,
  GTA_NO_EXPIRY,
  splitAtMidnight,
  sessionRangeLabel,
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
  it("adds ₹250 for every hour after two", () => {
    expect(gtaSessionPrice(180, early)).toBe(700);
    expect(gtaSessionPrice(240, early)).toBe(950);
  });
  it("extending 1 hour to 2 hours makes it ₹500 in total", () =>
    expect(300 + gtaExtensionPrice(60, 60, after)).toBe(500));
  it("charges ₹250 per extension hour after two hours", () =>
    expect(gtaExtensionPrice(120, 60, after)).toBe(250));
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
  it("Vanasthalipuram uses Console 1 and 3 only", () => {
    expect(isGtaConsole("vanasthalipuram", c("Console 1"))).toBe(true);
    expect(isGtaConsole("vanasthalipuram", c("Console 3"))).toBe(true);
    expect(isGtaConsole("vanasthalipuram", c("Console 2"))).toBe(false);
    expect(isGtaConsole("vanasthalipuram", c("Console 4"))).toBe(false);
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
      [40, 4800],
      [80, 8000],
    ]));
});

describe("GTA VI December 2026 prices (IST purchase date)", () => {
  const december = new Date("2026-12-01T06:00:00Z");
  const january = new Date("2027-01-01T06:00:00Z");
  it("charges ₹250 for 1 hour and ₹450 for 2 hours", () => {
    expect(gtaDecemberOn(december)).toBe(true);
    expect(gtaSessionPrice(60, december)).toBe(250);
    expect(gtaSessionPrice(120, december)).toBe(450);
  });
  it("extends 1 hour to the ₹450 two-hour total, then adds ₹250 per hour", () => {
    expect(250 + gtaExtensionPrice(60, 60, december)).toBe(450);
    expect(gtaExtensionPrice(120, 60, december)).toBe(250);
    expect(gtaSessionPrice(180, december)).toBe(700);
  });
  it("charges 10h ₹1500, 20h ₹2600 and keeps 40h/80h unchanged", () => {
    expect(GTA_HOUR_PASSES.map((p) => gtaHourPassPrice(p, december))).toEqual([1500, 2600, 4800, 8000]);
  });
  it("charges Day and Night Passes at ₹999", () => {
    expect(gtaSessionPrice(600, december)).toBe(999);
    expect(gtaSessionPrice(480, december)).toBe(999);
  });
  it("returns to regular prices in January", () => {
    expect(gtaSessionPrice(60, january)).toBe(300);
    expect(gtaSessionPrice(120, january)).toBe(400);
    expect(gtaSessionPrice(600, january)).toBe(1200);
    expect(GTA_HOUR_PASSES.map((p) => gtaHourPassPrice(p, january))).toEqual([1800, 3000, 4800, 8000]);
  });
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
    expect(GTA_HOUR_PASSES.map((p) => gtaHourPassPrice(p, nov19))).toEqual([1800, 3000, 4800, 8000]));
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
    expect(gtaWindowPassOf(gtaWindowPassLabel(GTA_DAY_PASS))).toBe(GTA_DAY_PASS);
    expect(gtaWindowPassOf(gtaWindowPassLabel(GTA_NIGHT_PASS))).toBe(GTA_NIGHT_PASS);
    expect(gtaWindowPassOf(gtaHourPassLabel(GTA_HOUR_PASSES[0]!, "2026-11-21"))).toBe(null);
  });
  it("Day / Night Pass names carry no play day, so they never expire", () => {
    expect(gtaPassStartOf(gtaWindowPassLabel(GTA_DAY_PASS))).toBe(null);
    expect(passExpiryLabel(GTA_NO_EXPIRY)).toBe("No expiry");
    expect(passExpiryLabel("2026-12-03")).toBe("2026-12-03");
  });
  it("Day Pass is one 6-hour session between 10 AM and 8 PM", () => {
    expect(gtaWindowAllows(GTA_DAY_PASS, "10:00:00", 360)).toBe(true);
    expect(gtaWindowAllows(GTA_DAY_PASS, "14:00:00", 360)).toBe(true);
    expect(gtaWindowAllows(GTA_DAY_PASS, "14:30:00", 360)).toBe(false);
    expect(gtaWindowAllows(GTA_DAY_PASS, "10:00:00", 120)).toBe(false);
    expect(gtaWindowAllows(GTA_DAY_PASS, "09:00:00", 360)).toBe(false);
    expect(gtaWindowStarts(GTA_DAY_PASS, 60)).toEqual(["10:00:00", "11:00:00", "12:00:00", "13:00:00", "14:00:00"]);
  });
  it("Night Pass is one 6-hour session between 8 PM and 4 AM", () => {
    expect(gtaWindowAllows(GTA_NIGHT_PASS, "20:00:00", 360)).toBe(true);
    expect(gtaWindowAllows(GTA_NIGHT_PASS, "22:00:00", 360)).toBe(true);
    expect(gtaWindowAllows(GTA_NIGHT_PASS, "22:30:00", 360)).toBe(false);
    expect(gtaWindowAllows(GTA_NIGHT_PASS, "20:00:00", 120)).toBe(false);
    expect(gtaWindowStarts(GTA_NIGHT_PASS, 60)).toEqual(["20:00:00", "21:00:00", "22:00:00"]);
  });
  it("a Night Pass session is split at midnight", () => {
    expect(splitAtMidnight("20:00:00", 360)).toEqual({ sameDayMinutes: 239, overflowMinutes: 120 });
    expect(splitAtMidnight("10:00:00", 360)).toEqual({ sameDayMinutes: 360, overflowMinutes: 0 });
    expect(sessionRangeLabel("20:00:00", 360)).toBe("8:00 PM – 2:00 AM");
  });
});


describe("updated GTA VI prices from 20 December", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  it("charges two hours at ₹400 outside happy hours", () => {
    expect(gtaBookingPrice(120, "2026-12-21", "16:00:00", now)).toBe(400);
    expect(250 + gtaBookingExtensionPrice(60, 60, "2026-12-21", "16:00:00", now)).toBe(400);
  });
  it("charges ₹150 per hour in weekday happy hours", () => {
    expect(gtaBookingPrice(60, "2026-12-21", "10:00:00", now)).toBe(150);
    expect(gtaBookingPrice(120, "2026-12-21", "14:00:00", now)).toBe(300);
    expect(gtaBookingExtensionPrice(60, 60, "2026-12-21", "14:00:00", now)).toBe(150);
  });
  it("splits offer and normal hours when crossing 4 PM", () => {
    expect(gtaBookingPrice(120, "2026-12-21", "15:00:00", now)).toBe(400);
    expect(gtaBookingPrice(180, "2026-12-21", "14:00:00", now)).toBe(550);
    expect(gtaBookingExtensionPrice(60, 60, "2026-12-21", "15:00:00", now)).toBe(250);
  });
  it("does not discount an hour ending past happy hours", () => {
    expect(gtaBookingPrice(60, "2026-12-21", "15:30:00", now)).toBe(250);
  });
  it("has no happy hours on Saturday or Sunday", () => {
    expect(gtaBookingPrice(60, "2026-12-26", "10:00:00", now)).toBe(250);
    expect(gtaBookingPrice(120, "2026-12-27", "10:00:00", now)).toBe(400);
  });
  it("preserves the price of older bookings", () => {
    expect(gtaBookingPrice(120, "2026-12-21", "10:00:00", new Date("2026-12-19T12:00:00Z"))).toBe(450);
  });
  it("continues weekday happy hours after December", () => {
    expect(gtaBookingPrice(60, "2027-01-01", "10:00:00", now)).toBe(150);
    expect(gtaBookingPrice(120, "2027-01-01", "14:00:00", new Date("2027-01-01T06:00:00Z"))).toBe(300);
    expect(gtaPreviewTime("2027-01-01", null, new Date("2027-01-01T06:00:00Z"))).toBe("10:00:00");
  });
  it("keeps legacy Day and Night pass bills unchanged when rescheduled", () => {
    const purchased = new Date("2026-12-19T12:00:00Z");
    expect(gtaRepricedBookingPrice("GTA VI · Day Pass (10 AM – 8 PM)", 999, 600, "2026-12-22", "10:00:00", purchased)).toBe(999);
    expect(gtaRepricedBookingPrice("GTA VI · Night Pass (8 PM – 4 AM)", 999, 239, "2026-12-22", "20:00:00", purchased)).toBe(999);
    expect(gtaRepricedBookingPrice("GTA VI", 400, 120, "2026-12-22", "10:00:00", now)).toBe(300);
  });
});
