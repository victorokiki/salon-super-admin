'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { authClient } from '@/lib/auth-client';

const wrong = (status?: number) => (status === 429 ? 'Too many tries. Wait a minute, then try again.' : 'That didn’t work. Check your password and try again.');
const value = (form: FormData, name: string) => String(form.get(name) ?? '');

function useForm(run: (form: FormData, element: HTMLFormElement) => Promise<string | void>) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      setError((await run(new FormData(element), element)) || '');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return { error, busy, onSubmit };
}

const Fail = ({ text }: { text: string }) =>
  text ? (
    <p className="bad" role="alert">
      {text}
    </p>
  ) : null;

export function LoginForm() {
  const router = useRouter();
  const { error, busy, onSubmit } = useForm(async (form) => {
    const { data, error: failed } = await authClient.signIn.email({ email: value(form, 'email'), password: value(form, 'password') });
    if (failed) return failed.status === 429 ? 'Too many tries. Wait 15 minutes.' : 'That email or password isn’t right.';
    // With two-step login on, the client sends you to the code page instead.
    if (!(data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) router.replace('/');
  });
  return (
    <form className="form" onSubmit={onSubmit}>
      <label className="field">
        Email
        <input type="email" name="email" autoComplete="username" required />
      </label>
      <label className="field">
        Password
        <input type="password" name="password" autoComplete="current-password" required />
      </label>
      <Fail text={error} />
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  );
}

export function TwoStepForm() {
  const router = useRouter();
  const [backup, setBackup] = useState(false);
  const { error, busy, onSubmit } = useForm(async (form) => {
    const code = value(form, 'code').replace(/\s/g, '');
    const { error: failed } = backup ? await authClient.twoFactor.verifyBackupCode({ code }) : await authClient.twoFactor.verifyTotp({ code });
    if (failed) return failed.status === 429 ? wrong(429) : 'That code isn’t right. If you waited a while, log in again.';
    router.replace('/');
  });
  return (
    <form className="form" onSubmit={onSubmit}>
      <label className="field">
        {backup ? 'Backup code' : 'Code from your authenticator app'}
        <input key={String(backup)} name="code" inputMode={backup ? 'text' : 'numeric'} autoComplete="one-time-code" maxLength={24} autoFocus required />
      </label>
      <Fail text={error} />
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Checking…' : 'Log in'}
      </button>
      <button className="textlink" type="button" onClick={() => setBackup((on) => !on)}>
        {backup ? 'Use the app code' : 'Use a backup code'}
      </button>
    </form>
  );
}

export function ChangePassword() {
  const [done, setDone] = useState(false);
  const { error, busy, onSubmit } = useForm(async (form, element) => {
    setDone(false);
    if (value(form, 'password') !== value(form, 'again')) return 'The new passwords don’t match.';
    const { error: failed } = await authClient.changePassword({
      currentPassword: value(form, 'current'),
      newPassword: value(form, 'password'),
      revokeOtherSessions: true,
    });
    if (failed) return wrong(failed.status);
    element.reset();
    setDone(true);
  });
  return (
    <form className="form" onSubmit={onSubmit}>
      <h2>Change password</h2>
      <label className="field">
        Current password
        <input type="password" name="current" autoComplete="current-password" required />
      </label>
      <label className="field">
        New password
        <input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={128} required />
        <small>At least 12 characters.</small>
      </label>
      <label className="field">
        New password again
        <input type="password" name="again" autoComplete="new-password" minLength={12} maxLength={128} required />
      </label>
      <Fail text={error} />
      {done && <p role="status">Password changed. Other devices were logged out.</p>}
      <div className="actions">
        <button className="btn btn-line" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Change password'}
        </button>
      </div>
    </form>
  );
}

export function TwoStep({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [setup, setSetup] = useState<{ uri: string; codes: string[] } | null>(null);
  const start = useForm(async (form) => {
    const password = value(form, 'password');
    if (enabled) {
      const { error } = await authClient.twoFactor.disable({ password });
      if (error) return wrong(error.status);
      return router.refresh();
    }
    const { data, error } = await authClient.twoFactor.enable({ password });
    if (error || !data || !('totpURI' in data)) return wrong(error?.status);
    setSetup({ uri: data.totpURI, codes: data.backupCodes });
  });
  const confirm = useForm(async (form) => {
    const { error } = await authClient.twoFactor.verifyTotp({ code: value(form, 'code').replace(/\s/g, '') });
    if (error) return error.status === 429 ? wrong(429) : 'That code isn’t right. Use the newest one in your app.';
    setSetup(null);
    router.refresh();
  });
  const secret = setup ? (new URL(setup.uri).searchParams.get('secret') ?? '') : '';

  return (
    <div className="form">
      <h2>Two-step login</h2>
      <p>{enabled ? 'On. Logging in needs a code from your authenticator app.' : 'Off. Adds a code from an authenticator app when you log in.'}</p>
      {setup ? (
        <>
          <ol className="steps">
            <li>
              <p>
                On this phone, <a href={setup.uri}>open your authenticator app</a>. On a computer, add an account in the app with this key.
              </p>
              <code className="code">{secret.match(/.{1,4}/g)?.join(' ')}</code>
            </li>
            <li>
              <p>Save these backup codes somewhere safe. Each works once if you lose your phone.</p>
              <code className="code">{setup.codes.join('  ')}</code>
            </li>
          </ol>
          <form className="form" onSubmit={confirm.onSubmit}>
            <label className="field">
              Code the app shows now
              <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
            </label>
            <Fail text={confirm.error} />
            <div className="actions">
              <button className="btn" type="submit" disabled={confirm.busy}>
                {confirm.busy ? 'Checking…' : 'Turn on'}
              </button>
              <button className="btn btn-line" type="button" onClick={() => setSetup(null)}>
                Cancel
              </button>
            </div>
          </form>
        </>
      ) : (
        <form key={String(enabled)} className="form" onSubmit={start.onSubmit}>
          <label className="field">
            Your password
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          <Fail text={start.error} />
          <div className="actions">
            <button className={enabled ? 'btn btn-danger' : 'btn'} type="submit" disabled={start.busy}>
              {start.busy ? 'Checking…' : enabled ? 'Turn off' : 'Set up'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
