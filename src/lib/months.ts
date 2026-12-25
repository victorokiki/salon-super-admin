import type { Month, Snapshot } from '@/lib/salon-api';

// The last 12 months with every salon added together. Salons on an older version send none.
export function addMonths(snapshots: Snapshot[]): Month[] {
  const months = new Map<string, Month>();
  for (const item of snapshots.flatMap((snapshot) => snapshot.history ?? [])) {
    const sum = months.get(item.month) ?? { month: item.month, collectedCents: 0, appointments: 0 };
    months.set(item.month, { ...sum, collectedCents: sum.collectedCents + item.collectedCents, appointments: sum.appointments + item.appointments });
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month)).slice(-12);
}

export const monthName = (month: string, style: 'short' | 'long' = 'short') =>
  new Intl.DateTimeFormat('en-CA', { month: style, ...(style === 'long' && { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(`${month}-15T00:00:00Z`));
