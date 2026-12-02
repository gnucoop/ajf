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

import {createFormula} from '@ajf/core/models';

import {backgroundColor, booleanColors} from './automatic-report/styles';
import {AjfChartType} from './interface/charts/chart-type';
import {AjfDataset} from './interface/dataset/dataset';
import {AjfBreakdownField, AjfChartWidget} from './interface/widgets/chart-widget';
import {AjfWidgetType} from './interface/widgets/widget-type';
import {createDataset} from './utils/dataset/create-dataset';
import {AjfWidgetCreate, createWidget} from './utils/widgets/create-widget';

/** The report variable holding the fields a chart can be broken down by. */
export const AJF_BREAKDOWN_FIELDS = 'ajf_fields';

/** A chart breaks down by a field with at most this many values: more would crowd its bars. */
export const AJF_BREAKDOWN_MAX_VALUES = 8;

/** Up to this many groups the bars stand up; with more they lie down, labels readable. */
const MAX_COLUMN_GROUPS = 6;

/**
 * The answers to a field as a list of texts, empty entries left out: what a choice is compared
 * with, and what tells a respondent of a multiple choice (one answer at least).
 */
export function answersOf(name: string): string {
  const v = `f.${name}`;
  return `[].concat(${v} == null ? [] : ${v}).filter(a => a != null && a !== '').map(String)`;
}

/**
 * The condition, on the form or repetition `f`, that the field `name` has (or includes) the
 * given value: true or false for a boolean, a choice compared as text otherwise ("3" is 3).
 */
export function choiceMatch(name: string, kind: AjfBreakdownField['kind'], value: unknown): string {
  const v = `f.${name}`;
  if (kind === 'boolean') {
    return value === true || value === 'true'
      ? `(${v} === true || ${v} === 'true')`
      : `(${v} === false || ${v} === 'false')`;
  }
  return `${answersOf(name)}.indexOf(${JSON.stringify(String(value))}) > -1`;
}

/**
 * The chart of a field broken down by another: one group of bars per value of the charted field,
 * one bar per value of the other in each, counting the forms (or repetitions) that have both.
 * Bars standing up for a few groups, lying down for more; the card's header, styles and export
 * as they are. Evaluated with `widgetToWidgetInstance`, in the context of the chart it replaces.
 *
 * The groups are those of the chart it replaces: given that chart's `counts` (one per value, in
 * the values' order), a chart that keeps only its largest values (`mainDataNumberThreshold`) is
 * broken down into the same values, largest first, and the rest merged into `otherLabel`.
 *
 * Returns null when the chart cannot be broken down by that field.
 */
export function breakdownChartWidget(
  widget: AjfChartWidget,
  by: string,
  fields: {[name: string]: AjfBreakdownField} | null | undefined,
  counts?: unknown[] | null,
  otherLabel = 'Other',
): AjfChartWidget | null {
  const breakdown = widget.breakdown;
  const base = breakdown != null && fields != null ? fields[breakdown.field] : null;
  const other = fields != null ? fields[by] : null;
  if (breakdown == null || base == null || other == null || breakdown.field === by) {
    return null;
  }
  const count = breakdown.countFunc;
  const colors = other.kind === 'boolean' ? booleanColors : backgroundColor;
  const match = (c: {value: unknown}) => choiceMatch(breakdown.field, base.kind, c.value);
  const groups = baseGroups(base.choices, widget.mainDataNumberThreshold, counts).map(g =>
    g.length === 1
      ? {label: g[0].label, match: match(g[0])}
      : {label: otherLabel, match: `(${g.map(match).join(' || ')})`},
  );
  const dataset = other.choices.map((choice, i) => {
    const otherMatch = choiceMatch(by, other.kind, choice.value);
    const data = groups.map(g => `${count}(dataset, f => ${g.match} && ${otherMatch})`);
    return createDataset({
      label: choice.label,
      formula: [createFormula({formula: `[${data.join(', ')}]`})],
      options: {backgroundColor: colors[i % colors.length]},
    } as Partial<AjfDataset>);
  });
  const columns = groups.length <= MAX_COLUMN_GROUPS;
  const valueAxis = [{ticks: {beginAtZero: true, precision: 0}}];
  return createWidget({
    widgetType: AjfWidgetType.Chart,
    type: columns ? AjfChartType.Bar : AjfChartType.HorizontalBar,
    labels: {formula: JSON.stringify(groups.map(g => g.label))},
    dataset,
    options: {
      responsive: true,
      maintainAspectRatio: true,
      // Lying down, the chart grows with its bars.
      aspectRatio: columns
        ? 1.5
        : Math.max(0.6, 400 / (groups.length * (other.choices.length * 10 + 16) + 40)),
      legend: {display: true, position: 'bottom'},
      scales: columns ? {yAxes: valueAxis} : {xAxes: valueAxis},
    },
    // The values in their order: no sorting, no "Other".
    mainDataNumberThreshold: 0,
    title: widget.title,
    subtitle: widget.subtitle,
    styles: widget.styles,
    exportable: widget.exportable,
  } as AjfWidgetCreate) as AjfChartWidget;
}

/**
 * The groups of the chart a breakdown replaces, each a list of values: as the chart draws them
 * (see `AjfChart`), all of them in their order with no threshold, else the `threshold` largest,
 * largest first, and the rest as one group when they are two or more.
 */
function baseGroups<T>(
  choices: T[],
  threshold: number | undefined,
  counts?: unknown[] | null,
): T[][] {
  if (!threshold || threshold <= 0 || counts == null || counts.length !== choices.length) {
    return choices.map(c => [c]);
  }
  const value = (i: number) => +(counts[i] as number) || 0;
  const order = choices.map((_, i) => i).sort((a, b) => value(b) - value(a));
  const kept = order.slice(0, threshold).map(i => [choices[i]]);
  const rest = order.slice(threshold).map(i => choices[i]);
  return rest.length > 1 ? [...kept, rest] : [...kept, ...rest.map(c => [c])];
}
