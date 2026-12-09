import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rowsFromCsv, transformRows, reorderTrailing } from "../src/index.js";

// The whole pipeline, offline, on examples/menu.csv: the shapes an owner's
// sheet actually arrives in.
const csv = readFileSync(new URL("../examples/menu.csv", import.meta.url), "utf8");
const menu = reorderTrailing(transformRows(rowsFromCsv(csv)), ["bar"]);
const items = menu.flatMap((c) => [...(c.items ?? []), ...(c.subCategories ?? []).flatMap((s) => s.items)]);
const byName = (n: string) => items.find((i) => i.name === n);

describe("examples/menu.csv end to end", () => {
  it("folds variant rows into one dish and promotes a veg/non-veg conflict to both", () => {
    const kadai = byName("Kadai")!;
    expect(kadai.variants).toBe("Paneer / Chicken");
    expect(kadai.price).toBe("₹179 / ₹199");
    expect(kadai.dietType).toBe("both");
  });
  it("keeps a price the owner typed as text, which a typed JSON endpoint would null", () => {
    expect(byName("Single Malt")!.price).toBe("₹9000 (1000ml)");
  });
  it("treats a blank Available cell as shown and FALSE as hidden", () => {
    expect(byName("Ghee Rice")).toBeDefined();
    expect(byName("Seasonal Kulfi")).toBeUndefined();
  });
  it("pins trailing categories to the end", () => {
    expect(menu[menu.length - 1]!.id).toBe("bar");
  });
});
