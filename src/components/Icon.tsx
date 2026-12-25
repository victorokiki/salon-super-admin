import type { LucideIcon } from 'lucide-react';

// One stroke and three sizes everywhere. The text beside an icon says what it means.
export default function Icon({ icon: Glyph, size = 18 }: { icon: LucideIcon; size?: 16 | 18 | 22 }) {
  return <Glyph className="icon" size={size} strokeWidth={1.75} absoluteStrokeWidth aria-hidden />;
}
