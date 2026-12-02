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
  AjfWidgetSerializer,
  AjfWidgetType,
  createWidgetInstance,
  widgetToWidgetInstance,
} from '@ajf/core/reports';
import {AjfTranslocoModule, TranslocoService} from '@ajf/core/transloco';
import {TestBed} from '@angular/core/testing';
import {By} from '@angular/platform-browser';

import {AjfChartWidgetComponent, AjfReportsModule, AjfReportWidget} from './public_api';

describe('AjfReportWidget', () => {
  let ts: TranslocoService;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AjfReportsModule, AjfTranslocoModule],
    });

    ts = TestBed.inject(TranslocoService);
    await TestBed.compileComponents();
  });

  it('should respect widget visibility', async () => {
    const widget = AjfWidgetSerializer.fromJson({
      widgetType: AjfWidgetType.Text,
      htmlText: 'foo',
      visibility: {condition: 'false'},
    });
    const instance = createWidgetInstance(widget, {}, ts);

    const fixture = TestBed.createComponent(AjfReportWidget);
    const cmp = fixture.componentInstance;
    cmp.instance = instance;

    fixture.detectChanges();
    await fixture.whenRenderingDone();

    const el = fixture.nativeElement as HTMLElement;
    const cmps = el.getElementsByClassName('ajf-widget-content');
    expect(cmps.length).toBe(0);
  });

  async function render(json: any, context: any = {}): Promise<HTMLElement> {
    const instance = widgetToWidgetInstance(AjfWidgetSerializer.fromJson(json), context, ts);
    const fixture = TestBed.createComponent(AjfReportWidget);
    fixture.componentInstance.instance = instance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    document.body.appendChild(fixture.nativeElement);
    return fixture.nativeElement as HTMLElement;
  }

  const chart = (data: string) => ({
    widgetType: AjfWidgetType.Chart,
    type: 1,
    labels: {formula: "['a', 'b']"},
    dataset: [{label: 'x', formula: [{formula: data}], aggregation: {aggregation: 0}}],
  });

  it('should hide a chart with nothing to draw', async () => {
    const empty = await render(chart('[0, 0]'));
    const emptyChart = empty.querySelector('ajf-chart-widget')!;
    expect(emptyChart.classList).toContain('ajf-chart-empty');
    expect(getComputedStyle(emptyChart).display).toBe('none');
    expect(empty.querySelector('ajf-chart')).toBeNull();

    const full = await render(chart('[0, 2]'));
    expect(full.querySelector('ajf-chart-widget')!.classList).not.toContain('ajf-chart-empty');
    empty.remove();
    full.remove();
  });

  it('should lay out a column with maxColumns as a grid, without empty-chart cards', async () => {
    const card = (data: string) => ({widgetType: AjfWidgetType.Column, content: [chart(data)]});
    const el = await render({
      widgetType: AjfWidgetType.Column,
      maxColumns: 3,
      content: [card('[1, 2]'), card('[0, 0]'), card('[3, 0]')],
    });
    const grid = el.querySelector('.ajf-column-container')! as HTMLElement;
    expect(grid.classList).toContain('ajf-column-grid');
    expect(grid.classList).toContain('ajf-max-columns-3');
    expect(getComputedStyle(grid).display).toBe('grid');
    const cells = Array.from(grid.children).map(c => getComputedStyle(c).display);
    expect(cells).toEqual(['flex', 'none', 'flex']);
    el.remove();
  });

  it('should break a chart down by another field, and back', async () => {
    const context = {
      dataset: [
        {area: 'n', ok: true},
        {area: 'n', ok: false},
        {area: 's', ok: true},
      ],
      [AJF_BREAKDOWN_FIELDS]: {
        area: {
          label: 'Area',
          kind: 'single',
          choices: [
            {value: 'n', label: 'North'},
            {value: 's', label: 'South'},
          ],
        },
        ok: {
          label: 'Ok',
          kind: 'boolean',
          choices: [
            {value: true, label: 'True'},
            {value: false, label: 'False'},
          ],
        },
      },
    };
    const instance = widgetToWidgetInstance(
      AjfWidgetSerializer.fromJson({
        ...chart('[2, 1]'),
        type: 5,
        title: 'Area',
        breakdown: {field: 'area', countFunc: 'COUNT_FORMS', by: ['ok']},
      }),
      context,
      ts,
    );
    const fixture = TestBed.createComponent(AjfReportWidget);
    fixture.componentInstance.instance = instance;
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const widget = fixture.debugElement.query(By.directive(AjfChartWidgetComponent))
      .componentInstance as AjfChartWidgetComponent;

    (el.querySelector('.ajf-breakdown-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    const items = Array.from(el.querySelectorAll<HTMLButtonElement>('.ajf-breakdown-item'));
    // None, then the field (its label translated: the test module loads no dictionary).
    expect(items.length).toBe(2);
    expect(items[1].textContent!.trim()).toMatch(/Ok$/);
    items[1].click();
    fixture.detectChanges();

    expect(widget.shown!.chartType).toBe('bar');
    expect(widget.shown!.data.datasets!.map(d => d.data)).toEqual([
      [1, 1],
      [1, 0],
    ]);
    expect(el.querySelector('.ajf-breakdown-label')!.textContent!.trim()).toMatch(/Ok$/);

    widget.breakDown(null);
    fixture.detectChanges();
    expect(widget.shown).toBe(widget.instance);
    expect(widget.shown!.chartType).toBe('doughnut');
    expect(el.querySelector('.ajf-breakdown-label')!.textContent!.trim()).toMatch(/Break down by$/);
  });

  it('should keep the card and its menu when a breakdown has nothing to draw', async () => {
    const context = {
      dataset: [{area: 'n'}, {area: 's'}],
      [AJF_BREAKDOWN_FIELDS]: {
        area: {label: 'Area', kind: 'single', choices: [{value: 'n', label: 'North'}]},
        pet: {label: 'Pet', kind: 'single', choices: [{value: 'cat', label: 'Cat'}]},
      },
    };
    const instance = widgetToWidgetInstance(
      AjfWidgetSerializer.fromJson({
        ...chart('[1, 1]'),
        breakdown: {field: 'area', countFunc: 'COUNT_FORMS', by: ['pet']},
      }),
      context,
      ts,
    );
    const fixture = TestBed.createComponent(AjfReportWidget);
    fixture.componentInstance.instance = instance;
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const widget = fixture.debugElement.query(By.directive(AjfChartWidgetComponent))
      .componentInstance as AjfChartWidgetComponent;

    widget.breakDown('pet');
    fixture.detectChanges();
    const host = el.querySelector('ajf-chart-widget')!;
    expect(host.classList).not.toContain('ajf-chart-empty');
    expect(el.querySelector('.ajf-chart-breakdown-empty')).not.toBeNull();
    expect(el.querySelector('ajf-chart')).toBeNull();
    expect(el.querySelector('.ajf-breakdown-btn')).not.toBeNull();

    widget.breakDown(null);
    fixture.detectChanges();
    expect(el.querySelector('.ajf-chart-breakdown-empty')).toBeNull();
    expect(el.querySelector('ajf-chart')).not.toBeNull();
  });
});
