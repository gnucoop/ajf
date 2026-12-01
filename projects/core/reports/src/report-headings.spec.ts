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

import {splitFigureTitle, structureReportHeadings} from './report-headings';

describe('splitFigureTitle', () => {
  it('splits the figure label off the title', () => {
    expect(splitFigureTitle('Figura 1. Percentuale di imprese')).toEqual({
      label: 'Figura 1',
      title: 'Percentuale di imprese',
    });
    expect(splitFigureTitle('Table 2.3: Totals')).toEqual({label: 'Table 2.3', title: 'Totals'});
    expect(splitFigureTitle('Fig. 4 – Visits')).toEqual({label: 'Fig. 4', title: 'Visits'});
  });

  it('leaves a title with no figure label whole', () => {
    expect(splitFigureTitle('Visits by month')).toEqual({title: 'Visits by month'});
    expect(splitFigureTitle('Anno 2023: totale')).toEqual({title: 'Anno 2023: totale'});
    expect(splitFigureTitle('')).toEqual({title: ''});
  });
});

describe('structureReportHeadings', () => {
  const section = (n: string) => `Sezione ${n}`;
  const structure = (html: string) => structureReportHeadings(html, section);

  it('puts the number of an h1 and an h3 in a span', () => {
    expect(structure('<h1>2. Dimensioni delle imprese</h1>')).toBe(
      '<h1><span class="ajf-heading-number">2.</span> Dimensioni delle imprese</h1>',
    );
    expect(structure('<h3>1.1 Titolo</h3>')).toBe(
      '<h3><span class="ajf-heading-number">1.1</span> Titolo</h3>',
    );
  });

  it('turns the number of an h2 into a section label', () => {
    expect(structure('<h2>1. Il confronto</h2>')).toBe(
      '<h2><span class="ajf-heading-eyebrow">Sezione 1</span>Il confronto</h2>',
    );
  });

  it('puts the figure label of an h4 above its title', () => {
    expect(structure('<h4>Figura 1. Percentuale</h4>')).toBe(
      '<h4><span class="ajf-heading-eyebrow">Figura 1</span>Percentuale</h4>',
    );
  });

  it('leaves alone what it cannot structure', () => {
    const untouched = [
      '<p>1. Not a heading</p>',
      '<h1>Dimensioni</h1>',
      '<h1><b>2.</b> Bold number</h1>',
      '<h2>2023 in numbers</h2>',
      '<h2>2023. A year</h2>',
      '<h3>10 things</h3>',
      'plain text',
    ];
    for (const html of untouched) {
      expect(structure(html)).toBe(html);
    }
  });

  it('structures a heading only once', () => {
    const once = structure('<h1>2. Dimensioni</h1>');
    expect(structure(once)).toBe(once);
  });
});
