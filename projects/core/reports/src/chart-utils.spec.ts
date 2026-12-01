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

import {isChartDataEmpty} from './chart-utils';

describe('isChartDataEmpty', () => {
  it('is true with no datasets, or only zeros, nulls and NaNs', () => {
    expect(isChartDataEmpty(null)).toBe(true);
    expect(isChartDataEmpty({datasets: []})).toBe(true);
    expect(isChartDataEmpty({datasets: [{data: []}, {data: [0, null as any, NaN]}]})).toBe(true);
  });

  it('is false as soon as one dataset has a value', () => {
    expect(isChartDataEmpty({datasets: [{data: [0]}, {data: [0, 3]}]})).toBe(false);
    expect(isChartDataEmpty({datasets: [{data: [{x: 0, y: 0}]}]})).toBe(false);
  });
});
