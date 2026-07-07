import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { StatItem } from '../../utils/member-stats.utils';

interface PieSlice extends StatItem {
  startAngle: number;
  endAngle: number;
  color: string;
  path: string;
}

@Component({
  selector: 'app-pie-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pie-chart.component.html',
  styleUrl: './pie-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PieChartComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) subtitle = '';
  @Input({ required: true }) items: StatItem[] = [];
  @Input() centerLabel = 'Members';
  @Input() legendPosition: 'side' | 'bottom' = 'side';
  @Input() palette: string[] = [
    '#d97706',
    '#f59e0b',
    '#fbbf24',
    '#fb923c',
    '#fdba74',
    '#c2410c',
    '#ea580c',
    '#f97316',
    '#facc15',
    '#b45309'
  ];

  readonly size = 280;
  readonly radius = 96;
  readonly cx = 140;
  readonly cy = 140;

  get layoutClass(): string {
    return this.legendPosition === 'bottom' ? 'pie-layout pie-layout--bottom' : 'pie-layout';
  }

  get total(): number {
    return this.items.reduce((sum, item) => sum + item.count, 0);
  }

  get slices(): PieSlice[] {
    if (!this.items.length || this.total === 0) {
      return [];
    }

    let angleCursor = -90;

    return this.items.map((item, index) => {
      const sweep = (item.count / this.total) * 360;
      const startAngle = angleCursor;
      const endAngle = angleCursor + sweep;
      const path = this.describeSlice(startAngle, endAngle);
      angleCursor = endAngle;

      return {
        ...item,
        startAngle,
        endAngle,
        color: this.palette[index % this.palette.length],
        path
      };
    });
  }

  private describeSlice(startAngle: number, endAngle: number): string {
    const start = this.polarToCartesian(startAngle);
    const end = this.polarToCartesian(endAngle);
    const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

    return [
      `M ${this.cx} ${this.cy}`,
      `L ${start.x} ${start.y}`,
      `A ${this.radius} ${this.radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`,
      'Z'
    ].join(' ');
  }

  private polarToCartesian(angle: number): { x: number; y: number } {
    const radians = ((angle - 90) * Math.PI) / 180;
    return {
      x: this.cx + this.radius * Math.cos(radians),
      y: this.cy + this.radius * Math.sin(radians)
    };
  }
}
