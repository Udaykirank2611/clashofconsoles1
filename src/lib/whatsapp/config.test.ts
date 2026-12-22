import { describe, expect, it } from "vitest";
import {
  bookingConfirmationParams,
  cleanParam,
  nextRewardText,
  promotionParams,
  reminderHours,
  toIndianMobile,
  WHATSAPP_TEMPLATES,
} from "./config";

describe("whatsapp messaging rules", () => {
  it("accepts only Indian mobiles, whatever the stored format", () => {
    expect(toIndianMobile("+91 98765 43210")).toBe("9876543210");
    expect(toIndianMobile("09876543210")).toBe("9876543210");
    expect(toIndianMobile("12345")).toBeNull();
    expect(toIndianMobile("5876543210")).toBeNull();
  });

  it("tells the customer their next reward", () => {
    expect(nextRewardText(1)).toBe("15 minutes free console gaming on your next console visit");
    expect(nextRewardText(9)).toBe("1 hour free console gaming on your next console visit");
    expect(nextRewardText(10)).toBe("15 minutes free console gaming in 2 console visits");
  });

  it("removes line breaks from typed offers", () => {
    expect(cleanParam("Line one\n\nLine two")).toBe("Line one Line two");
    expect(promotionParams("Rahul Kumar", "Hello\nplayers")).toEqual(["Rahul", "Hello players"]);
  });

  it("fills every variable of each approved message", () => {
    const params = bookingConfirmationParams({
      name: "Rahul K", branch: "Sheriguda", reference: "COC-1", date: "2026-11-20", start: "18:30:00", end: "20:30:00",
    });
    expect(params).toEqual(["Rahul", "Sheriguda", "COC-1", "Fri, 20 Nov 2026", "6:30 PM – 8:30 PM"]);
    for (const spec of Object.values(WHATSAPP_TEMPLATES)) {
      expect(spec.body.match(/\{\{\d+\}\}/g)?.length).toBe(spec.variables.length);
      expect(spec.example.length).toBe(spec.variables.length);
    }
  });

  it("sends reminders only between 10 AM and 8 PM India time", () => {
    expect(reminderHours(new Date("2026-12-22T04:30:00Z"))).toBe(true); // 10:00 IST
    expect(reminderHours(new Date("2026-12-22T04:00:00Z"))).toBe(false); // 9:30 IST
    expect(reminderHours(new Date("2026-12-22T14:30:00Z"))).toBe(false); // 8:00 PM IST
  });
});
