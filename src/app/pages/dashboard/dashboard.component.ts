import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MemberService } from '../../services/member.service';
import { BarListChartComponent } from '../../shared/components/bar-list-chart/bar-list-chart.component';
import { PieChartComponent } from '../../shared/components/pie-chart/pie-chart.component';
import { StatItem, buildCounts } from '../../shared/utils/member-stats.utils';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatCardModule, BarListChartComponent, PieChartComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent {
  private readonly memberService = inject(MemberService);
  readonly members = toSignal(this.memberService.getMembers(), { initialValue: [] });
  readonly bastiPalette = [
    '#b45309',
    '#d97706',
    '#f59e0b',
    '#fbbf24',
    '#fb923c',
    '#ea580c',
    '#0f766e',
    '#2563eb',
    '#7c3aed',
    '#be123c',
    '#15803d',
    '#0ea5e9',
    '#4f46e5'
  ];

  readonly totalMembers = computed(() => this.members().length);
  readonly bastiStats = computed(() => buildCounts(this.members(), (member) => member.basti));
  readonly gatNayakStats = computed(() => buildCounts(this.members(), (member) => member.gatNayakName));
  readonly uniformStats = computed<StatItem[]>(() => [
    {
      label: 'गणवेश है',
      count: this.members().filter((member) => member.havingUniform).length
    },
    {
      label: 'गणवेश नहीं है',
      count: this.members().filter((member) => !member.havingUniform).length
    }
  ]);
  readonly uniqueBastis = computed(() => this.bastiStats().length);
  readonly uniqueGatNayaks = computed(() => this.gatNayakStats().length);
}
