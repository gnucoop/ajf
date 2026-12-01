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

import {AjfStyles} from '../interface/styles';

export const slideTitleStyle: AjfStyles = {
  width: '100%',
  display: 'block',
  marginTop: '30px',
};
/** The title above a group of widgets of a slide, such as the numeric fields table. */
export const sectionTitleStyle: AjfStyles = {
  width: '100%',
  display: 'block',
};
/** A bordered box around a table or a chart and its title. */
export const cardStyle: AjfStyles = {
  display: 'block',
  boxSizing: 'border-box',
  padding: '12px 16px',
  marginBottom: '16px',
  border: '1px solid var(--ajf-border, rgb(128 128 128 / 30%))',
  borderRadius: '8px',
  minWidth: '0',
};
export const cardTitleStyle: AjfStyles = {
  width: '100%',
  display: 'block',
};
export const chartStyle: AjfStyles = {
  width: '100%',
};
/** Every cell of the numeric fields table: right-aligned figures of equal width. */
export const statsCellStyle: AjfStyles = {
  padding: '10px 12px',
  textAlign: 'right',
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
  borderBottom: '1px solid var(--ajf-border, rgb(128 128 128 / 30%))',
};
export const statsHeaderStyle: AjfStyles = {
  fontWeight: 600,
};
/** The first column: the field label. */
export const statsLabelStyle: AjfStyles = {
  textAlign: 'left',
  fontWeight: 600,
};
/**
 * Mean, median and mode: a tint of the accent, readable on light and dark palettes, with the
 * figures centred in the tinted band.
 */
export const statsHighlightStyle: AjfStyles = {
  backgroundColor: 'color-mix(in srgb, var(--ajf-accent, #0f4c5c) 10%, transparent)',
  textAlign: 'center',
};
/**
 * The chart series colours, as CSS custom properties: a host sets `--ajf-chart-1` ...
 * `--ajf-chart-10` to its own palette (dino maps its theme onto them), and ajf-chart resolves
 * them when it draws. The fallbacks are a blue-led mix built on dino's default theme: its
 * primary (through `--ajf-accent`, which a themed host already sets), accent and warn, then
 * muted complementary hues that keep many categories apart.
 */
const chartPalette = [
  'var(--ajf-chart-1, var(--ajf-accent, #205475))', // primary blue
  'var(--ajf-chart-2, #43608b)', // slate blue
  'var(--ajf-chart-3, #9173aa)', // violet
  'var(--ajf-chart-4, #3e8e8a)', // teal
  'var(--ajf-chart-5, #d29a3c)', // amber
  'var(--ajf-chart-6, #c0677a)', // rose
  'var(--ajf-chart-7, #6b9a4e)', // green
  'var(--ajf-chart-8, #7fa6c8)', // sky
  'var(--ajf-chart-9, #a6855f)', // sand
  'var(--ajf-chart-10, #8a8f98)', // grey
];
/** Series colours, cycling through the palette. */
export const backgroundColor: string[] = [];
for (let i = 0; i < 10; i++) {
  backgroundColor.push(...chartPalette);
}
/** True and false: the primary and a contrasting rose. */
export const booleanColors = [chartPalette[0], chartPalette[5]];
