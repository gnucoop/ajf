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
  AJF_BREAKDOWN_FIELDS,
  AjfBaseWidgetComponent,
  AjfBreakdownField,
  AjfChartBreakdownOption,
  AjfChartWidgetInstance,
  AjfReportChartLook,
  breakdownChartWidget,
  isChartDataEmpty,
  reportChartLook,
  widgetToWidgetInstance,
} from '@ajf/core/reports';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewEncapsulation,
} from '@angular/core';
import {TranslocoService} from '@jsverse/transloco';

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
  constructor(cdr: ChangeDetectorRef, el: ElementRef, private _ts: TranslocoService) {
    super(cdr, el);
  }

  /**
   * The chart on screen: the instance, or the instance broken down by another field ("Break
   * down by"). A new instance (a new report, a filter applied) shows unbroken.
   */
  get shown(): AjfChartWidgetInstance | undefined {
    this._forgetOldBreakdown();
    return this._broken ?? this.instance;
  }
  private _broken?: AjfChartWidgetInstance;
  private _brokenOf?: AjfChartWidgetInstance;

  /** The field the chart is broken down by, or null. */
  breakdownBy: string | null = null;

  /** The fields the chart can be broken down by, with their labels (see `breakdownChartWidget`). */
  get breakdownOptions(): AjfChartBreakdownOption[] {
    const instance = this.instance;
    if (this._options == null || this._optionsOf !== instance) {
      const fields = this._fields();
      this._options = (instance?.widget.breakdown?.by ?? [])
        .filter(name => fields?.[name] != null)
        .map(name => ({name, label: this._ts.translate(fields![name].label)}));
      this._optionsOf = instance;
    }
    return this._options;
  }
  private _options?: AjfChartBreakdownOption[];
  private _optionsOf?: AjfChartWidgetInstance;

  /** Breaks the chart down by a field, or shows it whole again (null). */
  breakDown(name: string | null): void {
    const instance = this.instance;
    this._forgetOldBreakdown();
    this.breakdownBy = name;
    this._broken = undefined;
    if (name != null && instance?.context != null) {
      // The groups of the chart on screen, its "Other" included.
      const widget = breakdownChartWidget(
        instance.widget,
        name,
        this._fields(),
        instance.data?.datasets?.[0]?.data as unknown[] | undefined,
        this._ts.translate('Other'),
      );
      if (widget != null) {
        const broken = widgetToWidgetInstance(
          widget,
          instance.context,
          this._ts,
          instance.variables,
        ) as AjfChartWidgetInstance;
        // The subtitle names the field: in a narrow card the button shows only its icon.
        const label = this.breakdownOptions.find(o => o.name === name)?.label ?? name;
        const by = this._ts.translate('broken down by {{field}}', {field: label});
        broken.subtitle = instance.subtitle ? `${instance.subtitle} · ${by}` : by;
        this._broken = broken;
      }
    }
    this._cdr.markForCheck();
  }

  private _forgetOldBreakdown(): void {
    if (this._brokenOf !== this.instance) {
      this._brokenOf = this.instance;
      this._broken = undefined;
      this.breakdownBy = null;
    }
  }

  private _fields(): {[name: string]: AjfBreakdownField} | undefined {
    return this.instance?.context?.[AJF_BREAKDOWN_FIELDS];
  }

  /**
   * A chart with nothing to draw is hidden, in every report. A grid of cards hides the card
   * around it too (see column-widget.scss). Decided by the chart itself, not by a breakdown of
   * it: a breakdown with nothing to draw keeps the card and its menu (see `brokenEmpty`).
   */
  get empty(): boolean {
    // No data yet means not evaluated, rather than empty.
    this._forgetOldBreakdown();
    const instance = this.instance;
    return instance?.data != null && isChartDataEmpty(instance.data);
  }

  /** The chart is broken down by a field, and nothing answers both: a note in its place. */
  get brokenEmpty(): boolean {
    const broken = this.shown !== this.instance ? this.shown : undefined;
    return broken?.data != null && isChartDataEmpty(broken.data);
  }

  /**
   * The chart as every report draws it, the automatic report's look (see `reportChartLook`):
   * computed once per options and data, so the chart is not redrawn on every check.
   */
  get look(): AjfReportChartLook {
    const instance = this.shown;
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
