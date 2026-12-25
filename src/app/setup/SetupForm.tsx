'use client';

import { useActionState } from 'react';
import { createLogin } from '@/app/setup/actions';

export default function SetupForm() {
  const [error, action, busy] = useActionState(createLogin, '');
  return (
    <form className="form" action={action}>
      <label className="field">
        Set-up code
        <input type="password" name="code" autoComplete="off" required />
        <small>The SETUP_CODE you set on the host.</small>
      </label>
      <label className="field">
        Email
        <input type="email" name="email" autoComplete="username" maxLength={255} required />
      </label>
      <label className="field">
        Password
        <input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={128} required />
        <small>At least 12 characters.</small>
      </label>
      <label className="field">
        Password again
        <input type="password" name="again" autoComplete="new-password" minLength={12} maxLength={128} required />
      </label>
      {error && (
        <p className="bad" role="alert">
          {error}
        </p>
      )}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Creating…' : 'Create login'}
      </button>
    </form>
  );
}
