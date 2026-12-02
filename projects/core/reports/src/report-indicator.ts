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
 * The html of an indicator card: its title, its value and, when given, its change from the
 * previous value, as evaluated expressions. `structureIndicators` gives it its final form.
 */
export function indicatorHtml(title: string, value: string, change?: string): string {
  let html = '<div class="ajf-indicator">';
  html += `<div class="ajf-indicator-title">${title}</div>`;
  html += `<div class="ajf-indicator-value">[[${value}]]</div>`;
  if (change != null && change.trim() !== '') {
    html += `<div class="ajf-indicator-trend" data-change="[[${change}]]"></div>`;
  }
  return html + '</div>';
}

/** The words an indicator card shows, in the page's language. */
export interface AjfIndicatorLabels {
  /** After the change: "compared with the previous value". */
  compared: string;
  /** In place of the change when there is none: "n/a". */
  notAvailable: string;
  /** After it: "no previous value". */
  noPrevious: string;
}

const ARROWS: {[direction: string]: string} = {
  up: 'M3 11 8 6l2.5 2.5L13 5m0 0H9.5M13 5v3.5',
  down: 'M3 5l5 5 2.5-2.5L13 11m0 0H9.5M13 11V7.5',
  flat: 'M3 8h10m0 0-3-3m3 3-3 3',
  none: 'M4 8h8',
};

/**
 * Finishes the indicator cards in a report's text (see `indicatorHtml`): the value written
 * in the page's language ("53.337"), and the change as a pill — its direction, sign and
 * percentage — followed by what it is compared with. A value that is not a number is shown
 * as it is; a change that is not a number ("-") reads "n/a", no previous value.
 */
export function structureIndicators(
  html: string,
  locale: string | undefined,
  labels: AjfIndicatorLabels,
): string {
  if (typeof html !== 'string' || html.indexOf('ajf-indicator') < 0) {
    return html;
  }
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  let changed = false;
  doc.body.querySelectorAll('.ajf-indicator:not(.ajf-indicator-ready)').forEach(card => {
    card.classList.add('ajf-indicator-ready');
    changed = true;
    const value = card.querySelector('.ajf-indicator-value');
    if (value != null) {
      const number = toNumber(value.textContent);
      if (number != null) {
        value.textContent = format(number, locale, 0, 2);
      }
    }
    const trend = card.querySelector('.ajf-indicator-trend');
    if (trend == null) {
      return;
    }
    const change = toNumber(trend.getAttribute('data-change'));
    let direction: string;
    let text: string;
    if (change == null) {
      direction = 'none';
      text = labels.notAvailable;
    } else {
      const rounded = Math.round(change * 10) / 10;
      direction = rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat';
      const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
      text = `${sign}${format(Math.abs(rounded), locale, 1, 1)}%`;
    }
    trend.classList.add(`ajf-indicator-trend-${direction}`);
    trend.innerHTML =
      `<span class="ajf-indicator-pill"><svg viewBox="0 0 16 16" aria-hidden="true">` +
      `<path d="${ARROWS[direction]}"/></svg>${escape(text)}</span>` +
      `<span class="ajf-indicator-compared">${escape(
        change == null ? labels.noPrevious : labels.compared,
      )}</span>`;
  });
  return changed ? doc.body.innerHTML : html;
}

/** A number written by a formula: 12, "12.5", " -3 "; anything else is not one. */
function toNumber(text: string | null): number | null {
  const trimmed = (text ?? '').trim();
  if (!/^[-+]?(\d+(\.\d*)?|\.\d+)(e[-+]?\d+)?$/i.test(trimmed)) {
    return null;
  }
  const n = Number(trimmed);
  return isFinite(n) ? n : null;
}

function format(n: number, locale: string | undefined, min: number, max: number): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: min,
    maximumFractionDigits: max,
  }).format(n);
}

function escape(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
