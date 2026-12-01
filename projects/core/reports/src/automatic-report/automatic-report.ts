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

import {AjfChartType} from '../interface/charts/chart-type';
import {AjfDataset} from '../interface/dataset/dataset';
import {AjfTableDataset} from '../interface/dataset/table-dataset';
import {AjfReport} from '../interface/reports/report';
import {AjfStyles} from '../interface/styles';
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

const chartOptions = (type: AjfChartType) => ({
  responsive: true,
  maintainAspectRatio: true,
  legend: {display: true, position: 'bottom' as const},
  // Counts: a bar starts from zero, or a short bar reads as nothing at all. Not for a pie,
  // which Chart.js would otherwise draw axes around.
  ...(type === AjfChartType.Bar
    ? {
        scales: {yAxes: [{ticks: {beginAtZero: true, precision: 0}}]},
      }
    : {}),
});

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

/**
 * The distribution of a numeric field: [min, max] split into HISTOGRAM_BINS equal bins.
 */
function createHistogramWidget(field: AjfField): AjfWidget {
  return createWidget({
    widgetType: AjfWidgetType.Chart,
    type: AjfChartType.Bar,
    labels: {formula: `HISTOGRAM_LABELS(dataset, "${field.name}", ${HISTOGRAM_BINS})`},
    dataset: [
      createDataset({
        label: field.label || field.name,
        formula: [
          createFormula({formula: `HISTOGRAM(dataset, "${field.name}", ${HISTOGRAM_BINS})`}),
        ],
        options: {backgroundColor: backgroundColor[0]},
      } as Partial<AjfDataset>),
    ],
    options: {...chartOptions(AjfChartType.Bar), legend: {display: false}},
    // Keep the bins in order: by default the chart sorts bars by value.
    mainDataNumberThreshold: 0,
    styles: chartStyle,
    exportable: true,
  });
}

function createBooleanWidget(field: AjfField, countFunc: string): AjfWidget {
  return createWidget({
    widgetType: AjfWidgetType.Chart,
    type: AjfChartType.Pie,
    labels: {formula: "['True', 'False']"},
    dataset: [
      createDataset({
        label: 'true',
        formula: [
          createFormula({
            formula: `[${countFunc}(dataset, f => f.${field.name} === true), ${countFunc}(dataset, f => f.${field.name} === false)]`,
          }),
        ],
        options: {backgroundColor: booleanColors},
      } as Partial<AjfDataset>),
    ],
    options: chartOptions(AjfChartType.Pie),
    // Keep true and false in order: sorting the slices by value would leave the colours behind.
    mainDataNumberThreshold: 0,
    styles: chartStyle,
    exportable: true,
  });
}

function createMultipleChoiceWidget(field: AjfFieldWithChoices<any>, countFunc: string): AjfWidget {
  const choices = field.choicesOrigin.choices;
  const dataset: AjfDataset[] = choices.map((c, index) =>
    createDataset({
      label: `${c.label}`,
      formula: [
        createFormula({
          formula: `[${countFunc}(dataset, f => (f.${field.name} || []).indexOf("${c.value}") > -1)]`,
        }),
      ],
      options: {
        backgroundColor: backgroundColor[index],
        stack: `Stack ${index}`,
      },
    } as Partial<AjfDataset>),
  );

  return createWidget({
    widgetType: AjfWidgetType.Chart,
    type: AjfChartType.Bar,
    labels: {formula: `[]`},
    dataset,
    options: chartOptions(AjfChartType.Bar),
    styles: chartStyle,
    exportable: true,
  });
}

function createSingleChoiceWidget(field: AjfFieldWithChoices<any>, countFunc: string): AjfWidget {
  const choices = field.choicesOrigin.choices;
  let dataset: AjfDataset[] = [];
  let chartType = AjfChartType.Bar;
  let labels = {formula: `[]`};

  if (choices.length > 5) {
    labels = {formula: `[${choices.map(c => `${JSON.stringify(c.label)}`)}]`};
    chartType = AjfChartType.Pie;
    dataset = [
      createDataset({
        label: field.label,
        formula: [
          createFormula({
            formula: `[${choices
              .map(choice => `${countFunc}(dataset, f => f.${field.name} === '${choice.value}')`)
              .toString()}]`,
          }),
        ],
        options: {backgroundColor},
      } as Partial<AjfDataset>),
    ];
  } else {
    dataset = choices.map((c, index) =>
      createDataset({
        label: `${c.label}`,
        formula: [
          createFormula({
            formula: `[${countFunc}(dataset, f => f.${field.name} === '${c.value}')]`,
          }),
        ],
        options: {
          backgroundColor: backgroundColor[index],
          stack: `Stack ${index}`,
        },
      } as Partial<AjfDataset>),
    );
  }

  return createWidget({
    widgetType: AjfWidgetType.Chart,
    type: chartType,
    labels,
    dataset,
    options: chartOptions(chartType),
    styles: chartStyle,
    exportable: true,
  });
}

/** The distribution of a range field: one bar per value, from start to end. */
function createRangeWidget(field: AjfRangeField, countFunc: string): AjfWidget {
  const end = Number(field.end ?? 11);
  const start = Number(field.start ?? 1);
  const choices: number[] = [];
  for (let i = start; i <= end; i++) {
    choices.push(i);
  }

  // One unlabelled category: the field label is in the chart header already, and Chart.js
  // would print it again under the bars.
  const labels = {formula: `['']`};
  // Compared as numbers: a stored answer may be the text "3".
  const v = `f.${field.name}`;
  const isValue = (n: number) => `${v} != null && ${v} !== '' && Number(${v}) === ${n}`;
  const dataset: AjfDataset[] = choices.map((_, index) =>
    createDataset({
      label: `${index + start}`,
      formula: [
        createFormula({
          formula: `[${countFunc}(dataset, f => ${isValue(index + start)})]`,
        }),
      ],
      options: {
        backgroundColor: backgroundColor[index],
        stack: `Stack ${index}`,
      },
    } as Partial<AjfDataset>),
  );
  return createWidget({
    widgetType: AjfWidgetType.Chart,
    type: AjfChartType.Bar,
    labels,
    dataset,
    options: chartOptions(AjfChartType.Bar),
    // Keep the values in order, from start to end, rather than sorted by count.
    mainDataNumberThreshold: 0,
    styles: chartStyle,
    exportable: true,
  });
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
 * A grid cell: the chart, in a card whose header holds the field label, how many answered and
 * how many did not, and the download action. The grid hides the card when the chart has nothing
 * to draw.
 */
function createChartCard(field: AjfField, chart: AjfWidget, countFunc: string): AjfWidget {
  const answeredExpr = answered(field, countFunc);
  return {
    ...chart,
    title: labelHtml(field),
    subtitle: `${countPhrase(answeredExpr, '{{n}} answer', '{{n}} answers')} · ${countPhrase(
      missing(countFunc, answeredExpr),
      '{{n}} missing value',
      '{{n}} missing values',
    )}`,
    styles: {...chart.styles, ...cardStyle},
  } as AjfWidget;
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

  for (const slide of form.nodes as AjfNode[]) {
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
        cards.push(createChartCard(field, chart, countFunc));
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

  report.content = createReportContainer({content: [...reportWidgets], styles: {}});

  return report;
}
