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

import {
  AjfBaseWidgetComponent,
  AjfChartWidgetInstance,
  AjfReportChartLook,
  isChartDataEmpty,
  reportChartLook,
} from '@ajf/core/reports';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewEncapsulation,
} from '@angular/core';

@Component({
  selector: 'ajf-chart-widget',
  host: {'class': 'ajf-widget-content', '[class.ajf-chart-empty]': 'empty'},
  templateUrl: 'chart-widget.html',
  styleUrls: ['chart-widget.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  standalone: false,
})
export class AjfChartWidgetComponent extends AjfBaseWidgetComponent<AjfChartWidgetInstance> {
  constructor(cdr: ChangeDetectorRef, el: ElementRef) {
    super(cdr, el);
  }

  /**
   * A chart with nothing to draw is hidden, in every report. A grid of cards hides the card
   * around it too (see column-widget.scss).
   */
  get empty(): boolean {
    // No data yet means not evaluated, rather than empty.
    return this.instance?.data != null && isChartDataEmpty(this.instance.data);
  }

  /**
   * The chart as every report draws it, the automatic report's look (see `reportChartLook`):
   * computed once per options and data, so the chart is not redrawn on every check.
   */
  get look(): AjfReportChartLook {
    const instance = this.instance;
    const options = instance?.options ?? instance?.widget.options;
    const datasets = instance?.data?.datasets?.length ?? 0;
    const key = this._lookKey;
    if (
      this._look == null ||
      key == null ||
      key.options !== options ||
      key.type !== instance?.chartType ||
      key.datasets !== datasets
    ) {
      this._look = reportChartLook(instance?.chartType, options, datasets);
      this._lookKey = {options, type: instance?.chartType, datasets};
    }
    return this._look;
  }
  private _look?: AjfReportChartLook;
  private _lookKey?: {options: unknown; type: unknown; datasets: number};
}
