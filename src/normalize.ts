import type { DietType } from "./types.js";

/** Blank cells count as available; only an explicit "false"/"no"/"0" hides a row. */
export function isAvailable(value: string): boolean {
  const v = String(value).toLowerCase().trim();
  return v === "" || v === "true" || v === "yes" || v === "y" || v === "1";
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeDiet(v: string): DietType | undefined {
  const d = v.toLowerCase().trim();
  if (d === "veg" || d === "non-veg" || d === "both") return d;
  return undefined;
}

/** Accept both "new|seafood" and "new, seafood". */
export function parseTags(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[|,]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Preserve an existing currency symbol; otherwise prepend the venue's. */
export function formatPrice(raw: string, currency = "₹"): string {
  const v = String(raw).trim();
  if (!v) return "";
  if (v.includes(currency) || /^[₹$€£]/.test(v)) return v;
  return `${currency}${v}`;
}

/** Strip spaces and a leading currency symbol for comparing two formatted prices. */
export function priceTokenKey(p: string, currency = "₹"): string {
  const cur = currency.replace(/\s/g, "");
  const stripped = String(p).replace(/\s/g, "");
  return cur && stripped.startsWith(cur)
    ? stripped.slice(cur.length)
    : stripped.replace(/^[₹$€£]/u, "");
}
