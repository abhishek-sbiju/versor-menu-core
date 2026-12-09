import type { MenuItem, SheetRow } from "./types.js";
import { formatPrice, normalizeDiet, parseTags, priceTokenKey } from "./normalize.js";

/** Append a variant price; skip if it matches the last segment (same tier, e.g. Paneer + Chicken). */
function appendMergedPrice(
  existing: string | undefined,
  addition: string,
  currency: string,
): string {
  if (!addition) return existing ?? "";
  if (!existing) return addition;
  const parts = existing.split(/\s*\/\s*/);
  const last = parts[parts.length - 1] ?? "";
  if (priceTokenKey(last, currency) === priceTokenKey(addition, currency)) return existing;
  return `${existing} / ${addition}`;
}

/**
 * Fold multiple variant-rows of the same dish into a single MenuItem.
 *
 * Rows match when Name + Description match (case-insensitive). Variants and
 * prices are joined with " / " so the menu reads: dish · tags · Veg / … ·
 * ₹… / ₹…. One sheet row with slash-separated Variant stays one item.
 */
export function mergeVariantRows(rows: SheetRow[], currency = "₹"): MenuItem[] {
  const items: MenuItem[] = [];
  const index = new Map<string, number>();

  for (const row of rows) {
    const name = row.Name?.trim();
    if (!name) continue;

    const key = `${name.toLowerCase()}|${(row.Description || "")
      .toLowerCase()
      .trim()}`;

    const existing = index.get(key);
    if (existing === undefined) {
      const diet = normalizeDiet(row.DietType);
      items.push({
        name,
        description: row.Description?.trim() || undefined,
        variants: row.Variant?.trim() || undefined,
        price: formatPrice(row.Price, currency),
        dietType: diet,
        tags: parseTags(row.Tags),
      });
      index.set(key, items.length - 1);
    } else {
      const item = items[existing]!;
      const newVariant = row.Variant?.trim();
      const newPrice = formatPrice(row.Price, currency);
      const newDiet = normalizeDiet(row.DietType);

      if (newVariant) {
        item.variants = item.variants
          ? `${item.variants} / ${newVariant}`
          : newVariant;
      }
      if (newPrice) {
        item.price = appendMergedPrice(item.price, newPrice, currency);
      }
      if (newDiet && item.dietType && item.dietType !== newDiet) {
        item.dietType = "both";
      } else if (newDiet && !item.dietType) {
        item.dietType = newDiet;
      }
      const newTags = parseTags(row.Tags);
      if (newTags.length) {
        const set = new Set([...(item.tags ?? []), ...newTags]);
        item.tags = Array.from(set);
      }
    }
  }

  // Strip empty tags arrays for cleanliness
  return items.map((it) => {
    if (it.tags && it.tags.length === 0) {
      const { tags: _tags, ...rest } = it;
      return rest as MenuItem;
    }
    return it;
  });
}
