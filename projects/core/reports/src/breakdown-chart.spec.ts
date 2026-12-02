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

import {AjfFieldType, AjfNodeType} from '@ajf/core/forms';
import {TestBed} from '@angular/core/testing';

import {AjfTranslocoModule, TranslocoService} from '../../transloco';
import {automaticReport} from './automatic-report/automatic-report';
import {AJF_BREAKDOWN_FIELDS, breakdownChartWidget} from './breakdown-chart';
import {AjfChartWidget} from './interface/widgets/chart-widget';
import {AjfColumnWidget} from './interface/widgets/column-widget';
import {AjfWidget} from './interface/widgets/widget';
import {AjfChartWidgetInstance} from './interface/widgets-instances/chart-widget-instance';
import {AjfColumnWidgetInstance} from './interface/widgets-instances/column-widget-instance';
import {AjfReportSerializer} from './serializers/report-serializer';
import {createReportInstance} from './utils/reports-instances/create-report-instance';
import {widgetToWidgetInstance} from './utils/widgets-instances/widget-to-widget-instance';

const field = (id: number, name: string, fieldType: AjfFieldType, extra = {}) => ({
  id,
  parent: Math.floor(id / 10),
  name,
  label: name.toUpperCase(),
  nodeType: AjfNodeType.AjfField,
  fieldType,
  ...extra,
});

const choices = (n: number) =>
  Array.from({length: n}, (_, i) => ({value: `c${i}`, label: `C${i}`}));

const schema: any = {
  choicesOrigins: [
    {type: 'fixed', name: 'three', choicesType: 'string', choices: choices(3)},
    {type: 'fixed', name: 'nine', choicesType: 'string', choices: choices(9)},
  ],
  nodes: [
    {
      id: 1,
      parent: 0,
      name: 'main',
      label: 'Main',
      nodeType: AjfNodeType.AjfSlide,
      nodes: [
        field(10, 'area', AjfFieldType.SingleChoice, {choicesOriginRef: 'three'}),
        field(11, 'tags', AjfFieldType.MultipleChoice, {choicesOriginRef: 'three'}),
        field(12, 'ok', AjfFieldType.Boolean),
        field(13, 'city', AjfFieldType.SingleChoice, {choicesOriginRef: 'nine'}),
        field(14, 'age', AjfFieldType.Number),
      ],
    },
    {
      id: 2,
      parent: 1,
      name: 'children',
      label: 'Children',
      nodeType: AjfNodeType.AjfRepeatingSlide,
      nodes: [field(20, 'school', AjfFieldType.Boolean)],
    },
  ],
};

const forms = [
  {area: 'c0', tags: ['c0', 'c1'], ok: true, city: 'c8', school__0: true, school__1: false},
  {area: 'c0', tags: ['c1'], ok: 'false', city: 'c1', school__0: true},
  {area: 'c2', tags: null, ok: true, city: 'c1'},
  {area: 'c1', ok: null},
];

