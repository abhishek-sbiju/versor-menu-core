# versor-menu-core

**Google Sheet → typed restaurant menu.** One parser, one transform, and a per-venue config, with no runtime dependencies.

This is the shared core of [Versor](https://versor.in), the web studio I run. I build websites and QR menus for restaurants and cafés, and the owner edits the menu in a Google Sheet instead of calling me. Every client site needs the same thing: read that sheet and turn it into a menu. The full write-up is at **[versor.in/whats-this-all-about](https://versor.in/whats-this-all-about)**.

## Why it exists

Each client build began as a copy of the previous one, so each had its own `sheetMenu.ts`. By the time there were 10 copies, no two were the same: one had a currency fix, another a category-order fix, a third handled a header the others didn't. A bug fixed in one venue stayed broken in the other nine.

This package is the one version all of them should share. A venue is now a config object, and everything a venue used to fork goes in that config.

**Status, honestly:** it is built and tested, but no live client has moved to it yet. Swapping a restaurant's menu parser during dinner service is the riskiest change I could make to that client, so each venue moves to this package at its next planned update.

```ts
import { fetchMenuCategories, NoSheetConfiguredError } from "@versor/menu-core";

const menu = await fetchMenuCategories({
  sheetId: "<your-sheet-id>",       // between /d/ and /edit in the sheet URL
  gid: "0",                         // which tab
  trailingCategoryIds: ["bar"],     // always last, wherever the owner puts them
  categoryIdOverrides: { "mains - vegetarian": "mains-veg" },
});
```

## Four decisions worth arguing about

**1. CSV export, not Google's JSON endpoint.** The `gviz` JSON endpoint assigns each column a single type and silently returns `null` for any cell that doesn't fit. A real owner typed `9000 (1000ml)` into the Price column, and through `gviz` that dish showed no price at all. The CSV export returns exactly what was typed. A silent null on a live menu is worse than an error, because nobody sees it.

**2. Owners type variants as rows; the parser folds them into one dish.** Owners naturally write *Kadai, Paneer, 179* on one row and *Kadai, Chicken, 199* on the next. Rows with the same name and description fold into one item: `Paneer / Chicken`, `₹179 / ₹199`. If the variants disagree on veg or non-veg, the dish becomes `both`, so neither flag is quietly dropped. Equal prices collapse into one.

**3. A venue without a sheet throws a typed error, not a crash.** `NoSheetConfiguredError` tells the site to render the menu baked in at build time. A blank menu page during service is the worst failure a restaurant site can have, so the fallback is part of the API.

**4. Columns map by header name, not position.** Owners reorder and insert columns. Matching by position would break silently on the first rearranged sheet.

## The sheet contract

```
Category | SubCategory | Name | Description | Variant | Price | DietType | Tags | Available
```

- **Available:** blank, `TRUE`, `yes`, `y` or `1` = shown; anything else hides the row. Blank means shown because owners leave it empty.
- **Tags:** `new|seafood` or `new, seafood`.
- **DietType:** `veg`, `non-veg` or `both`.
- **Price:** kept as written. A bare number gets the venue's currency symbol; an existing symbol is left alone.

[`examples/menu.csv`](examples/menu.csv) shows every case, and [`tests/example.test.ts`](tests/example.test.ts) runs it through the whole pipeline offline.

## Pipeline

```
fetch.ts      sheet → CSV text  (export URL, per-minute cache-buster)
csv.ts        CSV text → rows   (RFC 4180 quoting: commas and "" inside cells)
normalize.ts  availability, diet, tags, price formatting
merge.ts      variant rows → one MenuItem
transform.ts  rows → categories and subcategories, display order, trailing categories
```

## Run it

```bash
npm install
npm test        # 54 tests (vitest)
npm run build   # tsc → dist/
```

## What's not covered yet

One venue's drinks menu is a price matrix (domestic or imported, per peg or per bottle), which doesn't fit one Price column. It reuses this package's CSV and normalisation code but keeps its own transform until the matrix model is designed properly.

## How it was built

I designed the data model, the sheet contract and the four decisions above, and I wrote it with AI coding assistance (Claude Code). The tests are how I check that the code does what I specified: every behaviour this README describes has a test that fails if the behaviour changes.

---

Abhishek Smitha Biju · [Portfolio](https://abhishek-sbiju.github.io) · [Versor](https://versor.in)
