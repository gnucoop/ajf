# Report design rules — after "narrow tables share the chart grid"

These rules apply to every report: **custom (xls) reports** and the **autoreport**
(`automaticReport()`). In Dino, the autoreport appears on two pages, the form's Charts page and
the form editor's report tab. Both render the same output with no layout overrides of their own,
so every rule below holds on both. Changes from today are marked **NEW**.

---

## 1. The grid

| What | Width in a row (> 1024px) | 901–1024px | ≤ 900px | Alignment of a short row |
|---|---|---|---|---|
| Chart | 1/3 (max 3 per row) | 1/2 | full | left |
| **NEW** Narrow table (≤ 3 columns and ≤ 12 rows including the header) | 1/3, sharing the row with charts | 1/2 | full | left |
| Other table (≥ 4 columns or > 12 rows), paginated table, paginated list, dialog list | full row | full | full | — |
| Indicator (custom reports only) | 1/6 (max 6 per row, in a row of their own) | 1/3 | 1/2 | **centred** |
| Text / heading (h1–h4, paragraphs) | full row | full | full | — |
| Nested layout or column | full row | full | full | — |

- **A lone chart stays a third.** Charts never grow to fill an empty row, so every chart is drawn
  at the same size and can be compared with the others.
- **Rows don't wait.** A full-row item (a heading, a wide table, a row of indicators) ends the
  current row. The next chart starts a new row, aligned left.
- **Nothing leaves a hole.** A widget hidden by its condition, or a chart card whose charts have
  no data, takes no cell. The cards after it move up.
- **Cards in a row are the same height** (the tallest one sets it). This is unchanged.
- **Where the grids are:**
  - **Autoreport:** one grid per slide. Above it, the slide title (h1) and, when the slide has
    numeric fields, the stats table (12 columns, always a full row).
  - **Custom report:** one grid for the whole report, built from the sheets in their order.
    Consecutive `single` sheets are grouped into indicator rows.
- **NEW — how a table is classified:**
  - The grid looks at the table as it is drawn, after its formulas have run, and counts cells
    on every row. A header with merged cells doesn't make a wide table count as narrow.
  - Only a table placed directly in the grid counts. The rows of a paginated list are small
    tables too, but the list keeps a full row.
  - Saved reports get the new layout with no re-import.
  - The autoreport's stats table has 12 columns, so in practice the narrow-table rule matters
    for custom reports. It still applies the same way to any report.

## 2. Cards

- Charts, tables and indicators are **cards**: a 1px `--ajf-border` border, 8px radius, 16px
  padding.
- Text and headings are **not cards**. They have no background and no box, only typography.
- **Tables:** ruled rows, and a thin `--ajf-border` line between columns. This includes paginated
  tables and the rows of a paginated list.

## 3. Charts (the same look in both kinds of report)

- **Title:** in the card header, not on the canvas. "Figura N." becomes a small muted label
  above the title, which is 16/24 500.
- **Legend:**
  - A single series has no legend.
  - Pie, doughnut and polar charts have an html legend beside or under the chart, depending on
    the card's width rather than the window's.
  - A doughnut has a 62% hole.
- **Bars:** no grid lines along the category axis.
- **Size:** Chart.js sets the size, and no host CSS can stretch a canvas.
- **Colours:** `--ajf-chart-1..10`. Chart-2 (sky) is kept clearly apart from chart-1.
- **Updates:** an updated chart is redrawn from its inputs. A line chart no longer comes out
  empty after an update.

## 4. Indicators (custom reports, `single` sheets)

- **Content:**
  - A title (the sheet's `html`), 16/24 500.
  - The value (`current_value`), 40/48 600, written in the page's language with up to
    2 decimals.
  - An optional change (`percentage_change`), shown as a pill: green going up, red going down,
    grey when flat.
  - Under the pill, "compared with the previous value".
  - When the change isn't a number, the pill reads "n/a" and the text under it reads
    "no previous value".
- **Placement:** the value and the pill follow straight after the title, at the top of the
  card. They are not pinned to the bottom.
- **Sheet names:** a sheet becomes an indicator only when its name contains `single` in lower
  case, and doesn't contain `table`, `chart`, `image`, `html` or `graph`. Excel cuts names off
  at 31 characters, so copies of a sheet can lose the word: "Copia di Copia di Copia di sing".

## 5. Headings and text

| Tag | Size | Number in the text |
|---|---|---|
| h1 | 30/38 700 | "2. Title": the number in the accent colour |
| h2 | 22/30 700, with a rule under it | "1. Title": becomes a "Section 1" label above it, in the accent colour |
| h3 | 18/26 500 | "1.1 Title": the number in a monospace font |
| h4 | 16/24 500 | "Figura 1. Title": the figure label above it, muted |
| text | 14/22 | |
| `small`, `.ajf-note` | 12/18 | |

A year is never read as a section number, so "2023 in numbers" stays as it is.

## 6. Differences that remain between the autoreport and custom reports

| | Autoreport | Custom report |
|---|---|---|
| Order of bar categories | as the choices | sorted by value |
| "count · %" labels on bars | yes | no |
| Total in the doughnut's hole | yes | no |
| Subtitle (answers · missing values) | yes | no |
| Indicators | — | yes |
| Stats table of numeric fields | yes | — |
| Figure label in PDF and Word exports | — | not split out |

