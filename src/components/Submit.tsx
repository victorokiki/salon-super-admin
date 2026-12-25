'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

// A button that can't be pressed twice, and says it's working while the salon's site answers.
export default function Submit({ children, busy = 'Working…', className = 'btn' }: { children: ReactNode; busy?: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? busy : children}
    </button>
  );
}

export function SwitchButton({ on, label }: { on: boolean; label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="switch" type="submit" role="switch" aria-checked={pending ? !on : on} aria-label={label} disabled={pending}>
      <i />
    </button>
  );
}
