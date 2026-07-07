import { Member } from '../../models/member.model';

export interface StatItem {
  label: string;
  count: number;
  color?: string;
}

function normalizeLabel(value: string | null | undefined): string {
  const trimmed = (value ?? '').trim();
  return trimmed.length ? trimmed : 'Unassigned';
}

export function buildCounts(
  members: Member[],
  selector: (member: Member) => string | null | undefined
): StatItem[] {
  const counts = new Map<string, number>();

  for (const member of members) {
    const key = normalizeLabel(selector(member));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
