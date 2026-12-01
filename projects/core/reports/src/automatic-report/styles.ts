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
const bgColor = [
  'rgba(54, 162, 235, 0.6)', // blue
  'rgba(255, 99, 132, 0.6)', // red
  'rgba(255, 159, 64, 0.6)', // orange
  'rgba(255, 205, 86, 0.6)', // yellow
  'rgba(75, 192, 192, 0.6)', // green
  'rgba(153, 102, 255, 0.6)', // purple
  'rgba(201, 203, 207, 0.6)' // grey
];
export const backgroundColor: string[] = [];
for (let i = 0; i < 10; i++) {
  backgroundColor.push(...bgColor);
}
