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

import {AjfTranslocoModule, TranslocoService} from '../../../transloco';
import {AjfChartType} from '../interface/charts/chart-type';
import {AjfChartWidget} from '../interface/widgets/chart-widget';
import {AjfColumnWidget} from '../interface/widgets/column-widget';
import {AjfTableWidget} from '../interface/widgets/table-widget';
import {AjfWidget} from '../interface/widgets/widget';
import {AjfWidgetType} from '../interface/widgets/widget-type';
import {AjfChartWidgetInstance} from '../interface/widgets-instances/chart-widget-instance';
import {AjfColumnWidgetInstance} from '../interface/widgets-instances/column-widget-instance';
import {AjfTableWidgetInstance} from '../interface/widgets-instances/table-widget-instance';
import {AjfReportSerializer} from '../serializers/report-serializer';
import {createReportInstance} from '../utils/reports-instances/create-report-instance';
import {automaticReport} from './automatic-report';

const field = (id: number, name: string, fieldType: AjfFieldType, extra = {}) => ({
  id,
  parent: Math.floor(id / 10),
  name,
  label: name.toUpperCase(),
  nodeType: AjfNodeType.AjfField,
  fieldType,
  ...extra,
});

const schema: any = {
  choicesOrigins: [],
  nodes: [
    {
      id: 1,
      parent: 0,
      name: 'main',
      label: 'Main',
      nodeType: AjfNodeType.AjfSlide,
      nodes: [
        field(10, 'age', AjfFieldType.Number),
        field(11, 'note', AjfFieldType.String),
        field(12, 'ok', AjfFieldType.Boolean),
        field(13, 'rating', AjfFieldType.Range, {start: 1, end: 5}),
        field(14, 'never', AjfFieldType.Number),
      ],
    },
    {
      id: 2,
      parent: 1,
      name: 'texts',
      label: 'Texts',
      nodeType: AjfNodeType.AjfSlide,
      nodes: [field(20, 'comment', AjfFieldType.String)],
    },
    {
      id: 3,
      parent: 2,
      name: 'children',
      label: 'Children',
      nodeType: AjfNodeType.AjfRepeatingSlide,
      nodes: [field(30, 'weight', AjfFieldType.Number)],
    },
  ],
};

const forms = [
  {age: 10, note: 'a', ok: true, rating: 3, weight__0: 2, weight__1: 4},
  {age: 20, ok: false, rating: 5, weight__0: 6},
  {age: 30, ok: true, weight__0: null},
  {note: 'b'},
];

