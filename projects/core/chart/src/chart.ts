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

import {deepCopy} from '@ajf/core/utils';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  OnChanges,
  Renderer2,
  SimpleChanges,
  ViewEncapsulation,
} from '@angular/core';

import {Chart, ChartData, ChartOptions, ChartType} from 'chart.js';

import {AJF_CHART_BAR_RADIUS, ajfChartColor} from './palette';

// We only need to set canvasDataUrl of the AjfChartWidgetInstance here,
// avoid importing the actual interface because of the circular dependency:
interface ChartWidgetInstance {
  canvasDataUrl?(): string;
}

/**
 * Rounded bars, which Chart.js 2 cannot draw: set `options.elements.rectangle.borderRadius`
 * (pixels, the option Chart.js 3 later introduced) and the end of each bar away from the axis
 * is rounded. Scoped to the bars of this chart: the shared Rectangle element is left alone.
 */
const roundedBarsPlugin = {
  afterUpdate(chart: any): void {
    const radius = Number(chart.options?.elements?.rectangle?.borderRadius) || 0;
    if (radius <= 0) {
      return;
    }
    for (let i = 0; i < (chart.data?.datasets?.length ?? 0); i++) {
      const meta = chart.getDatasetMeta(i);
      if (meta?.type !== 'bar' && meta?.type !== 'horizontalBar') {
        continue;
      }
      for (const bar of meta.data ?? []) {
        bar.draw = function (this: any) {
          drawRoundedBar(this._chart.ctx, this._view, radius);
        };
      }
    }
  },
};

function drawRoundedBar(ctx: CanvasRenderingContext2D, vm: any, radius: number): void {
  // A vertical bar has a width, a horizontal one a height (as in Chart.js' own Rectangle).
  const vertical = vm.width !== undefined;
  let left: number, right: number, top: number, bottom: number;
  if (vertical) {
    left = vm.x - vm.width / 2;
    right = vm.x + vm.width / 2;
    top = Math.min(vm.y, vm.base);
    bottom = Math.max(vm.y, vm.base);
  } else {
    left = Math.min(vm.x, vm.base);
    right = Math.max(vm.x, vm.base);
    top = vm.y - vm.height / 2;
    bottom = vm.y + vm.height / 2;
  }
  const w = right - left;
  const h = bottom - top;
  if (!(w > 0) || !(h > 0)) {
    return;
  }
  const r = Math.min(radius, w / 2, h / 2);
  // Round the free end only: the top of a positive column, the right of a positive row...
  const endIsTop = vertical && vm.y <= vm.base;
  const endIsBottom = vertical && vm.y > vm.base;
  const endIsRight = !vertical && vm.x >= vm.base;
  const endIsLeft = !vertical && vm.x < vm.base;
  const tl = endIsTop || endIsLeft ? r : 0;
  const tr = endIsTop || endIsRight ? r : 0;
  const br = endIsBottom || endIsRight ? r : 0;
  const bl = endIsBottom || endIsLeft ? r : 0;

  ctx.beginPath();
  ctx.moveTo(left + tl, top);
  ctx.lineTo(right - tr, top);
  ctx.arcTo(right, top, right, top + tr, tr);
  ctx.lineTo(right, bottom - br);
  ctx.arcTo(right, bottom, right - br, bottom, br);
  ctx.lineTo(left + bl, bottom);
  ctx.arcTo(left, bottom, left, bottom - bl, bl);
  ctx.lineTo(left, top + tl);
  ctx.arcTo(left, top, left + tl, top, tl);
  ctx.closePath();
  ctx.fillStyle = vm.backgroundColor;
  ctx.fill();
  if (vm.borderWidth > 0 && vm.borderColor) {
    ctx.lineWidth = vm.borderWidth;
    ctx.strokeStyle = vm.borderColor;
    ctx.stroke();
  }
}