describe('breakdownChartWidget', () => {
  let ts: TranslocoService;

  beforeEach(() => {
    TestBed.configureTestingModule({imports: [AjfTranslocoModule.forRoot()]});
    ts = TestBed.inject(TranslocoService);
  });

  const report = () => automaticReport({schema});
  const grid = (idx: number) => (report().content!.content as AjfWidget[])[idx] as AjfColumnWidget;
  const instances = () => {
    const instance = createReportInstance(AjfReportSerializer.fromJson(report()), {forms}, ts);
    return (idx: number) =>
      (instance.content!.content[idx] as AjfColumnWidgetInstance)
        .content as AjfChartWidgetInstance[];
  };
  const broken = (chart: AjfChartWidgetInstance, by: string) => {
    const widget = breakdownChartWidget(
      chart.widget,
      by,
      chart.context![AJF_BREAKDOWN_FIELDS],
    ) as AjfChartWidget;
    return widgetToWidgetInstance(widget, chart.context!, ts) as AjfChartWidgetInstance;
  };

  it('offers the categorical fields of the main form with at most 8 values', () => {
    const charts = grid(2).content as AjfChartWidget[];
    // area, tags, ok, city, age (a histogram: no breakdown)
    expect(charts.map(c => c.breakdown?.by)).toEqual([
      ['tags', 'ok'],
      ['area', 'ok'],
      ['area', 'tags'],
      ['area', 'tags', 'ok'],
      undefined,
    ]);
    expect(charts[0].breakdown!.countFunc).toBe('COUNT_FORMS');
    // A repeating slide sees the fields of its form too.
    const school = grid(4).content[0] as AjfChartWidget;
    expect(school.breakdown).toEqual({
      field: 'school',
      countFunc: 'COUNT_REPS',
      by: ['area', 'tags', 'ok'],
    });
    expect(report().variables!.map(v => v.name)).toContain(AJF_BREAKDOWN_FIELDS);
  });

  it('keeps the context of a chart that can be broken down, and only of those', () => {
    const charts = instances()(2);
    expect(charts[0].context?.[AJF_BREAKDOWN_FIELDS]?.area.kind).toBe('single');
    expect(charts[4].context).toBeUndefined();
  });

  it('draws a group of bars per value, a bar per value of the other field', () => {
    const area = instances()(2)[0];
    const byOk = broken(area, 'ok');
    expect(byOk.chartType).toBe('bar');
    expect(byOk.title).toBe(area.title);
    expect(byOk.data.labels).toEqual(['C0', 'C1', 'C2']);
    expect(byOk.data.datasets!.map(d => d.label)).toEqual(['True', 'False']);
    // area c0: one ok, one not; c1: neither; c2: one ok.
    expect(byOk.data.datasets!.map(d => d.data)).toEqual([
      [1, 0, 1],
      [1, 0, 0],
    ]);
    // A multiple choice counts each value chosen.
    const byTags = broken(area, 'tags');
    expect(byTags.data.datasets!.map(d => d.data)).toEqual([
      [1, 0, 0],
      [2, 0, 0],
      [0, 0, 0],
    ]);
  });

  it('lays the bars down for more than 6 groups', () => {
    const city = instances()(2)[3];
    const byArea = broken(city, 'area');
    expect(byArea.chartType).toBe('horizontalBar');
    expect(byArea.data.labels!.length).toBe(9);
    expect(byArea.data.datasets![0].data![1]).toBe(1);
  });

  it('keeps the groups of the chart it replaces, the rest in Other', () => {
    const city = instances()(2)[3];
    const widget = breakdownChartWidget(
      {...city.widget, mainDataNumberThreshold: 2},
      'area',
      city.context![AJF_BREAKDOWN_FIELDS],
      city.data.datasets![0].data as number[],
      'Altro',
    ) as AjfChartWidget;
    const byArea = widgetToWidgetInstance(widget, city.context!, ts) as AjfChartWidgetInstance;
    // c1 (2 forms) and c8 (1 form), largest first; the other seven in one group.
    expect(byArea.data.labels).toEqual(['C1', 'C8', 'Altro']);
    expect(byArea.chartType).toBe('bar');
    expect(byArea.data.datasets!.map(d => d.data)).toEqual([
      [1, 1, 0],
      [0, 0, 0],
      [1, 0, 0],
    ]);
  });

  it('counts repetitions with the fields of their form', () => {
    const school = instances()(4)[0];
    const byArea = broken(school, 'area');
    // Yes: 2 repetitions in area c0; no: 1 repetition in area c0.
    expect(byArea.data.datasets!.map(d => d.data)).toEqual([
      [2, 1],
      [0, 0],
      [0, 0],
    ]);
  });

  it('cannot break a chart down by itself or by an unknown field', () => {
    const area = instances()(2)[0];
    const fields = area.context![AJF_BREAKDOWN_FIELDS];
    expect(breakdownChartWidget(area.widget, 'area', fields)).toBeNull();
    expect(breakdownChartWidget(area.widget, 'nope', fields)).toBeNull();
  });
});
