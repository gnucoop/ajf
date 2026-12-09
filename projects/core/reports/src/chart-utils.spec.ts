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

import {AJF_DOUGHNUT_CUTOUT, isChartDataEmpty, reportChartLook} from './chart-utils';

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

  it('is true, without throwing, when datasets or data are not arrays', () => {
    // A formula that fails to evaluate leaves `false` in a dataset's data.
    expect(isChartDataEmpty({datasets: [{data: false as any}]})).toBe(true);
    expect(isChartDataEmpty({datasets: [{data: 5 as any}, {data: [0]}]})).toBe(true);
    expect(isChartDataEmpty({datasets: [{data: false as any}, {data: [2]}]})).toBe(false);
    expect(isChartDataEmpty({datasets: false as any})).toBe(true);
  });
});

describe('reportChartLook', () => {
  it('moves the canvas title to the header', () => {
    const look = reportChartLook('bar', {title: {display: true, text: 'Visits'}}, 1);
    expect(look.title).toBe('Visits');
    expect(look.options.title!.display).toBe(false);
  });

  it('keeps a hidden or empty canvas title out of the header', () => {
    expect(reportChartLook('bar', {title: {display: false, text: 'x'}}, 1).title).toBeUndefined();
    expect(reportChartLook('bar', {title: {display: true, text: ' '}}, 1).title).toBeUndefined();
  });

  it('draws no legend for a single series, and keeps it for several', () => {
    const legend = {display: true, position: 'bottom' as const};
    expect(reportChartLook('bar', {legend}, 1).options.legend!.display).toBe(false);
    expect(reportChartLook('line', {legend}, 2).options.legend!.display).toBe(true);
  });

  it('gives circular charts the html legend and a doughnut the ring', () => {
    const pie = reportChartLook('pie', {}, 1).options as any;
    expect(pie.plugins.ajfLegend).toEqual({});
    expect(pie.cutoutPercentage).toBeUndefined();
    const doughnut = reportChartLook('doughnut', {}, 1).options as any;
    expect(doughnut.cutoutPercentage).toBe(AJF_DOUGHNUT_CUTOUT);
  });

  it('keeps what the options already ask for', () => {
    const options: any = {cutoutPercentage: 40, plugins: {ajfLegend: {center: 'answers'}}};
    const look = reportChartLook('doughnut', options, 1).options as any;
    expect(look.cutoutPercentage).toBe(40);
    expect(look.plugins.ajfLegend).toEqual({center: 'answers'});
  });

  it('draws no grid lines across the categories of bars', () => {
    const bar = reportChartLook('bar', {}, 1).options as any;
    expect(bar.scales.xAxes[0].gridLines.display).toBe(false);
    const hbar = reportChartLook('horizontalBar', {}, 1).options as any;
    expect(hbar.scales.yAxes[0].gridLines.display).toBe(false);
    const kept = {scales: {xAxes: [{gridLines: {display: true}}]}};
    expect((reportChartLook('bar', kept, 1).options as any).scales.xAxes[0].gridLines.display).toBe(
      true,
    );
  });
});
