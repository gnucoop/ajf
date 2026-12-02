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

import {AjfTableCell} from '@ajf/core/table';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  Input,
  ViewEncapsulation,
} from '@angular/core';
import {ChartData} from 'chart.js';
import {format} from 'date-fns';
import {utils, WorkBook, WorkSheet, writeFile} from 'xlsx';
import {AjfReportInstance} from './interface/reports-instances/report-instance';
import {AjfFigureTitle, splitFigureTitle} from './report-headings';
import {AjfChartWidgetInstance} from './interface/widgets-instances/chart-widget-instance';
import {AjfColumnWidgetInstance} from './interface/widgets-instances/column-widget-instance';
import {AjfLayoutWidgetInstance} from './interface/widgets-instances/layout-widget-instance';
import {AjfTableWidgetInstance} from './interface/widgets-instances/table-widget-instance';
import {AjfTextWidgetInstance} from './interface/widgets-instances/text-widget-instance';
import {AjfWidgetInstance} from './interface/widgets-instances/widget-instance';

import {AjfWidgetType} from './interface/widgets/widget-type';

/**
 * Export all widgets data in Xlsx format, one per sheet
 * @param report the ajf report instance
 * @param iconsMap
 */
export function exportReportXlsx(
  report: AjfReportInstance,
  iconsMap: {[html: string]: string} | undefined,
): boolean {
  iconsMap = iconsMap ? iconsMap : {};
  const widgetInstances = report && report.content ? report.content.content : undefined;
  return exportAllWidgets(widgetInstances, iconsMap);
}

/**
 * Checks if p is a {x, y, r?} point and eventually formats it as string.
 */
function formatPointData(p: any): any {
  if (typeof p === 'object' && p !== null && p.x !== undefined && p.y !== undefined) {
    if (p.r === undefined) {
      return `(${p.x}, ${p.y})`;
    }
    return `(${p.x}, ${p.y}, ${p.r})`;
  }
  return p;
}

/**
 * Build xlsx data for export
 * @param widgetType
 * @param data
 * @param iconsMap
 */
function buildXlsxData(
  widgetType: AjfWidgetType | undefined,
  data: ChartData | AjfTableCell[][] | undefined,
  iconsMap: {[html: string]: string},
): unknown[][] {
  let xlsxData: unknown[][] = [];
  let labels: string[] = [];
  switch (widgetType) {
    default:
    case AjfWidgetType.Chart:
      data = data as ChartData;
      const datasets = data.datasets || [];
      labels = ['name'].concat(data.labels as string[]);
      xlsxData.push(labels);
      for (let i = 0; i < datasets.length; i++) {
        const row: unknown[] = [];
        const data = datasets[i].data || [];
        row.push(datasets[i].label);
        for (let j = 0; j < data.length; j++) {
          row.push(formatPointData(data[j]));
        }
        xlsxData.push(row);
      }
      break;
    case AjfWidgetType.DynamicTable:
    case AjfWidgetType.Table:
    case AjfWidgetType.PaginatedTable:
      const tableData = data as AjfTableCell[][];
      if (tableData.length > 1) {
        xlsxData = [];
        const nextRows: unknown[][] = [];
        let nextRow: unknown[] = [];
        let totRowSpan = 0;
        let nextRowspanNum = 0;

        for (let i = 0; i < tableData.length; i++) {
          let isNewRowAfterRowspan = false;
          let res: unknown[] = [];

          nextRow = [];
          if (totRowSpan > 0) {
            res = [...nextRows[nextRowspanNum - 1]];
            isNewRowAfterRowspan = true;
          }
          tableData[i].forEach((elem: AjfTableCell, idxElem: number) => {
            let val = elem.value?.changingThisBreaksApplicationSecurity;
            if (val === undefined) {
              if (Array.isArray(elem.value)) {
                val = String(elem.value);
              } else {
                val = elem.value;
              }
            }
            if (val != null && iconsMap[val]) {
              val = iconsMap[val];
            }
            res.push(val);

            if (elem.colspan && elem.colspan > 1) {
              for (let j = 1; j < elem.colspan; j++) {
                res.push(' ');
              }
            }
            if (isNewRowAfterRowspan) {
              if (elem.rowspan && elem.rowspan > 1) {
                for (let idx = 1; idx < elem.rowspan; idx++) {
                  nextRow.push(' ');
                  nextRows[nextRowspanNum] = nextRows[nextRowspanNum].concat(nextRow);
                }
              }
              if (idxElem === tableData[i].length - 1 && nextRowspanNum > 0) {
                nextRowspanNum++;
                if (nextRowspanNum === totRowSpan) {
                  totRowSpan = 0;
                  nextRowspanNum = 0;
                }
              }
            } else {
              if (elem.rowspan && elem.rowspan > 1) {
                totRowSpan = elem.rowspan;
                nextRowspanNum = 1;
                for (let idx = 1; idx < elem.rowspan; idx++) {
                  nextRow.push(' ');
                  nextRows[idx - 1] = nextRow;
                }
              }
            }
          });
          xlsxData.push(res);
        }
      }
      break;
  }

  return xlsxData;
}

