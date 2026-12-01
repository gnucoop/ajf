/**
 * @license
 * Copyright (C) Gnucoop soc. coop.
 *
 * This file is part of the Advanced JSON forms (ajf).
 *
 * Advanced JSON forms (ajf) is free software: you can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the License,
 * or (at your option) any later version.
 *
 * Advanced JSON forms (ajf) is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero
 * General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with Advanced JSON forms (ajf).
 * If not, see http://www.gnu.org/licenses/.
 *
 */

/**
 * The chart series colours, as CSS custom properties: a host sets `--ajf-chart-1` ...
 * `--ajf-chart-10` to its own palette (dino maps its theme onto them), and ajf-chart resolves
 * them when it draws. The fallbacks are a blue-led mix built on dino's default theme: its
 * primary (through `--ajf-accent`, which a themed host already sets), accent and warn, then
 * muted complementary hues that keep many categories apart.
 */
export const ajfChartPalette: readonly string[] = [
  'var(--ajf-chart-1, var(--ajf-accent, #205475))', // primary blue
  'var(--ajf-chart-2, #7fa6c8)', // sky: light, so it stands apart from the primary
  'var(--ajf-chart-3, #9173aa)', // violet
  'var(--ajf-chart-4, #3e8e8a)', // teal
  'var(--ajf-chart-5, #d29a3c)', // amber
  'var(--ajf-chart-6, #c0677a)', // rose
  'var(--ajf-chart-7, #6b9a4e)', // green
  'var(--ajf-chart-8, #43608b)', // slate blue
  'var(--ajf-chart-9, #a6855f)', // sand
  'var(--ajf-chart-10, #8a8f98)', // grey
];

/** The palette colour of the i-th series or point, cycling. */
export function ajfChartColor(i: number): string {
  return ajfChartPalette[i % ajfChartPalette.length];
}

/** Bar ends are rounded by this many pixels unless a chart sets its own radius. */
export const AJF_CHART_BAR_RADIUS = 4;
