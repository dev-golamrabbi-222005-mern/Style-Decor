import { describe, it, expect } from "vitest";
import { calculatePackageQuote } from "../utils/pricing";

describe("Package Quote Calculator", () => {
  it("computes tiered pricing and add-ons accurately", () => {
    expect(
      calculatePackageQuote({
        basePrice: 85000,
        guestTier: "standard",
        addons: ["Ambient Fairy Lighting"],
      })
    ).toBe(102750);
  });

  it("returns base price for intimate tier with no addons", () => {
    expect(calculatePackageQuote({ basePrice: 50000 })).toBe(50000);
  });
});