@Component({
  selector: 'ajf-chart',
  templateUrl: 'chart.html',
  styleUrls: ['chart.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  standalone: false,
})
export class AjfChartComponent implements AfterViewInit, OnChanges {
  @Input() data?: ChartData;
  @Input() options?: ChartOptions;
  @Input() chartType?: ChartType;
  @Input() instance?: ChartWidgetInstance;

  /**
   * When specified, this number of different single data entries will be displayed as separate
   * options/bars/slices in the chart. The rest will be displayed as an aggregate "other" option/bar/slice.
   */
  @Input()
  set mainDataNumberThreshold(mainDataNumberThreshold: number | undefined) {
    this._mainDataNumberThreshold =
      mainDataNumberThreshold || mainDataNumberThreshold === 0 ? mainDataNumberThreshold : 10;
  }
  private _mainDataNumberThreshold: number = 10;

  /**
   * If true remove zero values from the chart dataset
   */
  @Input()
  set removeZeroValues(removeZeroValues: boolean | undefined) {
    this._removeZeroValues = Boolean(removeZeroValues);
  }
  private _removeZeroValues: boolean = false;

  private _chart: Chart | null = null;
  private _chartCanvasElement: HTMLCanvasElement | null = null;

  constructor(private _el: ElementRef, private _renderer: Renderer2) {}

  ngAfterViewInit(): void {
    this._rebuildChart();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ('chartType' in changes) {
      this._rebuildChart();
    } else if ('options' in changes || 'data' in changes) {
      this._updateChart();
    }
    if ('instance' in changes && this.instance != null) {
      this.instance.canvasDataUrl = () => {
        if (this._chartCanvasElement == null) {
          return '';
        }
        return this._chartCanvasElement.toDataURL();
      };
    }
  }

  private _fixData(data: ChartData): ChartData {
    const newData: ChartData = deepCopy(data);
    let maxPointsNum = 0;
    (newData.datasets || []).forEach(dataset => {
      if (dataset.label == null) {
        dataset.label = '';
      }
      maxPointsNum = Math.max(maxPointsNum, (dataset.data || []).length);
    });
    const labels = newData.labels || [];
    if (maxPointsNum > 0 && labels.length < maxPointsNum) {
      for (let i = labels.length; i < maxPointsNum; i++) {
        labels.push('');
      }
      newData.labels = labels;
    }
    if (
      newData.datasets &&
      this.chartType &&
      ['bar', 'horizontalBar', 'doughnut', 'pie'].includes(this.chartType)
    ) {
      return this._rebuildDatasets(newData);
    }
    return newData;
  }

  /**
   * Rebuilds datasets by aggregating options and omitting the unselected ones.
   * @param data The original chartData with datasets
   * @returns The chartData with rebuilt datasets
   */
  private _rebuildDatasets(data: ChartData): ChartData {
    const datasets = data.datasets;
    if (!datasets || !datasets.length) return data;
    if (datasets.length === 1 && datasets[0].data && datasets[0].data.length > 1) {
      // pie, doughnut
      let rebuiltDatasets = datasets[0].data.map((value, idx) => {
        const label = data.labels && data.labels[idx] ? (data.labels[idx] as string) : '';
        return {value: value as number, label};
      });

      if (this._mainDataNumberThreshold && this._mainDataNumberThreshold > 0) {
        const sortedDatasets = [...rebuiltDatasets].sort((a, b) => {
          if (a.value != null && b.value != null) {
            return +b.value - +a.value;
          }
          return 0;
        });
        const datasetsOverThreshold = sortedDatasets.splice(0, this._mainDataNumberThreshold);
        const otherDataset = {...sortedDatasets[0]};
        if (sortedDatasets.length && otherDataset.value) {
          const otherDatasetsTotal = sortedDatasets
            .map(sd => sd.value)
            .reduce((total, num) => {
              if (total != null && num != null) {
                return +total + +num;
              }
              return 0;
            });
          otherDataset.value = otherDatasetsTotal;
          otherDataset.label = 'Other';
          rebuiltDatasets = [...datasetsOverThreshold, otherDataset];
        } else {
          rebuiltDatasets = [...datasetsOverThreshold];
        }
      }
      if (this._removeZeroValues) {
        rebuiltDatasets = rebuiltDatasets.filter(ds => ds.value);
      }
      const newDataset = [{...datasets[0], data: rebuiltDatasets.map(d => d.value)}];
      return {...data, labels: rebuiltDatasets.map(d => d.label), datasets: newDataset};
    } else {
      // bar, horizontalBar
      let rebuiltDatasets = [...datasets];
      if (this._mainDataNumberThreshold && this._mainDataNumberThreshold > 0) {
        const sortedDatasets = [...rebuiltDatasets].sort((a, b) => {
          if (a.data && b.data && a.data[0] != null && b.data[0] != null) {
            return +b.data[0] - +a.data[0];
          }
          return 0;
        });
        const datasetsOverThreshold = sortedDatasets.splice(0, this._mainDataNumberThreshold);
        const otherDataset = {...sortedDatasets[0]};
        if (sortedDatasets.length && otherDataset.data) {
          const otherDatasetsTotal = sortedDatasets
            .map(sd => sd.data && sd.data[0])
            .reduce((total, num) => {
              if (total != null && num != null) {
                return +total + +num;
              }
              return 0;
            });
          otherDataset.data[0] = otherDatasetsTotal;
          otherDataset.label = 'Other';
          rebuiltDatasets = [...datasetsOverThreshold, otherDataset];
        } else {
          rebuiltDatasets = [...datasetsOverThreshold];
        }
      }
      if (this._removeZeroValues) {
        rebuiltDatasets = rebuiltDatasets.filter(ds => ds.data);
      }
      return {...data, datasets: rebuiltDatasets};
    }
  }

  private _updateChart(): void {
    if (this._chart == null) {
      this._rebuildChart();
    } else {
      (<any>this._chart).options = this._withDefaults({
        ...deepCopy((<any>this._chart).options),
        ...deepCopy(this.options || {}),
      });
      this._chart.data = this._resolveColors(
        this._withDefaultColors({
          ...deepCopy(this._chart.data),
          ...deepCopy(this.data),
        }),
      );
      this._chart.update();
    }
  }

  private _rebuildChart(): void {
    if (this._chart != null) {
      this._chart.destroy();
      this._chart = null;
    }
    if (this._chartCanvasElement != null) {
      this._chartCanvasElement.remove();
      this._chartCanvasElement = null;
    }
    if (this.data != null) {
      this._chartCanvasElement = this._renderer.createElement('canvas');
      const widgetExportElement: HTMLElement = this._el.nativeElement.parentElement.parentElement;
      const height = widgetExportElement.clientHeight;
      const width = widgetExportElement.clientWidth;
      if (widgetExportElement != null) {
        if (height > 0) {
          this._renderer.setStyle(this._el.nativeElement, 'height', `${height}px`);
          this._renderer.setStyle(this._chartCanvasElement, 'height', `${height}px`);
        }
        if (width > 0) {
          this._renderer.setStyle(this._chartCanvasElement, 'width', width);
        }
      } else {
        this._renderer.setStyle(this._chartCanvasElement, 'width', 'inherit');
        this._renderer.setStyle(this._chartCanvasElement, 'height', 'inherit');
      }
      this._renderer.appendChild(this._el.nativeElement, this._chartCanvasElement);
      if (this.chartType != null) {
        const ctx = this._chartCanvasElement!.getContext('2d') as CanvasRenderingContext2D;
        this._chart = new Chart(ctx, {
          type: this.chartType,
          data: this._resolveColors(this._withDefaultColors(this._fixData(this.data))),
          options: this._withDefaults(this.options),
          plugins: [roundedBarsPlugin],
        });
      }
    }
  }

  /**
   * Chart.js paints on a canvas, which cannot read CSS: a dataset colour written as a CSS
   * expression (`var(--ajf-chart-1, #205475)`, `color-mix(...)`) is resolved here, against the
   * custom properties in scope at this element, so a chart follows the host's theme.
   * Plain colours are passed through untouched.
   */
  private _resolveColors(data: ChartData): ChartData {
    const datasets = data.datasets;
    if (datasets == null || datasets.length === 0) {
      return data;
    }
    const host: HTMLElement = this._el.nativeElement;
    const cache = new Map<string, string>();
    let probe: HTMLElement | null = null;
    const resolve = (value: unknown): unknown => {
      if (typeof value !== 'string' || !/\b(var|color-mix)\(/.test(value)) {
        return value;
      }
      let resolved = cache.get(value);
      if (resolved == null) {
        if (probe == null) {
          probe = this._renderer.createElement('span');
          this._renderer.setStyle(probe, 'display', 'none');
          this._renderer.appendChild(host, probe);
        }
        probe!.style.color = '';
        probe!.style.color = value;
        resolved = getComputedStyle(probe!).color || value;
        cache.set(value, resolved);
      }
      return resolved;
    };
    const colorKeys = [
      'backgroundColor',
      'borderColor',
      'hoverBackgroundColor',
      'hoverBorderColor',
      'pointBackgroundColor',
      'pointBorderColor',
    ];
    const resolvedDatasets = datasets.map(ds => {
      const res: any = {...ds};
      for (const key of colorKeys) {
        const value = res[key];
        if (value != null) {
          res[key] = Array.isArray(value) ? value.map(resolve) : resolve(value);
        }
      }
      return res;
    });
    if (probe != null) {
      this._renderer.removeChild(host, probe);
    }
    return {...data, datasets: resolvedDatasets};
  }

  /**
   * The look every chart gets unless it says otherwise: rounded bar ends and bars measured
   * from zero. Anything the chart's own options set is kept.
   */
  private _withDefaults(options: ChartOptions | undefined): ChartOptions {
    // Copied branch by branch, not with deepCopy: options hold callbacks (tooltip formatters,
    // tick callbacks) that a JSON copy would drop.
    const res: any = {...(options || {})};
    const type = this.chartType;
    if (type !== 'bar' && type !== 'horizontalBar') {
      return res;
    }
    const rectangle = {...res.elements?.rectangle};
    if (rectangle.borderRadius == null) {
      rectangle.borderRadius = AJF_CHART_BAR_RADIUS;
    }
    res.elements = {...res.elements, rectangle};
    // The value axis: y for columns, x for horizontal bars.
    const axis = type === 'bar' ? 'yAxes' : 'xAxes';
    const scales: any[] = res.scales?.[axis] ?? [{}];
    res.scales = {
      ...res.scales,
      [axis]: scales.map(scale => {
        const ticks = {...scale?.ticks};
        if (ticks.beginAtZero == null && ticks.min == null) {
          ticks.beginAtZero = true;
        }
        return {...scale, ticks};
      }),
    };
    return res;
  }

  /**
   * Gives the palette colours (see palette.ts) to the datasets that set none, so a chart
   * follows the host's theme rather than Chart.js' grey. A colour the dataset sets is kept.
   */
  private _withDefaultColors(data: ChartData): ChartData {
    const datasets = data.datasets;
    if (datasets == null || datasets.length === 0) {
      return data;
    }
    const resDatasets = datasets.map((ds, i) => {
      const res: any = {...ds};
      const type = res.type || this.chartType;
      if (type === 'pie' || type === 'doughnut' || type === 'polarArea') {
        // One colour per slice.
        if (res.backgroundColor == null) {
          res.backgroundColor = (res.data || []).map((_: unknown, j: number) => ajfChartColor(j));
        }
      } else if (type === 'line' || type === 'radar') {
        const color = ajfChartColor(i);
        if (res.borderColor == null) {
          res.borderColor = color;
        }
        if (res.pointBackgroundColor == null) {
          res.pointBackgroundColor = color;
        }
        if (res.backgroundColor == null) {
          res.backgroundColor = `color-mix(in srgb, ${color} 15%, transparent)`;
        }
      } else if (res.backgroundColor == null) {
        // bar, horizontalBar, scatter, bubble: one colour per dataset.
        res.backgroundColor = ajfChartColor(i);
      }
      return res;
    });
    return {...data, datasets: resDatasets};
  }
}
