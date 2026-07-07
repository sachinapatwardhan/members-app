import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { StatItem } from '../../utils/member-stats.utils';

@Component({
  selector: 'app-bar-list-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './bar-list-chart.component.html',
  styleUrl: './bar-list-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BarListChartComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) subtitle = '';
  @Input({ required: true }) items: StatItem[] = [];
  @Input() accent = '#d97706';

  get maxCount(): number {
    return Math.max(1, ...this.items.map((item) => item.count));
  }
}
