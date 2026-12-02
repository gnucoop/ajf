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

import {indicatorHtml, structureIndicators} from './report-indicator';

describe('indicator cards', () => {
  const labels = {compared: 'vs previous', notAvailable: 'n/a', noPrevious: 'no previous value'};
  /** The card as a report evaluates it: the expressions replaced with these values. */
  const evaluated = (value: string, change?: string) =>
    indicatorHtml('<p>Members</p>', 'v', change == null ? undefined : 'c')
      .replace('[[v]]', value)
      .replace('[[c]]', change ?? '');
  const card = (value: string, change?: string, locale = 'it') => {
    const div = document.createElement('div');
    div.innerHTML = structureIndicators(evaluated(value, change), locale, labels);
    return div;
  };

  it('writes the expressions of the value and the change into the card', () => {
    const html = indicatorHtml('Members', 'n_members', 'pc_members');
    expect(html).toContain('<div class="ajf-indicator-value">[[n_members]]</div>');
    expect(html).toContain('data-change="[[pc_members]]"');
    expect(indicatorHtml('Members', 'n')).not.toContain('ajf-indicator-trend');
  });

  it('writes the value in the language of the page', () => {
    expect(card('53337').querySelector('.ajf-indicator-value')!.textContent).toBe('53.337');
    expect(card('2.054').querySelector('.ajf-indicator-value')!.textContent).toBe('2,05');
    expect(card('12 %').querySelector('.ajf-indicator-value')!.textContent).toBe('12 %');
  });

  it('shows the change as a pill with its direction', () => {
    const up = card('1', '12.44').querySelector('.ajf-indicator-trend')!;
    expect(up.classList).toContain('ajf-indicator-trend-up');
    expect(up.querySelector('.ajf-indicator-pill')!.textContent).toBe('+12,4%');
    expect(up.querySelector('.ajf-indicator-compared')!.textContent).toBe('vs previous');

    const down = card('1', '-3.1').querySelector('.ajf-indicator-trend')!;
    expect(down.classList).toContain('ajf-indicator-trend-down');
    expect(down.textContent).toContain('−3,1%');

    const flat = card('1', '0.02').querySelector('.ajf-indicator-trend')!;
    expect(flat.classList).toContain('ajf-indicator-trend-flat');
    expect(flat.textContent).toContain('0,0%');
  });

  it('reads a change that is not a number as no previous value', () => {
    for (const change of ['-', '', 'NaN', 'undefined']) {
      const trend = card('1', change).querySelector('.ajf-indicator-trend')!;
      expect(trend.classList).toContain('ajf-indicator-trend-none');
      expect(trend.textContent).toBe('n/ano previous value');
    }
  });

  it('finishes a card only once', () => {
    const once = structureIndicators(evaluated('5', '1'), 'it', labels);
    expect(structureIndicators(once, 'it', labels)).toBe(once);
  });
});
