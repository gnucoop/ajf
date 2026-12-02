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
  AjfField,
  AjfFieldType,
  AjfFieldWithChoices,
  AjfFormSerializer,
  AjfForm,
  AjfNode,
  AjfNodeType,
  AjfRangeField,
} from '@ajf/core/forms';
import {createFormula} from '@ajf/core/models';

import {
  AJF_BREAKDOWN_FIELDS,
  AJF_BREAKDOWN_MAX_VALUES,
  answersOf,
  choiceMatch,
} from '../breakdown-chart';
import {AJF_DOUGHNUT_CUTOUT} from '../chart-utils';
import {AjfChartType} from '../interface/charts/chart-type';
import {AjfDataset} from '../interface/dataset/dataset';
import {AjfTableDataset} from '../interface/dataset/table-dataset';
import {AjfReport} from '../interface/reports/report';
import {AjfStyles} from '../interface/styles';
import {AjfBreakdownField, AjfChartWidget} from '../interface/widgets/chart-widget';
import {AjfTableWidget} from '../interface/widgets/table-widget';
import {AjfWidget} from '../interface/widgets/widget';
import {AjfWidgetType} from '../interface/widgets/widget-type';
import {createDataset} from '../utils/dataset/create-dataset';
import {createReportContainer} from '../utils/reports/create-report-container';
import {AjfWidgetCreate, createWidget} from '../utils/widgets/create-widget';
import {
  backgroundColor,
  booleanColors,
  cardStyle,
  chartStyle,
  slideTitleStyle,
  statsCellStyle,
  statsHeaderStyle,
  statsHighlightStyle,
  statsLabelStyle,
} from './styles';

/** How many bins the distribution chart of a numeric field splits [min, max] into. */
const HISTOGRAM_BINS = 10;

/** At most this many charts share a row (fewer on narrow screens, see AjfColumnWidget). */
const MAX_CHARTS_PER_ROW = 3;

/** A single choice field with at most this many options is a doughnut, with more it is bars. */
const MAX_DOUGHNUT_SLICES = 6;

/** Past this many bars, the smallest options merge into "Other" (two or more of them). */
const MAX_BARS = 15;

/**
 * Options shared by every chart of the report. Chart.js' own legend is off: a doughnut has the
 * html legend of ajf-chart, and the bars name their categories on the axis.
 */
function chartOptions(extra: {[key: string]: any} = {}): any {
  return {responsive: true, maintainAspectRatio: true, legend: {display: false}, ...extra};
}

/** Ordered values (ratings, bins): vertical bars counted from zero in whole numbers. */
function verticalBarOptions(): any {
  return chartOptions({
    scales: {
      yAxes: [{ticks: {beginAtZero: true, precision: 0}}],
      xAxes: [{gridLines: {display: false}}],
    },
  });
}

/**
 * Categories: horizontal bars, each followed by its count and share ("312 · 20%") of `base`,
 * the sum of the bars unless given. The chart grows with the number of bars.
 */
function horizontalBarOptions(bars: number, base?: string): any {
  return chartOptions({
    aspectRatio: Math.min(2, Math.max(0.6, 400 / (Math.min(bars, MAX_BARS + 1) * 28 + 40))),
    scales: {
      xAxes: [{ticks: {beginAtZero: true, precision: 0}}],
      yAxes: [{gridLines: {display: false}}],
    },
    plugins: {ajfValueLabels: base == null ? {} : {base: {formula: base}}},
  });
}

/** A few parts of a whole: a doughnut with the total in its hole and an html legend. */
function doughnutOptions(): any {
  return chartOptions({
    cutoutPercentage: AJF_DOUGHNUT_CUTOUT,
    plugins: {ajfLegend: {center: 'answers'}},
  });
}

/**
 * The columns of the numeric fields table. `value` builds the expression of a cell from the
 * field name, the count function of its slide and the expression counting its answers.
 */
