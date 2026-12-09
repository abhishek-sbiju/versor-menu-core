import { parseCsv } from "./csv.js";
import { NoSheetConfiguredError, type SheetRow, type VenueMenuConfig } from "./types.js";

export function buildSheetCsvUrl(config: VenueMenuConfig): string {
  // Cache-buster: a per-minute token keeps edits fresh without hammering
  // the endpoint.
  const bust = Math.floor(Date.now() / 60000);
  const gid = config.gid ?? "0";
  return (
    `https://docs.google.com/spreadsheets/d/${config.sheetId}` +
    `/export?format=csv&gid=${encodeURIComponent(gid)}` +
    `&_=${bust}`
  );
}

/** Map raw CSV rows (header first) to SheetRow objects keyed by header name. */
export function rowsFromCsv(text: string): SheetRow[] {
  const rows = parseCsv(text).filter((r) => r.some((c) => c.trim() !== ""));
  if (rows.length === 0) return [];

  const header = (rows[0] ?? []).map((h) => h.trim());
  return rows.slice(1).map((r, index) => {
    const obj: Record<string, string | number> = {};
    header.forEach((key, i) => {
      obj[key || `col${i}`] = (r[i] ?? "").trim();
    });
    obj._rowIndex = index + 2; // +1 for header, +1 for 0-index
    return obj as unknown as SheetRow;
  });
}

export async function fetchSheetRows(config: VenueMenuConfig): Promise<SheetRow[]> {
  if (!config.sheetId) throw new NoSheetConfiguredError();

  const res = await fetch(buildSheetCsvUrl(config));
  if (!res.ok) throw new Error(`Sheet fetch failed: ${res.status}`);
  return rowsFromCsv(await res.text());
}
