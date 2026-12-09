import { describe, expect, it } from "vitest";
import {
  formatPrice,
  isAvailable,
  normalizeDiet,
  parseTags,
  priceTokenKey,
  slugify,
} from "../src/normalize.js";

describe("isAvailable", () => {
  it("treats blank as available", () => {
    expect(isAvailable("")).toBe(true);
  });
  it.each(["TRUE", "true", "Yes", "y", "1"])("accepts %s", (v) => {
    expect(isAvailable(v)).toBe(true);
  });
  it.each(["FALSE", "false", "No", "n", "0", "off"])("rejects %s", (v) => {
    expect(isAvailable(v)).toBe(false);
  });
});

describe("slugify", () => {
  it("slugs punctuation and spaces", () => {
    expect(slugify("Mains - Vegetarian")).toBe("mains-vegetarian");
    expect(slugify("Ram's Signature")).toBe("ram-s-signature");
    expect(slugify("  Hot  Beverages  ")).toBe("hot-beverages");
  });
});

describe("normalizeDiet", () => {
  it("accepts veg / non-veg / both, case-insensitive", () => {
    expect(normalizeDiet("Veg")).toBe("veg");
    expect(normalizeDiet("NON-VEG")).toBe("non-veg");
    expect(normalizeDiet("both")).toBe("both");
  });
  it("returns undefined for anything else", () => {
    expect(normalizeDiet("vegan")).toBeUndefined();
    expect(normalizeDiet("")).toBeUndefined();
  });
});

describe("parseTags", () => {
  it("accepts pipe and comma separators", () => {
    expect(parseTags("new|seafood")).toEqual(["new", "seafood"]);
    expect(parseTags("new, seafood")).toEqual(["new", "seafood"]);
  });
  it("returns [] for blank", () => {
    expect(parseTags("")).toEqual([]);
  });
});

describe("formatPrice", () => {
  it("prepends default ₹ to bare numbers", () => {
    expect(formatPrice("279")).toBe("₹279");
  });
  it("preserves an existing symbol", () => {
    expect(formatPrice("₹279")).toBe("₹279");
    expect(formatPrice("$12")).toBe("$12");
  });
  it("supports a custom currency", () => {
    expect(formatPrice("12", "AED ")).toBe("AED 12");
    expect(formatPrice("AED 12", "AED ")).toBe("AED 12");
  });
  it("returns empty for blank", () => {
    expect(formatPrice("")).toBe("");
  });
});

describe("priceTokenKey", () => {
  it("strips spaces and currency for comparison", () => {
    expect(priceTokenKey("₹179")).toBe("179");
    expect(priceTokenKey(" 179 ")).toBe("179");
    expect(priceTokenKey("AED 45", "AED ")).toBe("45");
  });
});
