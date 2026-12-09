/**
 * Canonical Versor menu data model.
 *
 * This is the shape every client surface (menu card, website /menu, PDF
 * renderer, admin dashboard) consumes. It matches the dominant shape used
 * across the deployed fleet (CCC, Kaylir, OCB, Tuscan, EastCoast).
 */

export type DietType = "veg" | "non-veg" | "both";

export interface MenuItem {
  name: string;
  /** Display price, already currency-formatted, e.g. "₹179 / ₹199". */
  price: string;
  description?: string;
  /** Display variants joined with " / ", e.g. "Paneer / Chicken". */
  variants?: string;
  tags?: string[];
  dietType?: DietType;
}

export interface MenuSubCategory {
  name: string;
  items: MenuItem[];
}

export interface MenuCategory {
  id: string;
  title: string;
  description?: string;
  /** Present when the category has real subcategories… */
  subCategories?: MenuSubCategory[];
  /** …otherwise items sit directly on the category. */
  items?: MenuItem[];
}

/**
 * One parsed sheet row, keyed by header name.
 *
 * Expected sheet column order (header row):
 *   Category | SubCategory | Name | Description | Variant |
 *   Price    | DietType    | Tags | Available
 */
export interface SheetRow {
  Category: string;
  SubCategory: string;
  Name: string;
  Description: string;
  Variant: string;
  Price: string;
  DietType: string;
  Tags: string;
  Available: string;
  /** 1-based sheet row number (header = row 1) — used by admin tooling. */
  _rowIndex: number;
}

/**
 * Per-venue configuration. This is the ONLY thing that should differ
 * between two venues consuming menu-core — everything else is shared code.
 */
export interface VenueMenuConfig {
  /** Google Sheet id (the long token between /d/ and /edit in the URL). */
  sheetId: string;
  /** Tab gid (after gid= in the URL). Defaults to "0" (first tab). */
  gid?: string;
  /** Currency symbol prepended to bare prices. Defaults to "₹". */
  currency?: string;
  /**
   * Category ids pinned to the end of the nav regardless of sheet order
   * (e.g. CCC: ["bar", "hot-beverages", "cold-beverages"]).
   */
  trailingCategoryIds?: string[];
  /**
   * Explicit slug for a category title when the auto-slug must stay stable
   * however the client spells it. Keys are lowercased trimmed titles.
   * (e.g. { "mains - vegetarian": "mains-veg" })
   */
  categoryIdOverrides?: Record<string, string>;
  /**
   * Explicit display order of category ids. Categories not listed keep a
   * stable position after the listed ones. Applied before trailing pins.
   */
  categoryDisplayOrder?: string[];
}

/** Thrown when a venue has no sheet wired up — callers render their baked-in fallback menu. */
export class NoSheetConfiguredError extends Error {
  constructor() {
    super("VenueMenuConfig.sheetId is empty — render the baked-in fallback menu");
    this.name = "NoSheetConfiguredError";
  }
}
