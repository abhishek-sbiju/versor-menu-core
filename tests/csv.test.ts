import { describe, expect, it } from "vitest";
import { parseCsv } from "../src/csv.js";
import { rowsFromCsv } from "../src/fetch.js";

describe("parseCsv", () => {
  it("parses simple rows", () => {
    expect(parseCsv("a,b\nc,d")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("handles CRLF line endings (Google Sheets export)", () => {
    expect(parseCsv("a,b\r\nc,d\r\n")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("handles quoted cells with commas and escaped quotes", () => {
    expect(parseCsv('"Idli, Vada","She said ""hot"""\nx,y')).toEqual([
      ['Idli, Vada', 'She said "hot"'],
      ["x", "y"],
    ]);
  });

  it("handles newlines inside quoted cells", () => {
    expect(parseCsv('"line1\nline2",b')).toEqual([["line1\nline2", "b"]]);
  });

  it("keeps a trailing row without final newline", () => {
    expect(parseCsv("a,b\nc,d")).toHaveLength(2);
  });

  it("keeps empty cells positional", () => {
    expect(parseCsv("a,,c")).toEqual([["a", "", "c"]]);
  });
});

describe("rowsFromCsv", () => {
  const CSV =
    "Category,SubCategory,Name,Description,Variant,Price,DietType,Tags,Available\n" +
    "Wraps,,Tikka Wrap,,Paneer,279,veg,popular,TRUE\n" +
    "Wraps,,Tikka Wrap,,Chicken,299,non-veg,,TRUE\n";

  it("maps header names to fields and trims values", () => {
    const rows = rowsFromCsv(CSV);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.Category).toBe("Wraps");
    expect(rows[0]!.Name).toBe("Tikka Wrap");
    expect(rows[1]!.Variant).toBe("Chicken");
  });

  it("assigns 1-based sheet row numbers (header = row 1)", () => {
    const rows = rowsFromCsv(CSV);
    expect(rows[0]!._rowIndex).toBe(2);
    expect(rows[1]!._rowIndex).toBe(3);
  });

  it("skips fully blank lines", () => {
    const rows = rowsFromCsv(CSV + ",,,,,,,,\n");
    expect(rows).toHaveLength(2);
  });

  it("returns [] for an empty sheet", () => {
    expect(rowsFromCsv("")).toEqual([]);
  });
});
