import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import Icon from '@/components/Icon';

// A number with what it compares to, and the shape of the last 12 months under it.
export default function Stat({ icon, label, value, note, trend, children }: { icon: LucideIcon; label: string; value: string; note: string; trend?: number[]; children?: ReactNode }) {
  const peak = Math.max(...(trend ?? []), 0);
  return (
    <section className="card stat">
      <h2>
        <Icon icon={icon} />
        {label}
      </h2>
      <strong>{value}</strong>
      <span className="small soft">{note}</span>
      {peak > 0 && (
        <div className="mini" aria-hidden>
          {trend!.map((item, index) => (
            <i key={index} style={{ height: `${(item / peak) * 100}%` }} />
          ))}
        </div>
      )}
      {children}
    </section>
  );
}
