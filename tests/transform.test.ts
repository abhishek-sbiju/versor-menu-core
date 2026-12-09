import { describe, expect, it, vi, afterEach } from "vitest";
import {
  applyDisplayOrder,
  reorderTrailing,
  transformRows,
} from "../src/transform.js";
import { fetchMenuCategories, NoSheetConfiguredError } from "../src/index.js";
import type { MenuCategory, SheetRow } from "../src/types.js";

let rowNum = 2;
function row(partial: Partial<SheetRow>): SheetRow {
  return {
    Category: "",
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

const cat = (id: string): MenuCategory => ({ id, title: id.toUpperCase(), items: [] });

describe("transformRows", () => {
  it("groups flat categories with items directly on the category", () => {
    const cats = transformRows([
      row({ Category: "Wraps", Name: "Veg Wrap", Price: "249" }),
      row({ Category: "Wraps", Name: "Egg Wrap", Price: "249" }),
    ]);
    expect(cats).toHaveLength(1);
    expect(cats[0]).toMatchObject({ id: "wraps", title: "Wraps" });
    expect(cats[0]!.items).toHaveLength(2);
    expect(cats[0]!.subCategories).toBeUndefined();
  });

  it("builds subcategories when the sheet uses them", () => {
    const cats = transformRows([
      row({ Category: "Bao Buns", SubCategory: "Fusion", Name: "Cafreal Bao", Price: "179" }),
      row({ Category: "Bao Buns", SubCategory: "Oriental", Name: "Teriyaki Bao", Price: "199" }),
    ]);
    expect(cats[0]!.subCategories?.map((s) => s.name)).toEqual([
      "Fusion",
      "Oriental",
    ]);
  });

  it("filters out unavailable rows and drops emptied categories", () => {
    const cats = transformRows([
      row({ Category: "Specials", Name: "Lobster", Price: "999", Available: "FALSE" }),
      row({ Category: "Wraps", Name: "Veg Wrap", Price: "249" }),
    ]);
    expect(cats.map((c) => c.id)).toEqual(["wraps"]);
  });

  it("ignores rows without a category", () => {
    const cats = transformRows([row({ Name: "Orphan", Price: "10" })]);
    expect(cats).toEqual([]);
  });

  it("applies categoryIdOverrides for stable slugs", () => {
    const cats = transformRows(
      [
        row({ Category: "Mains - Vegetarian", Name: "Kootu", Price: "220" }),
        row({ Category: "Ram's Signature", Name: "Special", Price: "450" }),
      ],
      {
        categoryIdOverrides: {
          "mains - vegetarian": "mains-veg",
          "ram's signature": "rams-signature",
        },
      },
    );
    expect(cats.map((c) => c.id)).toEqual(["mains-veg", "rams-signature"]);
  });
});

describe("applyDisplayOrder", () => {
  it("sorts listed ids and keeps unlisted stable at the end", () => {
    const out = applyDisplayOrder(
      [cat("desserts"), cat("soups"), cat("weird-new"), cat("salads")],
      ["soups", "salads", "desserts"],
    );
    expect(out.map((c) => c.id)).toEqual([
      "soups",
      "salads",
      "desserts",
      "weird-new",
    ]);
  });

  it("is a no-op without an order", () => {
    const cats = [cat("b"), cat("a")];
    expect(applyDisplayOrder(cats)).toEqual(cats);
  });
});

describe("reorderTrailing", () => {
  it("pins trailing ids to the end (CCC bar/beverages case)", () => {
    const out = reorderTrailing(
      [cat("bar"), cat("wraps"), cat("hot-beverages"), cat("mains")],
      ["bar", "hot-beverages", "cold-beverages"],
    );
    expect(out.map((c) => c.id)).toEqual([
      "wraps",
      "mains",
      "bar",
      "hot-beverages",
    ]);
  });
});

describe("fetchMenuCategories", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("throws NoSheetConfiguredError when sheetId is blank (fallback-menu venues)", async () => {
    await expect(fetchMenuCategories({ sheetId: "" })).rejects.toBeInstanceOf(
      NoSheetConfiguredError,
    );
  });

  it("fetches, transforms and orders end-to-end", async () => {
    const csv =
      "Category,SubCategory,Name,Description,Variant,Price,DietType,Tags,Available\n" +
      "Bar,,Beer,,330ml,180,,,TRUE\n" +
      "Wraps,,Veg Wrap,,,249,veg,,TRUE\n";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(csv, { status: 200 })),
    );

    const menu = await fetchMenuCategories({
      sheetId: "test-sheet",
      trailingCategoryIds: ["bar"],
    });
    expect(menu.map((c) => c.id)).toEqual(["wraps", "bar"]);
    expect(menu[1]!.items?.[0]).toMatchObject({ name: "Beer", price: "₹180" });

    const url = (fetch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0]![0] as string;
    expect(url).toContain("/spreadsheets/d/test-sheet/export?format=csv&gid=0");
  });

  it("surfaces HTTP failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("nope", { status: 403 })),
    );
    await expect(fetchMenuCategories({ sheetId: "x" })).rejects.toThrow(
      "Sheet fetch failed: 403",
    );
  });
});
