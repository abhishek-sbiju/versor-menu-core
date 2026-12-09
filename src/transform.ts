import type {
  MenuCategory,
  MenuSubCategory,
  SheetRow,
  VenueMenuConfig,
} from "./types.js";
import { isAvailable, slugify } from "./normalize.js";
import { mergeVariantRows } from "./merge.js";

function categoryId(title: string, overrides?: Record<string, string>): string {
  const key = title.toLowerCase().trim();
  return overrides?.[key] ?? slugify(title);
}

/** Group flat rows → MenuCategory[] (insertion order preserved). */
export function transformRows(
  rows: SheetRow[],
  config: Pick<VenueMenuConfig, "currency" | "categoryIdOverrides"> = {},
): MenuCategory[] {
  const available = rows.filter((r) => isAvailable(r.Available));

  // Preserve insertion order:  Map<categoryTitle, Map<subCategoryName, rows[]>>
  const byCat = new Map<string, Map<string, SheetRow[]>>();

  for (const row of available) {
    const cat = row.Category?.trim();
    if (!cat) continue;
    const sub = row.SubCategory?.trim() || "";

    if (!byCat.has(cat)) byCat.set(cat, new Map());
    const subMap = byCat.get(cat)!;
    if (!subMap.has(sub)) subMap.set(sub, []);
    subMap.get(sub)!.push(row);
  }

  const categories: MenuCategory[] = [];
  byCat.forEach((subMap, catTitle) => {
    const id = categoryId(catTitle, config.categoryIdOverrides);
    const hasRealSubs =
      subMap.size > 1 || (subMap.size === 1 && !subMap.has(""));

    if (hasRealSubs) {
      const subCategories: MenuSubCategory[] = [];
      subMap.forEach((subRows, subName) => {
        const items = mergeVariantRows(subRows, config.currency);
        if (items.length === 0) return;
        subCategories.push({ name: subName || catTitle, items });
      });
      if (subCategories.length === 0) return;
      categories.push({ id, title: catTitle, subCategories });
    } else {
      const items = mergeVariantRows(subMap.get("") ?? [], config.currency);
      if (items.length === 0) return;
      categories.push({ id, title: catTitle, items });
    }
  });

  return categories;
}

/**
 * Sort categories by an explicit id list; unlisted categories keep a stable
 * position after the listed ones (so a client adding a new sheet section
 * never reshuffles the page).
 */
export function applyDisplayOrder(
  categories: MenuCategory[],
  order?: string[],
): MenuCategory[] {
  if (!order || order.length === 0) return categories;
  const rank = new Map(order.map((id, i) => [id, i]));
  return [...categories].sort((a, b) => {
    const ra = rank.get(a.id) ?? order.length;
    const rb = rank.get(b.id) ?? order.length;
    return ra - rb; // Array.prototype.sort is stable → unlisted keep sheet order
  });
}

/** Pin the given category ids to the end of the nav, in the given order. */
export function reorderTrailing(
  categories: MenuCategory[],
  trailingIds?: string[],
): MenuCategory[] {
  if (!trailingIds || trailingIds.length === 0) return categories;
  const byId = new Map(categories.map((c) => [c.id, c]));
  const trail = trailingIds
    .map((id) => byId.get(id))
    .filter((c): c is MenuCategory => Boolean(c));
  const trailSet = new Set(trailingIds);
  const rest = categories.filter((c) => !trailSet.has(c.id));
  return [...rest, ...trail];
}
