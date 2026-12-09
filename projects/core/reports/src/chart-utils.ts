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

import {AjfChartType} from './interface/charts/chart-type';
import {ChartData, ChartOptions, ChartType} from 'chart.js';

export function chartToChartJsType(chartType?: AjfChartType): ChartType {
  switch (chartType) {
    case AjfChartType.Line:
      return 'line';
    case AjfChartType.Bar:
      return 'bar';
    case AjfChartType.HorizontalBar:
      return 'horizontalBar';
    case AjfChartType.Radar:
      return 'radar';
    case AjfChartType.Scatter:
      return 'scatter';
    case AjfChartType.Doughnut:
      return 'doughnut';
    case AjfChartType.Pie:
      return 'pie';
    case AjfChartType.PolarArea:
      return 'polarArea';
    case AjfChartType.Bubble:
      return 'bubble';
    default:
      return 'line';
  }
}

/**
 * True when a chart has nothing to draw: no dataset, or no dataset with a value other than
 * 0, null or NaN. A point object (scatter, bubble) always counts as a value.
 * Datasets and data that are not arrays count as empty: a formula that fails to evaluate
 * leaves `false` in a dataset's data, and the check runs on every change detection.
 */
export function isChartDataEmpty(data: ChartData | null | undefined): boolean {
  const datasets: unknown = data?.datasets;
  if (!Array.isArray(datasets)) {
    return true;
  }
  return !datasets.some(
    ds =>
      Array.isArray(ds?.data) &&
      (ds.data as unknown[]).some(
        v => v != null && (typeof v === 'object' || (Number(v) !== 0 && !isNaN(Number(v)))),
      ),
  );
}

/** What a report draws for a chart: its options, and the title shown in the widget header. */
export interface AjfReportChartLook {
  options: ChartOptions;
  title?: string;
}

/**
 * Gives every chart in a report the automatic report's look, whatever built it:
 * - the title moves from the canvas to the widget header, above the chart and its download menu;
 * - a pie, a doughnut or a polar area gets the html legend beside it, with counts and shares,
 *   and a doughnut the automatic report's ring;
 * - a chart with a single series draws no legend: its one entry would repeat the title;
 * - bars draw no grid lines across their categories.
 * What the options already ask for (an html legend, a cutout, a hidden legend) is kept.
 */
export function reportChartLook(
  chartType: ChartType | string | undefined,
  options: ChartOptions | undefined,
  datasets: number,
): AjfReportChartLook {
  // Copied branch by branch: options may hold callbacks.
  const res: any = {...(options || {})};
  let title: string | undefined;
  const canvasTitle = res.title;
  if (canvasTitle != null && canvasTitle.display !== false) {
    const text = Array.isArray(canvasTitle.text) ? canvasTitle.text.join(' ') : canvasTitle.text;
    if (text != null && `${text}`.trim() !== '') {
      title = `${text}`;
    }
    res.title = {...canvasTitle, display: false};
  }
  const circular = chartType === 'pie' || chartType === 'doughnut' || chartType === 'polarArea';
  if (circular) {
    if (res.plugins?.ajfLegend == null) {
      res.plugins = {...res.plugins, ajfLegend: {}};
    }
    if (chartType === 'doughnut' && res.cutoutPercentage == null) {
      res.cutoutPercentage = AJF_DOUGHNUT_CUTOUT;
    }
  } else if (datasets <= 1) {
    res.legend = {...res.legend, display: false};
  }
  // Bars draw no grid lines across the categories: x for columns, y for horizontal bars.
  const categoryAxis =
    chartType === 'bar' ? 'xAxes' : chartType === 'horizontalBar' ? 'yAxes' : null;
  if (categoryAxis != null) {
    const axes: any[] = res.scales?.[categoryAxis] ?? [{}];
    res.scales = {
      ...res.scales,
      [categoryAxis]: axes.map(axis =>
        axis?.gridLines?.display != null
          ? axis
          : {...axis, gridLines: {...axis?.gridLines, display: false}},
      ),
    };
  }
  return {options: res, title};
}

/** The doughnut's hole, as a percentage of its radius: the automatic report's ring. */
export const AJF_DOUGHNUT_CUTOUT = 62;
