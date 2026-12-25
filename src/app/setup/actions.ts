'use server';

import { createHash, timingSafeEqual } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { redirect } from 'next/navigation';
import { auth, MIN_PASSWORD } from '@/lib/auth';
import { db } from '@/lib/db';
import { loginExists } from '@/lib/session';

const digest = (text: string) => createHash('sha256').update(text).digest();

// Makes the one login. Works only while there isn't one, and only with the SETUP_CODE from the host.
export async function createLogin(_: string, form: FormData): Promise<string> {
  const text = (name: string) => String(form.get(name) ?? '');
  const code = process.env.SETUP_CODE ?? '';
  if (code.length < 32) return 'Set SETUP_CODE on the host first. It must be at least 32 characters.';
  if (!timingSafeEqual(digest(text('code').trim()), digest(code))) return 'That set-up code isn’t right.';
  const email = text('email').trim().toLowerCase();
  const password = text('password');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) return 'Check your email address.';
  if (password.length < MIN_PASSWORD || password.length > 128) return `Use a password of ${MIN_PASSWORD} to 128 characters.`;
  if (password !== text('again')) return 'The passwords don’t match.';

  // One at a time, so two people pressing the button together can't make two logins.
  const connection = await db().getConnection();
  try {
    const [locked] = await connection.query<RowDataPacket[]>("SELECT GET_LOCK('super-admin-setup', 5) AS ok");
    if (Number(locked[0].ok) !== 1) return 'Someone is already setting this up. Try again.';
    if (await loginExists()) redirect('/login');
    const { internalAdapter, password: hasher } = await auth().$context;
    const user = await internalAdapter.createUser({ email, name: 'Super Admin', emailVerified: true }, { method: 'email-password' });
    await internalAdapter.linkAccount({ userId: user.id, providerId: 'credential', accountId: user.id, password: await hasher.hash(password) });
  } finally {
    await connection.query("SELECT RELEASE_LOCK('super-admin-setup')").catch(() => undefined);
    connection.release();
  }
  redirect('/login?ready=1');
}
