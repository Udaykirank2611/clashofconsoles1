import { describe, expect, it } from "vitest";
import { dussehraPs5Price } from "./dussehra-offer";

const normal = (m: number) => (m / 60) * 200;

describe("Dussehra offer hours", () => {
  it("3–5 PM PS5 (1 player): 1 offer hour ₹100 + 1 normal hour ₹200 = ₹300", () => {
    expect(dussehraPs5Price("2026-10-30", "15:00:00", 1, 120, normal)).toBe(300);
  });
  it("a session fully inside 10 AM–4 PM stays at the offer price", () => {
    expect(dussehraPs5Price("2026-10-30", "14:00:00", 1, 120, normal)).toBe(200);
  });
  it("an hour ending after 4 PM (3:30–4:30) gets no offer", () => {
    expect(dussehraPs5Price("2026-10-30", "15:30:00", 1, 60, normal)).toBeNull();
  });
  it("extension 3–4 PM gets the offer ₹100; 4–5 PM extension does not", () => {
    expect(dussehraPs5Price("2026-10-30", "15:00:00", 1, 60, normal)).toBe(100);
    expect(dussehraPs5Price("2026-10-30", "16:00:00", 1, 60, normal)).toBeNull();
  });
});
