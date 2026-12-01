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
 * "Figura 1. Percentuale di …": the word naming a figure or a table, in the report's languages,
 * its number, and the punctuation after it.
 */
const FIGURE_LABEL =
  /^\s*((?:fig(?:ura|ure)?|tab(?:ella|le|la|leau)?|grafico|gráfico|graphique|chart|diagramma|figur[ae]?)\.?\s+\d+(?:\.\d+)*)\s*[.:–—-]?\s+(?=\S)/i;

/**
 * "2. ", "1.1 ": the number a heading starts with, ending with a dot or made of several parts,
 * so a year ("2023 in numbers") is not taken for one.
 */
const HEADING_NUMBER = /^(\s*)(\d{1,3}(?:\.\d{1,3})+|\d{1,3}(?=\.))(\.?)(\s+)(?=\S)/;

/** A title split into the label of its figure ("Figura 1") and the rest. */
export interface AjfFigureTitle {
  label?: string;
  title: string;
}

/**
 * Splits "Figura 1. Percentuale di …" into its label, "Figura 1", and its title. A title with
 * no such label comes back whole.
 */
export function splitFigureTitle(title: string): AjfFigureTitle {
  const match = FIGURE_LABEL.exec(title);
  if (match == null) {
    return {title};
  }
  return {label: match[1].trim(), title: title.slice(match[0].length)};
}

/**
 * Gives the headings of a report's text the structure its styles need (report.scss in
 * @ajf/material/reports), from the numbers they are written with:
 * - h1 "2. Title": the number in its own span, `.ajf-heading-number`;
 * - h2 "1. Title": the number becomes a label above the title, `.ajf-heading-eyebrow`,
 *   "Section 1" through `sectionLabel`;
 * - h3 "1.1 Title": the number in its own span, `.ajf-heading-number`;
 * - h4 "Figura 1. Title": the figure label above the title, `.ajf-heading-eyebrow`.
 * A heading already structured, or not starting with plain text, is left as it is.
 */
export function structureReportHeadings(html: string, sectionLabel: (n: string) => string): string {
  if (typeof html !== 'string' || !/<h[1-4][\s>]/i.test(html)) {
    return html;
  }
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  let changed = false;
  doc.body.querySelectorAll('h1, h2, h3, h4').forEach(heading => {
    if (heading.querySelector('.ajf-heading-number, .ajf-heading-eyebrow') != null) {
      return;
    }
    const first = heading.firstChild;
    if (first == null || first.nodeType !== Node.TEXT_NODE) {
      return;
    }
    const text = first.textContent ?? '';
    const level = heading.tagName.toLowerCase();
    if (level === 'h4') {
      const figure = splitFigureTitle(text);
      if (figure.label != null) {
        first.textContent = figure.title;
        heading.insertBefore(span(doc, 'ajf-heading-eyebrow', figure.label), first);
        changed = true;
      }
      return;
    }
    const match = HEADING_NUMBER.exec(text);
    if (match == null) {
      return;
    }
    const [whole, , number, dot] = match;
    first.textContent = text.slice(whole.length);
    if (level === 'h2') {
      heading.insertBefore(span(doc, 'ajf-heading-eyebrow', sectionLabel(number)), first);
    } else {
      const numberSpan = span(doc, 'ajf-heading-number', `${number}${dot}`);
      heading.insertBefore(numberSpan, first);
      heading.insertBefore(doc.createTextNode(' '), first);
    }
    changed = true;
  });
  return changed ? doc.body.innerHTML : html;
}

function span(doc: Document, className: string, text: string): HTMLSpanElement {
  const el = doc.createElement('span');
  el.className = className;
  el.textContent = text;
  return el;
}
