import {Component, ViewChild} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {ChartData} from 'chart.js';

import {AjfChartComponent} from './chart';
import {AjfChartModule} from './chart-module';

@Component({
  template: `
    <div style="--ajf-chart-1: rgb(1, 2, 3); width: 300px; height: 200px">
      <div>
        <ajf-chart chartType="bar" [data]="data"></ajf-chart>
      </div>
    </div>
  `,
  imports: [AjfChartModule],
})
class ChartHost {
  @ViewChild(AjfChartComponent) chart!: AjfChartComponent;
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
    // Set on an ancestor; absent, so the fallback; a plain colour left as it is.
    expect(dataset.backgroundColor).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
    expect(dataset.borderColor).toBe('#ff0000');
    // The input is not rewritten.
    expect(fixture.componentInstance.data.datasets![0].backgroundColor).toEqual([
      'var(--ajf-chart-1, #000)',
      'var(--ajf-chart-2, rgb(4, 5, 6))',
    ]);
    fixture.nativeElement.remove();
  });
});
