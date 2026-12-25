'use client';

import { type ReactNode, useRef } from 'react';
import Submit from '@/components/Submit';

// A button that asks first, for anything a salon or its clients would notice.
export default function Confirm({
  action,
  label,
  title,
  text,
  confirmLabel = label,
  className = 'btn btn-danger',
  children,
}: {
  action: (form: FormData) => Promise<void>;
  label: string;
  title: string;
  text: string;
  confirmLabel?: string;
  className?: string;
  children?: ReactNode;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const close = () => sheet.current?.close();
  return (
    <>
      <button className={className} type="button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={sheet}
        className="sheet"
        aria-label={title}
        onClick={(event) => {
          if (event.target === sheet.current) close();
        }}
      >
        <form
          className="form"
          action={async (form) => {
            await action(form);
            close();
          }}
        >
          <h2>{title}</h2>
          <p className="soft">{text}</p>
          {children}
          <div className="actions">
            <button className="btn btn-line" type="button" onClick={close}>
              Cancel
            </button>
            <Submit className="btn btn-danger">{confirmLabel}</Submit>
          </div>
        </form>
      </dialog>
    </>
  );
}
