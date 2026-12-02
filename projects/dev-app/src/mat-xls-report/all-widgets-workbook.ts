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

import * as XLSX from 'xlsx';

type Cell = string | number | boolean | null;

/**
 * Projects, as a dataset for the tables and lists built from forms. Static: the report needs no
 * form schema and no form data.
 */
const PROJECTS = [
  {code: 'P-01', name: 'Water for schools', region: 'North', budget: 120000, progress: '80%'},
  {code: 'P-02', name: 'Community gardens', region: 'South', budget: 45000, progress: '35%'},
  {code: 'P-03', name: 'Mobile clinics', region: 'East', budget: 210000, progress: '60%'},
  {code: 'P-04', name: 'Solar lighting', region: 'West', budget: 98000, progress: '100%'},
  {code: 'P-05', name: 'Literacy classes', region: 'North', budget: 30000, progress: '15%'},
  {code: 'P-06', name: 'Micro-credit fund', region: 'South', budget: 150000, progress: '45%'},
  {code: 'P-07', name: 'Clean cookstoves', region: 'East', budget: 64000, progress: '90%'},
];

/** Three squares side by side, for the heat map. */
const square = (id: string, label: string, x: number) => ({
  type: 'Feature',
  properties: {id, label},
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [x, 0],
        [x + 1, 0],
        [x + 1, 1],
        [x, 1],
        [x, 0],
      ],
    ],
  },
});
const FEATURES = {
  type: 'FeatureCollection',
  features: [square('N', 'North', 0), square('C', 'Centre', 1.1), square('S', 'South', 2.2)],
};

const html = (text: string): Cell[][] => [['html'], [text]];

const single = (title: string, value: Cell, change?: Cell): Cell[][] =>
  change === undefined
    ? [
        ['html', 'current_value'],
        [title, value],
      ]
    : [
        ['html', 'current_value', 'percentage_change'],
        [title, value, change],
      ];

const chart = (
  chartType: string,
  title: string,
  labels: string,
  series: {[name: string]: string},
  extra: {[option: string]: Cell} = {},
): Cell[][] => [
  ['chartType', 'title', ...Object.keys(extra), 'labels', ...Object.keys(series)],
  [chartType, title, ...Object.values(extra), labels, ...Object.values(series)],
];

const MONTHS = '["Jan", "Feb", "Mar", "Apr", "May", "Jun"]';
const REGIONS = '["North", "South", "East", "West"]';

/**
 * Every sheet an xls report understands, in the order they render: one widget of each kind,
 * with fixed values. The sheet's name says what it builds (xls-report.ts in @ajf/core/reports),
 * by the first of table, chart, image, html, graph, heatmap, paginatedlist, single it contains:
 * so an html sheet's name holds none of the others.
 */
