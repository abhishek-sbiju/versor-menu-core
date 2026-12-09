/**
 * @versor/menu-core — the Versor sync engine core.
 *
 * One venue = one VenueMenuConfig. Everything else is shared:
 *
 *   const menu = await fetchMenuCategories({
 *     sheetId: "<your-sheet-id>",
 *     gid: "0",
 *     trailingCategoryIds: ["bar", "hot-beverages", "cold-beverages"],
 *   });
 *
 * Venues without a sheet yet throw NoSheetConfiguredError — catch it and
 * render the baked-in fallback menu.
 */
import type { MenuCategory, VenueMenuConfig } from "./types.js";
import { fetchSheetRows } from "./fetch.js";
import { applyDisplayOrder, reorderTrailing, transformRows } from "./transform.js";

export * from "./types.js";
export { parseCsv } from "./csv.js";
export {
  isAvailable,
  slugify,
  normalizeDiet,
  parseTags,
  formatPrice,
  priceTokenKey,
} from "./normalize.js";
export { buildSheetCsvUrl, rowsFromCsv, fetchSheetRows } from "./fetch.js";
export { mergeVariantRows } from "./merge.js";
export { transformRows, applyDisplayOrder, reorderTrailing } from "./transform.js";

/** Fetch + transform: the one-call entry point every venue surface uses. */
export async function fetchMenuCategories(
  config: VenueMenuConfig,
): Promise<MenuCategory[]> {
  const rows = await fetchSheetRows(config);
  const categories = transformRows(rows, config);
  return reorderTrailing(
    applyDisplayOrder(categories, config.categoryDisplayOrder),
    config.trailingCategoryIds,
  );
}
