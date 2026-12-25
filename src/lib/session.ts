import type { RowDataPacket } from 'mysql2/promise';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export async function currentUser() {
  const session = await auth().api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

// Every page and every action behind the login calls this itself. The layout alone isn't a lock.
export async function requireLogin() {
  const user = await currentUser();
  if (!user) redirect('/login');
  return user;
}

export async function loginExists() {
  const [rows] = await db().query<RowDataPacket[]>('SELECT 1 FROM user LIMIT 1');
  return rows.length > 0;
}
