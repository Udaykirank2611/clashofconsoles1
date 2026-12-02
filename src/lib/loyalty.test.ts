import { describe, expect, it } from "vitest";
import { consoleDiscount, consoleRewardForVisit, cycleVisit, isLoyaltyConsole, loyaltyTimeEligible } from "./loyalty";
import { computeBill } from "./booking/pricing";

describe("repeating console visit rewards", () => {
  it("excludes 10 AM–4 PM happy-hour starts from visits and rewards", () => {
    expect(loyaltyTimeEligible("10:00")).toBe(false);
    expect(loyaltyTimeEligible("15:30")).toBe(false);
    expect(loyaltyTimeEligible("15:59")).toBe(false);
  });
  it("allows visits and rewards only from 4 PM onward", () => {
    expect(loyaltyTimeEligible("16:00")).toBe(true);
    expect(loyaltyTimeEligible("22:30")).toBe(true);
    expect(loyaltyTimeEligible("09:00")).toBe(false);
    expect(loyaltyTimeEligible(undefined)).toBe(false);
  });
  it("has no first-visit reward", () => expect(consoleRewardForVisit(1)).toBeNull());
  it("adds 15 minutes on visit 2", () => expect(consoleRewardForVisit(2)?.minutes).toBe(15));
  it("discounts visit 3 by 10 percent", () => expect(consoleRewardForVisit(3)?.percent).toBe(10));
  it("adds 15 minutes on visit 4", () => expect(consoleRewardForVisit(4)?.minutes).toBe(15));
  it("grants a soft drink on visit 5", () => expect(consoleRewardForVisit(5)?.kind).toBe("soft_drink"));
  it("discounts visit 6 by 15 percent", () => expect(consoleRewardForVisit(6)?.percent).toBe(15));
  it("adds 30 minutes on visit 7", () => expect(consoleRewardForVisit(7)?.minutes).toBe(30));
  it("grants a snack on visit 8", () => expect(consoleRewardForVisit(8)?.kind).toBe("snack"));
  it("discounts visit 9 by 20 percent", () => expect(consoleRewardForVisit(9)?.percent).toBe(20));
  it("adds one hour on visit 10", () => expect(consoleRewardForVisit(10)?.minutes).toBe(60));
  it("starts again after ten and gives visit 12 the second reward", () => {
    expect(cycleVisit(11)).toBe(1);
    expect(consoleRewardForVisit(11)).toBeNull();
    expect(consoleRewardForVisit(12)?.minutes).toBe(15);
    expect(consoleRewardForVisit(12)?.expiresAtVisit).toBe(12);
  });
  it("sets expiry to exactly the matching visit", () => {
    for (const visit of [2, 3, 4, 5, 6, 7, 8, 9, 10, 22]) {
      expect(consoleRewardForVisit(visit)?.expiresAtVisit).toBe(visit);
    }
  });
  it("counts only paid consoles, excluding passes, parties and other games", () => {
    expect(isLoyaltyConsole("console")).toBe(true);
    expect(isLoyaltyConsole("console", false, true)).toBe(false);
    expect(isLoyaltyConsole("console", true)).toBe(false);
    for (const type of ["vr", "driving_simulator", "snooker", "private_theatre", undefined]) {
      expect(isLoyaltyConsole(type)).toBe(false);
    }
  });
  it("discounts the console price only, not food, passes or other experiences", () => {
    const discount = consoleDiscount(100, consoleRewardForVisit(3)?.percent ?? 0);
    const bill = computeBill({ gamingSubtotal: 500, foodSubtotal: 200, loyaltyDiscount: discount });
    expect(discount).toBe(10);
    expect(bill.gamingDiscount).toBe(10);
    expect(bill.foodDiscount).toBe(0);
    expect(bill.grandTotal).toBe(690);
  });
  it("recalculates a percent reward from the changed console price", () => {
    expect(consoleDiscount(300, 15)).toBe(45);
    expect(consoleDiscount(400, 15)).toBe(60);
  });
});