describe('automaticReport', () => {
  let ts: TranslocoService;

  beforeEach(() => {
    TestBed.configureTestingModule({imports: [AjfTranslocoModule.forRoot()]});
    ts = TestBed.inject(TranslocoService);
  });

  const report = () => automaticReport({schema});
  const content = () => report().content!.content as AjfWidget[];

  it('lays out each slide as a title, a numeric table and a grid of at most 3 charts', () => {
    const widgets = content();
    // Main: title, table, grid; Texts: nothing to show; Children: title, table, grid.
    expect(widgets.map(w => w.widgetType)).toEqual([
      AjfWidgetType.Text,
      AjfWidgetType.Table,
      AjfWidgetType.Column,
      AjfWidgetType.Text,
      AjfWidgetType.Table,
      AjfWidgetType.Column,
    ]);
    const grid = widgets[2] as AjfColumnWidget;
    expect(grid.maxColumns).toBe(3);
    // age, ok, rating, never: a chart each, titled with its label; the string field has none.
    expect(grid.content.map(w => w.widgetType)).toEqual(Array(4).fill(AjfWidgetType.Chart));
    expect(grid.content.map(w => (w as AjfChartWidget).title)).toEqual([
      'AGE',
      'OK',
      'RATING',
      'NEVER',
    ]);
  });

  it('puts the numeric and range fields in one table with a column per statistic', () => {
    const table = content()[1] as AjfTableWidget;
    expect(table.title).toBe('Numeric fields');
    // header + age + rating + never
    expect(table.dataset.length).toBe(4);
    expect(table.dataset.every(row => row.length === 12)).toBe(true);
  });

  it('computes the statistics', () => {
    const instance = createReportInstance(AjfReportSerializer.fromJson(report()), {forms}, ts);
    const tableOf = (idx: number) => instance.content!.content[idx] as AjfTableWidgetInstance;
    const values = (idx: number) => tableOf(idx).data!.map(row => row.map(c => c.value));

    const main = values(1);
    expect(main[0]).toEqual([
      'Field',
      'N',
      'Missing',
      'Mean',
      'Median',
      'Mode',
      'Std. dev.',
      'Min',
      'Q1',
      'Q3',
      'Max',
      'Sum',
    ]);
    expect(main[1]).toEqual(['AGE', 3, 1, 20, 20, 10, 10, 10, 15, 25, 30, 60]);
    expect(main[2].slice(0, 3)).toEqual(['RATING', 2, 2]);
    // No answers: dashes, not NaN or Infinity.
    expect(main[3]).toEqual(['NEVER', 0, 4, '–', '–', '–', '–', '–', '–', '–', '–', 0]);

    // Repeating slide: 4 repetitions in all, 3 with a weight.
    const children = values(4);
    expect(children[1].slice(0, 4)).toEqual(['WEIGHT', 3, 1, 4]);
  });

  it('charts the distribution of a numeric field in 10 bins', () => {
    const instance = createReportInstance(AjfReportSerializer.fromJson(report()), {forms}, ts);
    const grid = instance.content!.content[2] as AjfColumnWidgetInstance;
    const chart = grid.content[0] as AjfChartWidgetInstance;
    expect(chart.data.labels!.length).toBe(10);
    expect(chart.data.datasets![0].data).toEqual([1, 0, 0, 0, 0, 1, 0, 0, 0, 1]);
    const never = grid.content[3] as AjfChartWidgetInstance;
    expect(never.data.datasets![0].data).toEqual([]);
  });

  it('heads every chart with its answers and missing answers', () => {
    const instance = createReportInstance(AjfReportSerializer.fromJson(report()), {forms}, ts);
    const grid = instance.content!.content[2] as AjfColumnWidgetInstance;
    const subtitles = grid.content.map(w => (w as AjfChartWidgetInstance).subtitle);
    expect(subtitles).toEqual([
      '3 answers · 1 missing',
      '3 answers · 1 missing',
      '2 answers · 2 missing · mean 4',
      '0 answers · 4 missing',
    ]);
    const children = instance.content!.content[5] as AjfColumnWidgetInstance;
    expect((children.content[0] as AjfChartWidgetInstance).subtitle).toBe('3 answers · 1 missing');
  });

  it('translates its words and the counts in the chart headers', () => {
    ts.setActiveLang('ITA');
    const instance = createReportInstance(AjfReportSerializer.fromJson(report()), {forms}, ts);
    const table = instance.content!.content[1] as AjfTableWidgetInstance;
    expect(table.title).toBe('Campi numerici');
    expect(table.data![0].map(c => c.value).slice(0, 6)).toEqual([
      'Campo',
      'N',
      'Mancanti',
      'Media',
      'Mediana',
      'Moda',
    ]);
    const grid = instance.content!.content[2] as AjfColumnWidgetInstance;
    const subtitles = grid.content.map(w => (w as AjfChartWidgetInstance).subtitle);
    expect(subtitles[0]).toBe('3 risposte · 1 mancante');
    expect(subtitles[2]).toBe('2 risposte · 2 mancanti · media 4');
    ts.setActiveLang('ENG');
  });

  it('counts range answers stored as text, with no label under the bars', () => {
    const textForms = [{rating: '3'}, {rating: '3'}, {rating: 5}, {rating: ''}, {rating: null}];
    const instance = createReportInstance(
      AjfReportSerializer.fromJson(report()),
      {forms: textForms},
      ts,
    );
    const grid = instance.content!.content[2] as AjfColumnWidgetInstance;
    const rating = grid.content[2] as AjfChartWidgetInstance;
    // One bar per value, 1 to 5, named under the bar.
    expect(rating.data.datasets!.length).toBe(1);
    expect(rating.data.datasets![0].data).toEqual([0, 0, 2, 0, 1]);
    expect(rating.data.labels).toEqual(['1', '2', '3', '4', '5']);
  });

  it('chooses the chart by the field and its number of options', () => {
    const choices = (n: number) =>
      Array.from({length: n}, (_, i) => ({value: `c${i}`, label: `C${i}`}));
    const choiceSchema: any = {
      choicesOrigins: [
        {type: 'fixed', name: 'few', choicesType: 'string', choices: choices(3)},
        {type: 'fixed', name: 'many', choicesType: 'string', choices: choices(11)},
      ],
      nodes: [
        {
          id: 1,
          parent: 0,
          name: 'main',
          label: 'Main',
          nodeType: AjfNodeType.AjfSlide,
          nodes: [
            field(10, 'few', AjfFieldType.SingleChoice, {choicesOriginRef: 'few'}),
            field(11, 'many', AjfFieldType.SingleChoice, {choicesOriginRef: 'many'}),
            field(12, 'multi', AjfFieldType.MultipleChoice, {choicesOriginRef: 'few'}),
            field(13, 'ok', AjfFieldType.Boolean),
          ],
        },
      ],
    };
    const choiceForms = [
      {few: 'c0', many: 'c10', multi: ['c0', 'c1'], ok: true},
      {few: 'c0', many: 'c10', multi: ['c1'], ok: 'false'},
      {few: 'c2', many: 'c3', multi: null, ok: null},
    ];
    const choiceReport = automaticReport({schema: choiceSchema});
    const grid = (choiceReport.content!.content as AjfWidget[])[1] as AjfColumnWidget;
    const charts = grid.content as AjfChartWidget[];
    const plugins = (c: AjfChartWidget) => (c.options as any).plugins;
    expect(charts.map(c => c.type)).toEqual([
      AjfChartType.Doughnut,
      AjfChartType.HorizontalBar,
      AjfChartType.HorizontalBar,
      AjfChartType.Doughnut,
    ]);
    // A doughnut keeps its options in order; bars are sorted, past 15 merged into "Other".
    expect(charts.map(c => c.mainDataNumberThreshold)).toEqual([0, 15, 15, 0]);
    expect(plugins(charts[0]).ajfLegend).toEqual({center: 'answers'});
    expect(plugins(charts[1]).ajfValueLabels).toEqual({});

    const instance = createReportInstance(
      AjfReportSerializer.fromJson(choiceReport),
      {forms: choiceForms},
      ts,
    );
    const instances = (instance.content!.content[1] as AjfColumnWidgetInstance)
      .content as AjfChartWidgetInstance[];
    expect(instances[0].data.datasets![0].data).toEqual([2, 0, 1]);
    expect(instances[1].data.datasets![0].data![10]).toBe(2);
    expect(instances[2].data.datasets![0].data).toEqual([1, 2, 0]);
    // The share of a multiple choice is of the respondents: 2, evaluated with the report.
    expect((instances[2].options as any).plugins.ajfValueLabels.base).toBe(2);
    expect(plugins(charts[2]).ajfValueLabels.base.formula).toContain('COUNT');
    expect(instances[2].subtitle).toBe('2 answers · 1 missing · more than one answer allowed');
    // Yes and no, also when stored as text.
    expect(instances[3].data.datasets![0].data).toEqual([1, 1]);
  });
});
