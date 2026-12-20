import { describe, expect, it } from "vitest";
import { consoleRewardForVisit, selectedRewardMinutes, selectedRewardPercent } from "../loyalty";
import { isGtaConsole } from "./gta";

describe("optional console free time", () => {
  it("uses the 15-minute reward by default", () => {
    expect(selectedRewardMinutes(consoleRewardForVisit(2))).toBe(15);
  });
  it("uses the 30-minute reward by default", () => {
    expect(selectedRewardMinutes(consoleRewardForVisit(7))).toBe(30);
  });
  it("uses the one-hour reward by default", () => {
    expect(selectedRewardMinutes(consoleRewardForVisit(10))).toBe(60);
  });
  it("removes declined free time without changing visit-specific expiry", () => {
    for (const visit of [2, 4, 7, 10]) {
      const reward = consoleRewardForVisit(visit);
      expect(selectedRewardMinutes(reward, false)).toBe(0);
      expect(reward?.expiresAtVisit).toBe(visit);
    }
  });
});

describe("admin-selected GTA VI consoles", () => {
  it("lets admins enable a console outside the legacy selection", () => {
    expect(isGtaConsole("vanasthalipuram", {
      name: "Console 2", station_type: "console", is_gta_enabled: true,
    })).toBe(true);
  });
  it("lets admins disable a previously included console", () => {
    expect(isGtaConsole("vanasthalipuram", {
      name: "Console 1", station_type: "console", is_gta_enabled: false,
    })).toBe(false);
  });
  it("never treats non-console stations as GTA VI consoles", () => {
    expect(isGtaConsole("vanasthalipuram", {
      name: "Console 1", station_type: "vr", is_gta_enabled: true,
    })).toBe(false);
  });
});

describe("optional percentage rewards", () => {
  it.each([[3, 10], [6, 15], [9, 20]])("visit %i uses %i percent by default and none when declined", (visit, percent) => {
    const reward = consoleRewardForVisit(visit);
    expect(selectedRewardPercent(reward)).toBe(percent);
    expect(selectedRewardPercent(reward, false)).toBe(0);
    expect(reward?.expiresAtVisit).toBe(visit);
  });
});