function addExportableWidgetsToSheets(
  widget: AjfWidgetInstance,
  iconsMap: {[html: string]: string},
  sheets: {[sheet: string]: WorkSheet},
): void {
  const idx = Object.keys(sheets).length;
  const sheetName = `${idx}_${AjfWidgetType[widget.widgetType]}`;
  switch (widget.widget.widgetType) {
    case AjfWidgetType.Layout:
      const lw = widget as AjfLayoutWidgetInstance;
      lw.content.map(w => addExportableWidgetsToSheets(w, iconsMap, sheets));
      break;
    case AjfWidgetType.Column:
      const cw = widget as AjfColumnWidgetInstance;
      cw.content.map(w => addExportableWidgetsToSheets(w, iconsMap, sheets));
      break;
    case AjfWidgetType.Chart:
      const chartInstance = widget as AjfChartWidgetInstance;
      sheets[sheetName] = utils.aoa_to_sheet(
        buildXlsxData(chartInstance.widgetType, chartInstance.data, iconsMap),
      );
      break;
    case AjfWidgetType.Text:
      const tw = widget as AjfTextWidgetInstance;
      sheets[sheetName] = utils.aoa_to_sheet([[tw.htmlText]]);
      break;
    case AjfWidgetType.Table:
    case AjfWidgetType.DynamicTable:
    case AjfWidgetType.PaginatedTable:
      const tableInstance = widget as AjfTableWidgetInstance;
      sheets[sheetName] = utils.aoa_to_sheet(
        buildXlsxData(tableInstance.widgetType, tableInstance.data, iconsMap),
      );
      break;
  }
}

/**
 * Export all exportable widgets in Xlsx format, one per sheet
 */
function exportAllWidgets(
  widgets: AjfWidgetInstance[] | undefined,
  iconsMap: {[html: string]: string},
): boolean {
  const bookType = 'xlsx';
  const sheets: {[sheet: string]: WorkSheet} = {};
  let fileName = `AllWidgets_${format(new Date(), `yyyy-MM-dd`)}`;
  if (widgets && widgets.length) {
    widgets.forEach(instance => {
      addExportableWidgetsToSheets(instance, iconsMap, sheets);
    });
  }
  if (Object.keys(sheets).length) {
    const workBook: WorkBook = {Sheets: sheets, SheetNames: Object.keys(sheets)};
    writeFile(workBook, `${fileName}.${bookType}`, {
      bookType,
      type: 'array',
    });
    return true;
  }
  return false;
}

let nextId = 0;

