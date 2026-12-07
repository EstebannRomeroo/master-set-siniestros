# Card detail view

**Objective:** Clicking a card opens an expanded view with a large, readable image and the full
card information (HP, types, stage, abilities, attacks with cost/damage/effect, weakness,
resistance, retreat, rarity, illustrator, set, regulation mark, flavor text, trainer/energy effect).

**Problem:** The grid only shows small `low.webp` thumbnails; card text is unreadable and no details exist.

**Scope:** Both pages (Siniestros and Akira Egawa). Sleeve cards keep their current link behavior.

**Data source (verified 2026-12-07):** `https://api.tcgdex.net/v2/es/cards/<id>` returns Spanish
data with `access-control-allow-origin: *`; fall back to `/v2/en/` on failure. The 8 Akira Egawa
cards with `images.pokemontcg.io` images use `https://api.pokemontcg.io/v2/cards/<id>` (English).
Large image: TCGdex `low.webp` → `high.webp`; pokemontcg `X.png` → `X_hires.png`.

**Constraints:** No new dependencies. Native `<dialog>`. Fetched at runtime (no catalog regeneration).
Image shows immediately; details load after. Failure keeps the image and shows a short message.

**Delivery strategy:** ask-on-risk. Forecast ~250 authored lines.
**Route:** delegated writer (page, client script, CSS, lib + test: 4+ non-trivial files).

## Tasks

- [x] T1 — Pure `src/lib/card-detail.ts`: `hiresUrl(img)`, `detailSources(card)` and normalizers
  for TCGdex and pokemontcg payloads into one view model. RED/GREEN test in `tests/`.
- [x] T2 — `<dialog>` markup + click/keyboard open in `checklist.ts`, rendering of the view model,
  styles in `binder.css` (both themes, mobile). Checks: npm test, npm run build.

## Evidence

- T1 RED: `npm test` failed with ERR_MODULE_NOT_FOUND for `src/lib/card-detail.ts` (13/14 after the
  source-order change: detailSources test failed). GREEN: `npm test` 14/14 pass.
- T2: `npm run build` completes (2 pages); dist has 170 card buttons + 1 dialog on `/`, 95 + 1 on `/akira-egawa/`.
- Smoke (real APIs, 2026-12-07): sv09-101, me06-067 and swsh9tg-TG05 all normalize from TCGdex es;
  high-res images return 200. `api.pokemontcg.io` returned 500/503 at test time.

**Accepted change:** all 8 pokemontcg-image cards exist on TCGdex es (verified 200), so every card
tries TCGdex es → en first; the pokemontcg API is only the last fallback for those 8.

## Next step

Manual browser check of the dialog (desktop/mobile, both themes, Esc/backdrop/close, keyboard open),
then work-unit commit on `feat/card-detail`.
