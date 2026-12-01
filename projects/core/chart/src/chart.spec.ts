import {Component, ViewChild} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {ChartData} from 'chart.js';

import {AjfChartComponent} from './chart';
import {AjfChartModule} from './chart-module';

@Component({
  template: `
    <div style="--ajf-chart-1: rgb(1, 2, 3); width: 300px; height: 200px">
      <div>
        <ajf-chart chartType="bar" [data]="data" [options]="options"></ajf-chart>
      </div>
    </div>
  `,
  imports: [AjfChartModule],
})
class ChartHost {
  @ViewChild(AjfChartComponent) chart!: AjfChartComponent;
  options: any = {};
  data: ChartData = {
    labels: ['a', 'b'],
    datasets: [
      {
        data: [1, 2],
        backgroundColor: ['var(--ajf-chart-1, #000)', 'var(--ajf-chart-2, rgb(4, 5, 6))'],
        borderColor: '#ff0000',
      },
    ],
  };
}

describe('AjfChartComponent', () => {
  it('resolves CSS custom properties in dataset colours, for the canvas', async () => {
    TestBed.configureTestingModule({imports: [ChartHost]});
    const fixture = TestBed.createComponent(ChartHost);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();

    const dataset = (fixture.componentInstance.chart as any)._chart.data.datasets[0];
    // Set on an ancestor; absent, so the fallback; a plain colour left as it is. The bars are
    // sorted largest first (2, then 1), and each keeps its colour.
    expect(dataset.backgroundColor).toEqual(['rgb(4, 5, 6)', 'rgb(1, 2, 3)']);
    expect(dataset.borderColor).toBe('#ff0000');
    // The input is not rewritten.
    expect(fixture.componentInstance.data.datasets![0].backgroundColor).toEqual([
      'var(--ajf-chart-1, #000)',
      'var(--ajf-chart-2, rgb(4, 5, 6))',
    ]);
    fixture.nativeElement.remove();
  });

  it('draws new options and data on a chart already on screen', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({imports: [ChartHost]});
    const fixture = TestBed.createComponent(ChartHost);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();

    // New inputs, as a report evaluated again gives them: Chart.js has already marked the
    // drawn datasets with a `_meta` that points back to the chart.
    const component = fixture.componentInstance.chart;
    component.options = {legend: {display: false}};
    component.data = {labels: ['x', 'y'], datasets: [{data: [0.3, 2.05]}]};
    component.ngOnChanges({options: {} as any, data: {} as any});

    const chart = (component as any)._chart;
    expect(chart.data.datasets[0].data).toEqual([2.05, 0.3]);
    expect(chart.options.legend.display).toBe(false);
    fixture.nativeElement.remove();
  });

  /** Renders a bar chart with these options and data, and returns the Chart.js chart. */
  async function renderChart(options: any, data?: ChartData): Promise<any> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({imports: [ChartHost]});
    const fixture = TestBed.createComponent(ChartHost);
    fixture.componentInstance.options = options;
    if (data != null) {
      fixture.componentInstance.data = data;
    }
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    const chart = (fixture.componentInstance.chart as any)._chart;
    fixture.nativeElement.remove();
    return chart;
  }

  it('rounds the bars unless the chart sets a radius of 0', async () => {
    const ownDraw = (chart: any) =>
      Object.prototype.hasOwnProperty.call(chart.getDatasetMeta(0).data[0], 'draw');
    expect(ownDraw(await renderChart({}))).toBe(true);
    expect(ownDraw(await renderChart({elements: {rectangle: {borderRadius: 0}}}))).toBe(false);
  });

  it('starts the value axis at zero unless the chart sets it', async () => {
    const beginAtZero = (chart: any) => chart.options.scales.yAxes[0].ticks.beginAtZero;
    expect(beginAtZero(await renderChart({}))).toBe(true);
    const own = {scales: {yAxes: [{ticks: {beginAtZero: false}}]}};
    expect(beginAtZero(await renderChart(own))).toBe(false);
  });

  it('keeps the callbacks of the options', async () => {
    const label = () => 'custom';
    const chart = await renderChart({tooltips: {callbacks: {label}}});
    expect(chart.options.tooltips.callbacks.label).toBe(label);
  });

  it('gives the palette colours to the datasets that set none', async () => {
    const chart = await renderChart(
      {},
      {
        labels: ['a', 'b'],
        datasets: [{data: [1, 2]}, {data: [3, 4], backgroundColor: 'rgb(9, 9, 9)'}, {data: [5, 6]}],
      },
    );
    const colors = chart.data.datasets.map((ds: any) => ds.backgroundColor);
    // The first and third get palette colours 1 and 3 (fallbacks, the host sets no tokens);
    // the second keeps its own.
    expect(colors).toEqual(['rgb(1, 2, 3)', 'rgb(9, 9, 9)', 'rgb(145, 115, 170)']);
  });
});
