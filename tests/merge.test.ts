import { describe, expect, it } from "vitest";
import { mergeVariantRows } from "../src/merge.js";
import type { SheetRow } from "../src/types.js";

let rowNum = 2;
function row(partial: Partial<SheetRow>): SheetRow {
  return {
    Category: "Test",
    SubCategory: "",
    Name: "",
    Description: "",
    Variant: "",
    Price: "",
    DietType: "",
    Tags: "",
    Available: "",
    _rowIndex: rowNum++,
    ...partial,
  };
}

describe("mergeVariantRows", () => {
  it("folds two variant rows of one dish into one item", () => {
    const items = mergeVariantRows([
      row({ Name: "Tikka Bao", Variant: "Paneer", Price: "179", DietType: "veg" }),
      row({ Name: "Tikka Bao", Variant: "Chicken", Price: "199", DietType: "non-veg" }),
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      name: "Tikka Bao",
      variants: "Paneer / Chicken",
      price: "₹179 / ₹199",
      dietType: "both",
    });
  });

  it("dedupes equal prices across variants (same tier)", () => {
    const items = mergeVariantRows([
      row({ Name: "Cafreal Bao", Variant: "Paneer", Price: "199" }),
      row({ Name: "Cafreal Bao", Variant: "Chicken", Price: "199" }),
    ]);
    expect(items[0]!.price).toBe("₹199");
    expect(items[0]!.variants).toBe("Paneer / Chicken");
  });

  it("keeps rows with different descriptions as separate items", () => {
    const items = mergeVariantRows([
      row({ Name: "Bao", Description: "2 pcs", Price: "389" }),
      row({ Name: "Bao", Description: "4 pcs", Price: "689" }),
    ]);
    expect(items).toHaveLength(2);
  });

  it("matches names case-insensitively", () => {
    const items = mergeVariantRows([
      row({ Name: "Peri Peri Bao", Variant: "Veg", Price: "179" }),
      row({ Name: "PERI PERI BAO", Variant: "Chicken", Price: "199" }),
    ]);
    expect(items).toHaveLength(1);
  });

  it("unions tags and strips empty tag arrays", () => {
    const merged = mergeVariantRows([
      row({ Name: "A", Tags: "new|spicy", Price: "1" }),
      row({ Name: "A", Tags: "spicy, popular", Price: "2" }),
    ]);
    expect(merged[0]!.tags).toEqual(["new", "spicy", "popular"]);

    const untagged = mergeVariantRows([row({ Name: "B", Price: "1" })]);
    expect(untagged[0]).not.toHaveProperty("tags");
  });

  it("skips rows without a name", () => {
    expect(mergeVariantRows([row({ Price: "100" })])).toEqual([]);
  });

  it("uses the venue currency", () => {
    const items = mergeVariantRows(
      [row({ Name: "Shawarma", Price: "18" })],
      "AED ",
    );
    expect(items[0]!.price).toBe("AED 18");
  });
});
