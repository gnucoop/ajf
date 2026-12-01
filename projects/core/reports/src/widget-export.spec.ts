import {ChangeDetectorRef, ElementRef} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {ChartData} from 'chart.js';
import * as XLSX from 'xlsx';

import {AjfTableCell} from '../../table';
import {AjfTranslocoModule} from '../../transloco';

import {AjfReportsModule, AjfWidgetExport} from './public_api';
import {AjfWidgetType} from './interface/widgets/widget-type';

describe('widget-export', () => {
  const widgetExport = new AjfWidgetExport(new ElementRef(document.createElement('div')), {
    markForCheck: () => {},
    detectChanges: () => {},
  } as unknown as ChangeDetectorRef);
  const dataChart: ChartData = {
    labels: ['January', 'February', 'March', 'April', 'May', 'June', 'July'],
    datasets: [
      {
        label: 'My First Dataset',
        data: [65000000, 59, 80, 81, 56, 55, 40],
        fill: false,
        borderColor: 'rgb(75, 192, 192)',
        lineTension: 0.1,
      },
    ],
  };

  const dataTableXlsx: AjfTableCell[][] = [
    [
      {value: {changingThisBreaksApplicationSecurity: 'a'}, colspan: 2},
      {value: {changingThisBreaksApplicationSecurity: 'c'}},
    ],
    [
      {value: {changingThisBreaksApplicationSecurity: 'd'}},
      {value: {changingThisBreaksApplicationSecurity: 'e'}},
      {value: {changingThisBreaksApplicationSecurity: 'f'}},
    ],
    [
      {value: {changingThisBreaksApplicationSecurity: 'g'}},
      {value: {changingThisBreaksApplicationSecurity: 'h'}},
      {value: {changingThisBreaksApplicationSecurity: 'i'}},
    ],
  ] as AjfTableCell[][];

  it('widget chart to xlsx data', () => {
    widgetExport.data = dataChart;
    widgetExport.widgetType = AjfWidgetType.Chart;
    const testSpy = vi.spyOn(XLSX.utils, 'aoa_to_sheet');
    widgetExport.export('csv');
    const toEqual: unknown[][] = [
      ['name', 'January', 'February', 'March', 'April', 'May', 'June', 'July'],
      ['My First Dataset', 65000000, 59, 80, 81, 56, 55, 40],
    ];
    expect(testSpy).toHaveBeenCalledWith(toEqual);
  });

  it('widget table to xlsx data', () => {
    widgetExport.data = dataTableXlsx;
    widgetExport.widgetType = AjfWidgetType.Table;
    const testSpy = vi.spyOn(XLSX.utils, 'aoa_to_sheet');
    widgetExport.export('csv');
    const toEqual: unknown[][] = [
      ['a', ' ', 'c'],
      ['d', 'e', 'f'],
      ['g', 'h', 'i'],
    ];
    expect(testSpy).toHaveBeenCalledWith(toEqual);
  });

  describe('header', () => {
    async function render(inputs: Partial<AjfWidgetExport>): Promise<HTMLElement> {
      TestBed.configureTestingModule({imports: [AjfReportsModule, AjfTranslocoModule.forRoot()]});
      const fixture = TestBed.createComponent(AjfWidgetExport);
      Object.assign(fixture.componentInstance, inputs);
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      await fixture.whenStable();
      document.body.appendChild(fixture.nativeElement);
      return fixture.nativeElement as HTMLElement;
    }

    it('shows the title, the subtitle and the download action', async () => {
      const el = await render({
        title: 'Age',
        subtitle: '3 answers · 1 missing',
        enable: true,
        widgetType: AjfWidgetType.Table,
      });
      expect(el.querySelector('.ajf-widget-title')!.textContent).toBe('Age');
      expect(el.querySelector('.ajf-widget-subtitle')!.textContent).toBe('3 answers · 1 missing');
      const trigger = el.querySelector<HTMLButtonElement>('.ajf-export-btn')!;
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      el.remove();
    });

    it('offers csv and xlsx, and png for a chart only', async () => {
      const formats = async (widgetType: AjfWidgetType) => {
        const el = await render({enable: true, widgetType});
        el.querySelector<HTMLButtonElement>('.ajf-export-btn')!.click();
        await new Promise(r => setTimeout(r));
        const exts = Array.from(el.querySelectorAll('.ajf-export-ext')).map(e => e.textContent);
        el.remove();
        TestBed.resetTestingModule();
        return exts;
      };
      expect(await formats(AjfWidgetType.Table)).toEqual(['.csv', '.xlsx']);
      expect(await formats(AjfWidgetType.Chart)).toEqual(['.csv', '.xlsx', '.png']);
    });

    it('renders no header for a widget with no title that cannot be downloaded', async () => {
      const el = await render({enable: false});
      expect(el.querySelector('.ajf-widget-header')).toBeNull();
      el.remove();
    });
  });
});