const statsColumns: {
  label: string;
  value: (name: string, countFunc: string, answered: string) => string;
  highlight?: boolean;
}[] = [
  {label: 'N', value: (_n, _c, answered) => answered},
  {
    label: 'Missing',
    value: (_n, countFunc, answered) => missing(countFunc, answered),
  },
  {label: 'Mean', value: n => stat(`MEAN(dataset, "${n}")`), highlight: true},
  {label: 'Median', value: n => stat(`MEDIAN(dataset, "${n}")`), highlight: true},
  {label: 'Mode', value: n => stat(`MODE(dataset, "${n}")`), highlight: true},
  {label: 'Std. dev.', value: n => stat(`STD(dataset, "${n}")`)},
  {label: 'Min', value: n => stat(`MIN(dataset, "${n}")`)},
  {label: 'Q1', value: n => stat(`QUANTILE(dataset, "${n}", 0.25)`)},
  {label: 'Q3', value: n => stat(`QUANTILE(dataset, "${n}", 0.75)`)},
  {label: 'Max', value: n => stat(`MAX(dataset, "${n}")`)},
  {label: 'Sum', value: n => stat(`SUM(dataset, "${n}")`)},
];

/** The expression counting the answers to a field. */
function answered(field: AjfField, countFunc: string): string {
  return `${countFunc}(dataset, f => f.${field.name} != null)`;
}

/** The expression counting the forms (or repetitions) that leave a field unanswered. */
function missing(countFunc: string, answeredExpr: string): string {
  return countFunc === 'COUNT_REPS'
    ? // COUNT_REPS also counts every main form: subtract them to count repetitions only.
      `COUNT_REPS(dataset) - COUNT_FORMS(dataset) - ${answeredExpr}`
    : `COUNT_FORMS(dataset) - ${answeredExpr}`;
}

/**
 * A count and its noun, translated, singular or plural: "807 risposte". The count is computed
 * once and handed to TRANSLATE (see widgetToWidgetInstance), which fills `{{n}}`.
 */
function countPhrase(countExpr: string, one: string, other: string): string {
  return `[[(n => TRANSLATE(n === 1 ? '${one}' : '${other}', {n}))(${countExpr})]]`;
}