export const ALL_WIDGETS_SHEETS: [string, Cell[][]][] = [
  [
    'variables',
    [
      ['name', 'value'],
      ['projects', `js: ${JSON.stringify(PROJECTS)}`],
      ['totalBudget', `js: projects.reduce((s, p) => s + p.budget, 0)`],
    ],
  ],

  [
    'html title',
    html(
      '<h1>1. All the widgets</h1>' +
        '<p>Every sheet an xls report understands, with fixed values: no form data is needed. ' +
        'The total budget of the projects is <b>[[totalBudget]]</b>.</p>' +
        '<p><small>A note in small type, 12/18.</small></p>',
    ),
  ],

  ['html section 1', html('<h2>1. Indicators</h2><p>Single sheets, up to six in a row.</p>')],
  ['single up', single('Member companies', 1284, 12.4)],
  ['single down', single('Jobs in companies with over 100 employees', 53337, -8.2)],
  ['single flat', single('Share of the sector', 2.05, 0)],
  ['single no prev', single('New members in the period', 96, '"-"')],
  ['single no change', single('Projects', 'projects.length')],
  ['single budget', single('Total budget (€)', 'totalBudget', 4.7)],

  ['html section 2', html('<h2>2. Charts</h2><h3>2.1 Bars and lines</h3>')],
  [
    'chart bar',
    chart('Bar', 'Figura 1. Visits by month', MONTHS, {
      '2025': '[120, 150, 170, 160, 190, 210]',
      '2026': '[140, 165, 180, 200, 215, 240]',
    }),
  ],
  [
    'chart bar stacked',
    chart(
      'Bar',
      'Figura 2. Answers by region',
      REGIONS,
      {Yes: '[40, 32, 55, 21]', No: '[12, 20, 9, 15]', 'No answer': '[3, 5, 2, 6]'},
      {stacked: true},
    ),
  ],
  [
    'chart hbar',
    chart(
      'HorizontalBar',
      'Figura 3. Budget by project',
      JSON.stringify(PROJECTS.map(p => p.name)),
      {
        Budget: JSON.stringify(PROJECTS.map(p => p.budget)),
      },
    ),
  ],
  [
    'chart line',
    chart(
      'Line',
      'Figura 4. Enrolments over the year',
      MONTHS,
      {Girls: '[30, 42, 51, 49, 60, 72]', Boys: '[28, 35, 47, 52, 55, 61]'},
      {beginAtZeroY: true, axisLabelY: 'Students'},
    ),
  ],
  [
    'chart radar',
    chart(
      'Radar',
      'Figura 5. Skills assessment',
      '["Reading", "Writing", "Maths", "Science", "Arts"]',
      {
        Before: '[45, 38, 50, 41, 60]',
        After: '[70, 62, 66, 58, 72]',
      },
    ),
  ],

  ['html section 2.2', html('<h3>2.2 Parts of a whole</h3>')],
  ['chart pie', chart('Pie', 'Figura 6. Projects by region', REGIONS, {Projects: '[2, 2, 2, 1]'})],
  [
    'chart doughnut',
    chart('Doughnut', 'Figura 7. Funding sources', '["Public", "Private", "Donations", "Other"]', {
      Funding: '[55, 25, 15, 5]',
    }),
  ],
  [
    'chart polar',
    chart(
      'PolarArea',
      'Figura 8. Beneficiaries by age',
      '["0-14", "15-29", "30-49", "50-64", "65+"]',
      {
        Beneficiaries: '[320, 410, 280, 150, 90]',
      },
    ),
  ],

  ['html section 2.3', html('<h3>2.3 Points</h3>')],
  [
    'chart scatter',
    [
      ['chartType', 'title', 'Projects'],
      ['Scatter', 'Figura 9. Budget and progress', JSON.stringify(PROJECTS.map(p => p.budget))],
      [null, null, JSON.stringify(PROJECTS.map(p => parseInt(p.progress, 10)))],
    ],
  ],
  [
    'chart bubble',
    [
      ['chartType', 'title', 'Regions'],
      ['Bubble', 'Figura 10. Size, cost and reach', '[10, 20, 30, 40]'],
      [null, null, '[25, 10, 35, 18]'],
      [null, null, '[8, 14, 6, 20]'],
    ],
  ],
  [
    'chart empty',
    chart('Bar', 'An empty chart: it takes no cell', REGIONS, {Nothing: '[0, 0, 0, 0]'}),
  ],

  ['html section 3', html('<h2>3. Tables</h2>')],
  [
    'table narrow',
    [
      ['Region', 'Projects'],
      ['1l', '1r'],
      ['"North"', 2],
      ['"South"', 2],
      ['"East"', 2],
      ['"West"', 1],
    ],
  ],
  [
    'table wide',
    [
      ['Code', 'Project', 'Region', 'Budget (€)', 'Progress'],
      ['1ls', '1l', '1c', '1rs', '1r'],
      ...PROJECTS.map(p => [
        `"${p.code}"`,
        `"${p.name}"`,
        `"${p.region}"`,
        p.budget,
        `"${p.progress}"`,
      ]),
    ],
  ],
  [
    'table dataset',
    [
      ['Code', 'Project', 'Budget (€)', 'dataset', 'pagination'],
      ['1l', '1l', '1r'],
      ['code', 'name', 'budget', 'projects', true],
    ],
  ],

  ['html section 4', html('<h2>4. Lists</h2>')],
  [
    'paginatedlist',
    [
      ['Code', 'Project', 'Region', 'dataset', 'title', 'pageSize'],
      [20, 50, 30],
      ['code', 'name', 'region', 'projects', 'Paginated list', 4],
    ],
  ],
  [
    'paginatedDialogList',
    [
      ['Code', 'Project', 'dataset', 'title', 'pageSize'],
      [30, 70],
      ['code', 'name', 'projects', 'Paginated list with a dialog (click a row)', 4],
      ['Region', 'Budget', 'Progress'],
      ['region', 'budget', 'progress'],
    ],
  ],

  ['html section 5', html('<h2>5. Other widgets</h2><h3>5.1 Graph</h3>')],
  [
    'graph',
    [
      ['id', 'label', 'parentId', 'green', 'red', 'yellow'],
      ['goal', 'js:Overall goal', null, 'true', 'false', 'false'],
      ['out1', 'js:Output 1', 'js:"goal"', 'true', 'false', 'false'],
      ['out2', 'js:Output 2', 'js:"goal"', 'false', 'false', 'true'],
      ['act1', 'js:Activity 1.1', 'js:"out1"', 'false', 'true', 'false'],
      ['act2', 'js:Activity 2.1', 'js:"out2"', 'true', 'false', 'false'],
    ],
  ],
  ['html section 5.2', html('<h3>5.2 Heat map</h3>')],
  [
    'heatmap',
    [
      ['values', 'idProp', 'features', 'showVisualMap'],
      ['[12, 30, 21]', 'id', JSON.stringify(FEATURES), true],
    ],
  ],
  ['html section 5.3', html('<h3>5.3 Image</h3>')],
  [
    'image',
    [
      ['url', 'align', 'width'],
      ['favicon.ico', 'center', '64px'],
    ],
  ],
];

/** The workbook of `ALL_WIDGETS_SHEETS`. */
export function allWidgetsWorkbook(): XLSX.WorkBook {
  const book = XLSX.utils.book_new();
  for (const [name, rows] of ALL_WIDGETS_SHEETS) {
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), name);
  }
  return book;
}
