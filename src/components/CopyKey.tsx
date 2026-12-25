'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import Icon from '@/components/Icon';

// The key stays hidden until asked for, so it isn't on screen in a screenshot by accident.
export default function CopyKey({ value }: { value: string }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Some browsers block copying, so show it to copy by hand.
      setShown(true);
    }
  };
  return (
    <div className="form">
      <code className="code">{shown ? value : '•'.repeat(32)}</code>
      <div className="actions">
        <button className="btn btn-line" type="button" onClick={copy}>
          <Icon icon={copied ? Check : Copy} size={16} />
          {copied ? 'Copied' : 'Copy key'}
        </button>
        <button className="btn btn-line" type="button" onClick={() => setShown((value) => !value)}>
          {shown ? 'Hide' : 'Show'}
        </button>
      </div>
      <span className="sr" aria-live="polite">
        {copied ? 'Key copied' : ''}
      </span>
    </div>
  );
}