/** A field label as html text: escaped, and kept out of reach of `[[ ]]` expressions. */
function labelHtml(field: AjfField): string {
  return (field.label || field.name)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\[\[/g, '[&#8203;[');
}

/**
 * Rounds a statistic to 2 decimals, showing a dash when it is undefined (no values: NaN for
 * the mean, Infinity for the min, ...).
 */
function stat(expression: string): string {
  return `(v => (isFinite(v) ? v : '–'))(ROUND(${expression}, 2))`;
}

function tableCell(formula: string, style: AjfStyles): AjfTableDataset {
  return createDataset({
    label: '',
    formula: createFormula({formula}),
    colspan: 1,
    rowspan: 1,
    style,
  } as Partial<AjfTableDataset>) as AjfTableDataset;
}

/**
 * One table for the numeric fields of a slide: a row per field, a column per statistic.
 */
function createNumericStatsWidget(fields: AjfField[], countFunc: string): AjfWidget {
  const header = [
    tableCell(JSON.stringify('Field'), {...statsHeaderStyle, ...statsLabelStyle}),
    ...statsColumns.map(c =>
      tableCell(JSON.stringify(c.label), {
        ...statsHeaderStyle,
        ...(c.highlight ? statsHighlightStyle : {}),
      }),
    ),
  ];
  const rows = fields.map(field => {
    const answeredExpr = answered(field, countFunc);
    return [
      tableCell(JSON.stringify(field.label || field.name), statsLabelStyle),
      ...statsColumns.map(c =>
        tableCell(
          c.value(field.name, countFunc, answeredExpr),
          c.highlight ? {...statsHighlightStyle, fontWeight: 600} : {},
        ),
      ),
    ];
  });
  return createWidget({
    widgetType: AjfWidgetType.Table,
    title: 'Numeric fields',
    cellStyles: statsCellStyle,
    dataset: [header, ...rows],
    exportable: true,
    styles: {...cardStyle, width: '100%'},
  } as Partial<AjfTableWidget> as AjfWidgetCreate);
}

/** A chart of one series: one value per label. */
function chartWidget(
  type: AjfChartType,
  label: string,
  labels: string,
  data: string,
  datasetOptions: {[key: string]: any},
  options: any,
  mainDataNumberThreshold: number,
): AjfWidget {
  return createWidget({
    widgetType: AjfWidgetType.Chart,
    type,
    labels: {formula: labels},
    dataset: [
      createDataset({
        label,
        formula: [createFormula({formula: data})],
        options: datasetOptions,
      } as Partial<AjfDataset>),
    ],
    options,
    // 0 keeps the values in their order; a number sorts them, largest first, and merges
    // what is past it into "Other".
    mainDataNumberThreshold,
    styles: chartStyle,
    exportable: true,
  } as AjfWidgetCreate);
}

/** The expression counting the answers that are (or include) the given choice value. */
function choiceCount(field: AjfField, countFunc: string, value: unknown): string {
  return `${countFunc}(dataset, f => ${choiceMatch(field.name, 'single', value)})`;
}

function choiceLabels(field: AjfFieldWithChoices<any>): string {
  return `[${field.choicesOrigin.choices.map(c => JSON.stringify(c.label ?? c.value)).join(', ')}]`;
}

/**
 * The distribution of a numeric field: [min, max] split into HISTOGRAM_BINS equal bins.
 */
function createHistogramWidget(field: AjfField): AjfWidget {
  return chartWidget(
    AjfChartType.Bar,
    field.label || field.name,
    `HISTOGRAM_LABELS(dataset, "${field.name}", ${HISTOGRAM_BINS})`,
    `HISTOGRAM(dataset, "${field.name}", ${HISTOGRAM_BINS})`,
    {backgroundColor: backgroundColor[0]},
    verticalBarOptions(),
    0,
  );
}

/** Yes and no: a doughnut, yes first. */
function createBooleanWidget(field: AjfField, countFunc: string): AjfWidget {
  const v = `f.${field.name}`;
  return chartWidget(
    AjfChartType.Doughnut,
    field.label || field.name,
    "['True', 'False']",
    `[${countFunc}(dataset, f => ${v} === true || ${v} === 'true'), ` +
      `${countFunc}(dataset, f => ${v} === false || ${v} === 'false')]`,
    {backgroundColor: booleanColors},
    doughnutOptions(),
    0,
  );
}

/**
 * One answer among a few options: a doughnut, slices in the options' order so that an option
 * keeps its colour from chart to chart. Among many: horizontal bars, largest first.
 */
function createSingleChoiceWidget(field: AjfFieldWithChoices<any>, countFunc: string): AjfWidget {
  const choices = field.choicesOrigin.choices;
  const data = `[${choices.map(c => choiceCount(field, countFunc, c.value)).join(', ')}]`;
  if (choices.length <= MAX_DOUGHNUT_SLICES) {
    return chartWidget(
      AjfChartType.Doughnut,
      field.label || field.name,
      choiceLabels(field),
      data,
      {backgroundColor: choices.map((_, i) => backgroundColor[i])},
      doughnutOptions(),
      0,
    );
  }
  return chartWidget(
    AjfChartType.HorizontalBar,
    field.label || field.name,
    choiceLabels(field),
    data,
    {backgroundColor: backgroundColor[0]},
    horizontalBarOptions(choices.length),
    MAX_BARS,
  );
}

/**
 * Any number of answers: horizontal bars, largest first. The shares are of the respondents,
 * not of the answers, so they add up to more than 100%: a pie would misread them.
 */
function createMultipleChoiceWidget(field: AjfFieldWithChoices<any>, countFunc: string): AjfWidget {
  const choices = field.choicesOrigin.choices;
  const respondents = `${countFunc}(dataset, f => ${answersOf(field.name)}.length > 0)`;
  return chartWidget(
    AjfChartType.HorizontalBar,
    field.label || field.name,
    choiceLabels(field),
    `[${choices.map(c => choiceCount(field, countFunc, c.value)).join(', ')}]`,
    {backgroundColor: backgroundColor[0]},
    horizontalBarOptions(choices.length, respondents),
    MAX_BARS,
  );
}

/**
 * A rating: one bar per value, from start to end, shaded from light to dark since the values
 * are ordered.
 */
function createRangeWidget(field: AjfRangeField, countFunc: string): AjfWidget {
  const end = Number(field.end ?? 11);
  const start = Number(field.start ?? 1);
  const values: number[] = [];
  for (let i = start; i <= end; i++) {
    values.push(i);
  }
  // Compared as numbers: a stored answer may be the text "3".
  const v = `f.${field.name}`;
  const isValue = (n: number) => `${v} != null && ${v} !== '' && Number(${v}) === ${n}`;
  const shade = (i: number) => {
    const share = values.length > 1 ? 35 + Math.round((65 * i) / (values.length - 1)) : 100;
    return `color-mix(in srgb, ${backgroundColor[0]} ${share}%, transparent)`;
  };
  return chartWidget(
    AjfChartType.Bar,
    field.label || field.name,
    JSON.stringify(values.map(String)),
    `[${values.map(n => `${countFunc}(dataset, f => ${isValue(n)})`).join(', ')}]`,
    {backgroundColor: values.map((_, i) => shade(i))},
    verticalBarOptions(),
    0,
  );
}

/** The chart of a field, or null for a field type the report does not chart. */
function createFieldChart(field: AjfField, countFunc: string): AjfWidget | null {
  switch (field.fieldType) {
    case AjfFieldType.Number:
    case AjfFieldType.Formula:
      return createHistogramWidget(field);
    case AjfFieldType.Boolean:
      return createBooleanWidget(field, countFunc);
    case AjfFieldType.SingleChoice:
      return createSingleChoiceWidget(field, countFunc);
    case AjfFieldType.MultipleChoice:
      return createMultipleChoiceWidget(field, countFunc);
    case AjfFieldType.Range:
      return createRangeWidget(field, countFunc);
    default:
      return null;
  }
}

/**
 * What the subtitle adds after the counts, for some fields: that more than one answer was
 * allowed, or the mean of a rating.
 */
function subtitleNote(field: AjfField): string {
  switch (field.fieldType) {
    case AjfFieldType.MultipleChoice:
      return ` · [[TRANSLATE('more than one answer allowed')]]`;
    case AjfFieldType.Range:
      return (
        `[[(m => (isFinite(m) ? ' · ' + TRANSLATE('mean {{n}}', {n: m}) : ''))` +
        `(ROUND(MEAN(dataset, "${field.name}"), 2))]]`
      );
    default:
      return '';
  }
}

/**
 * A grid cell: the chart, in a card whose header holds the field label, how many answered and
 * how many did not, and the download action. The grid hides the card when the chart has nothing
 * to draw.
 */
function createChartCard(field: AjfField, chart: AjfWidget, countFunc: string): AjfWidget {
  const answeredExpr = answered(field, countFunc);
  return {
    ...chart,
    title: labelHtml(field),
    subtitle:
      `${countPhrase(answeredExpr, '{{n}} answer', '{{n}} answers')} · ${countPhrase(
        missing(countFunc, answeredExpr),
        '{{n}} missing value',
        '{{n}} missing values',
      )}` + subtitleNote(field),
    styles: {...chart.styles, ...cardStyle},
  } as AjfWidget;
}

/**
 * A boolean or choice field as "Break down by" knows it: its label, its kind and its values,
 * labelled as its chart labels them. Null for any other field.
 */
function breakdownField(field: AjfField): AjfBreakdownField | null {
  const label = field.label || field.name;
  if (field.fieldType === AjfFieldType.Boolean) {
    return {
      label,
      kind: 'boolean',
      choices: [
        {value: true, label: 'True'},
        {value: false, label: 'False'},
      ],
    };
  }
  if (
    field.fieldType !== AjfFieldType.SingleChoice &&
    field.fieldType !== AjfFieldType.MultipleChoice
  ) {
    return null;
  }
  const choices = (field as AjfFieldWithChoices<any>).choicesOrigin?.choices ?? [];
  if (choices.length === 0) {
    return null;
  }
  return {
    label,
    kind: field.fieldType === AjfFieldType.SingleChoice ? 'single' : 'multiple',
    choices: choices.map(c => ({value: c.value, label: String(c.label ?? c.value)})),
  };
}

function isNumericField(field: AjfField): boolean {
  return (
    field.fieldType === AjfFieldType.Number ||
    field.fieldType === AjfFieldType.Formula ||
    field.fieldType === AjfFieldType.Range
  );
}

/**
 * This function returns a basic report for any form passed in input.
 * For every slide: a table with the statistics of its numeric fields, one per row,
 * then a grid of charts, at most three per row: the distribution of every numeric field
 * and the answers of every boolean and choice field.
 *
 * @param form the form schema
 * @param id? the id of the form inside the platform.
 */
export function automaticReport(formSchema: {schema: Partial<AjfForm>; id?: string}): AjfReport {
  const form = AjfFormSerializer.fromJson(formSchema.schema);
  const report: AjfReport = {};
  const reportWidgets: AjfWidget[] = [];

  report.variables = [];
  // we assume that the array of forms passed to the report is called 'forms'.
  if (formSchema.id != null) {
    report.variables = [{name: 'forms', formula: {formula: `forms['${formSchema.id}']`}}];
  }
  report.variables.push({name: 'dataset', formula: {formula: 'BUILD_DATASET(forms)'}});

  // The categorical fields, for "Break down by": those of the main form, and those of each
  // repeating slide, whose repetitions also see the fields of their form.
  const slides = form.nodes as AjfNode[];
  const breakdownFields: {[name: string]: AjfBreakdownField} = {};
  const mainFields: string[] = [];
  for (const slide of slides) {
    for (const field of ((slide as any).nodes || []) as AjfField[]) {
      const entry = breakdownField(field);
      if (entry != null) {
        breakdownFields[field.name] = entry;
        if (slide.nodeType !== AjfNodeType.AjfRepeatingSlide) {
          mainFields.push(field.name);
        }
      }
    }
  }
  let canBreakDown = false;

  for (const slide of slides) {
    const countFunc =
      slide.nodeType === AjfNodeType.AjfRepeatingSlide ? 'COUNT_REPS' : 'COUNT_FORMS';
    const fields = ((slide as any).nodes || []) as AjfField[];
    const slideWidgets: AjfWidget[] = [];

    const numericFields = fields.filter(isNumericField);
    if (numericFields.length > 0) {
      slideWidgets.push(createNumericStatsWidget(numericFields, countFunc));
    }

    const cards: AjfWidget[] = [];
    for (const field of fields) {
      const chart = createFieldChart(field, countFunc);
      if (chart != null) {
        const card = createChartCard(field, chart, countFunc) as AjfChartWidget;
        if (breakdownFields[field.name] != null) {
          const candidates =
            slide.nodeType === AjfNodeType.AjfRepeatingSlide
              ? [...mainFields, ...fields.map(f => f.name)]
              : mainFields;
          const by = candidates.filter(
            name =>
              name !== field.name &&
              breakdownFields[name] != null &&
              breakdownFields[name].choices.length <= AJF_BREAKDOWN_MAX_VALUES,
          );
          if (by.length > 0) {
            card.breakdown = {field: field.name, countFunc: countFunc as 'COUNT_FORMS', by};
            canBreakDown = true;
          }
        }
        cards.push(card);
      }
    }
    if (cards.length > 0) {
      slideWidgets.push(
        createWidget({
          widgetType: AjfWidgetType.Column,
          maxColumns: MAX_CHARTS_PER_ROW,
          content: cards,
          styles: {width: '100%'},
        }),
      );
    }

    if (slideWidgets.length > 0) {
      const slideTitleWidget: AjfWidget = createWidget({
        widgetType: AjfWidgetType.Text,
        htmlText: `<h1>${slide.label}</h1>`,
        styles: slideTitleStyle,
      });
      reportWidgets.push(slideTitleWidget, ...slideWidgets);
    }
  }

  if (canBreakDown) {
    report.variables.push({
      name: AJF_BREAKDOWN_FIELDS,
      formula: {formula: JSON.stringify(breakdownFields)},
    });
  }

  report.content = createReportContainer({content: [...reportWidgets], styles: {}});

  return report;
}
