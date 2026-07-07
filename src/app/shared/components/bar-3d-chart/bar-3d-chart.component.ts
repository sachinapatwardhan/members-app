import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { StatItem } from '../../utils/member-stats.utils';

@Component({
  selector: 'app-bar-3d-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './bar-3d-chart.component.html',
  styleUrl: './bar-3d-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Bar3dChartComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) subtitle = '';
  @Input({ required: true }) items: StatItem[] = [];
  @Input() accent = '#d97706';

  readonly chartWidth = 760;
  readonly padding = 24;
  readonly labelAreaWidth = 190;
  readonly barStartX = 210;
  readonly barEndX = 724;
  readonly rowHeight = 42;
  readonly rowGap = 14;

  get maxCount(): number {
    return Math.max(1, ...this.items.map((item) => item.count));
  }

  get svgHeight(): number {
    return Math.max(
      120,
      this.padding * 2 + this.items.length * this.rowHeight + Math.max(0, this.items.length - 1) * this.rowGap
    );
  }

  get gridLines(): number[] {
    return [0.25, 0.5, 0.75, 1];
  }

  gridLineX(position: number): number {
    return this.barStartX + (this.barEndX - this.barStartX) * position;
  }

  rowCenter(index: number): number {
    return this.padding + this.rowHeight / 2 + index * (this.rowHeight + this.rowGap);
  }

  barWidth(count: number): number {
    const available = this.barEndX - this.barStartX;
    return Math.max(8, Math.round((Math.max(0, count) / this.maxCount) * available));
  }

  barColor(index: number): string {
    const variants = [this.accent, '#f59e0b', '#fb923c', '#fbbf24', '#d97706', '#c2410c'];
    return variants[index % variants.length];
  }

  axisLabel(index: number): number {
    return this.rowCenter(index) + 5;
  }

  countLabelX(count: number): number {
    return this.barStartX + this.barWidth(count) + 10;
  }
}