@Component({
  selector: 'ajf-widget-export',
  templateUrl: 'widget-export.html',
  styleUrls: ['widget-export.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class AjfWidgetExport {
  @Input() widgetType: AjfWidgetType | undefined;
  @Input() data: ChartData | AjfTableCell[][] | undefined;
  @Input() widgets: AjfWidgetInstance[] | undefined;
  /**
   * @deprecated The download action is always visible now, in the widget header.
   * @breaking-change 23.0.0
   */
  @Input() overlay = true;
  @Input() enable = false;
  /** The widget title, shown in the header next to the download action (html). */
  @Input() title: string | undefined;
  /** A muted line under the title (html). */
  @Input() subtitle: string | undefined;

  /**
   * The title split into its figure label and the rest: "Figura 1. Percentuale …" shows
   * "FIGURA 1" above "Percentuale …". Computed once per title.
   */
  get figure(): AjfFigureTitle {
    if (this._figure == null || this._figureFor !== this.title) {
      this._figure = splitFigureTitle(this.title ?? '');
      this._figureFor = this.title;
    }
    return this._figure;
  }
  private _figure?: AjfFigureTitle;
  private _figureFor?: string;

  menuOpen = false;
  readonly tooltipId = `ajf-export-tooltip-${nextId++}`;

  /** A chart can also be downloaded as the picture of its canvas. */
  get canExportImage(): boolean {
    return this.widgetType === AjfWidgetType.Chart;
  }

  private static _iconsMap: {[html: string]: string} = {};

  /**
   * Allows rendering html icons as text.
   */
  static addIcons(icons: {[html: string]: string}) {
    AjfWidgetExport._iconsMap = {...AjfWidgetExport._iconsMap, ...icons};
  }

  constructor(private _el: ElementRef<HTMLElement>, private _cdr: ChangeDetectorRef) {}

  toggleMenu(): void {
    this.menuOpen ? this.closeMenu(false) : this._openMenu();
  }

  closeMenu(focusTrigger = true): void {
    if (!this.menuOpen) {
      return;
    }
    this.menuOpen = false;
    this._cdr.markForCheck();
    if (focusTrigger) {
      this._trigger()?.focus();
    }
  }

  /** Escape closes the menu; the arrow keys move between its items. */
  onKeydown(event: KeyboardEvent): void {
    if (!this.menuOpen) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeMenu();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }
    event.preventDefault();
    const items = this._items();
    const current = items.indexOf(document.activeElement as HTMLElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = current < 0 ? 0 : (current + step + items.length) % items.length;
    items[next]?.focus();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    // Outside the download menu: the header may hold other actions (ajfWidgetActions).
    const menu = this._el.nativeElement.querySelector('.ajf-export');
    if (this.menuOpen && !(menu ?? this._el.nativeElement).contains(event.target as Node)) {
      this.closeMenu(false);
    }
  }

  /**
   * Downloads the chart as a PNG, on a white background: the canvas itself is transparent,
   * which a picture viewer shows as black.
   */
  exportImage(): void {
    this.closeMenu();
    const canvas = this._el.nativeElement.querySelector('canvas');
    if (canvas == null) {
      return;
    }
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (ctx == null) {
      return;
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    const link = document.createElement('a');
    link.href = out.toDataURL('image/png');
    link.download = `${this._fileName()}.png`;
    link.click();
  }

  private _openMenu(): void {
    this.menuOpen = true;
    this._cdr.detectChanges();
    this._items()[0]?.focus();
  }

  private _trigger(): HTMLElement | null {
    return this._el.nativeElement.querySelector('.ajf-export > .ajf-export-btn[aria-haspopup]');
  }

  private _items(): HTMLElement[] {
    return Array.from(this._el.nativeElement.querySelectorAll<HTMLElement>('.ajf-export-item'));
  }

  /**
   * Export widget data in CSV format
   * @deprecated Use `AjfWidgetExport.export` with 'csv' parameter.
   * @breaking-change 13.0.0
   */
  exportCsv(): void {
    this.export('csv');
  }

  /**
   * Export widget data in Xlsx format
   * @deprecated Use `AjfWidgetExport.export` with 'xlsx' parameter.
   * @breaking-change 13.0.0
   */
  exportXlsx(): void {
    this.export('xlsx');
  }

  /**
   * Export all widgets data in Xlsx format, one per sheet
   */
  exportAll(): void {
    exportAllWidgets(this.widgets, AjfWidgetExport._iconsMap);
  }

  /**
   * Export widget data in CSV or Xlsx format
   */
  export(bookType: 'csv' | 'xlsx'): void {
    this.closeMenu();
    if (this.widgetType == null) {
      return;
    }
    // A sheet name is at most 31 characters long.
    const sheetName = this._buildTitle(this.widgetType).slice(0, 31);
    const sheets: {[sheet: string]: WorkSheet} = {};
    sheets[sheetName] = utils.aoa_to_sheet(
      buildXlsxData(this.widgetType, this.data, AjfWidgetExport._iconsMap),
    );
    const workBook: WorkBook = {Sheets: sheets, SheetNames: [sheetName]};
    writeFile(workBook, `${this._fileName()}.${bookType}`, {
      bookType,
      type: 'array',
    });
  }

  private _buildTitle(widgetType: AjfWidgetType): string {
    return `${AjfWidgetType[widgetType]} ${format(new Date(), `yyyy-MM-dd`)}`;
  }

  /** The widget title, as plain text fit for a file name, and the date. */
  private _fileName(): string {
    const date = format(new Date(), `yyyy-MM-dd`);
    // Parsed, not set as innerHTML: a parsed document runs no scripts and loads no images.
    const text = new DOMParser().parseFromString(this.title ?? '', 'text/html').body.textContent;
    const title = (text ?? '')
      .replace(/[\\/:*?"<>|\n\r\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
    const name = title || (this.widgetType != null ? AjfWidgetType[this.widgetType] : 'widget');
    return `${name} ${date}`;
  }
}
