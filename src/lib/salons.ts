import { randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { db } from '@/lib/db';
import { lock, newSalonKey, unlock } from '@/lib/lock';
import { type Change, changeSalon, type Problem, readSalon, type Settings, type Snapshot } from '@/lib/salon-api';

// Server only. The list of salons, and the last answer from each.

type Row = {
  id: string;
  name: string;
  url: string;
  keyLocked: string | null;
  newKeyLocked: string | null;
  seenAt: Date | null;
  checkedAt: Date | null;
  problem: Problem | '';
  createdAt: Date;
  removedAt: Date | null;
};
export type Salon = Row & { snapshot: Snapshot | null; connected: boolean };

const FRESH_MS = 60_000;
// A salon that didn't answer is tried again sooner, so its recovery shows quickly.
const RETRY_MS = 10_000;
const AT_ONCE = 8;
const ID = /^[0-9a-f-]{36}$/;

function toSalon(row: RowDataPacket): Salon {
  let snapshot: Snapshot | null = null;
  try {
    snapshot = row.snapshot ? JSON.parse(row.snapshot) : null;
  } catch {
    // Read again on the next check.
  }
  return { ...(row as unknown as Row), snapshot, connected: Boolean(row.keyLocked) };
}

export async function getSalon(id: unknown, { removed = false } = {}): Promise<Salon | null> {
  if (typeof id !== 'string' || !ID.test(id)) return null;
  const [rows] = await db().query<RowDataPacket[]>(`SELECT * FROM salon WHERE id = ? AND removedAt IS ${removed ? 'NOT NULL' : 'NULL'}`, [id]);
  return rows[0] ? toSalon(rows[0]) : null;
}

export async function listSalons({ removed = false } = {}) {
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT * FROM salon WHERE removedAt IS ${removed ? 'NOT NULL ORDER BY removedAt DESC' : 'NULL ORDER BY name'}`,
  );
  return rows.map(toSalon);
}

// The address as it's saved: https only, except for a site being tested on this computer.
export function cleanUrl(raw: unknown) {
  const typed = String(raw ?? '').trim();
  try {
    const url = new URL(/^[a-z]+:\/\//i.test(typed) ? typed : `https://${typed}`);
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return null;
    if (url.username || url.password || (!local && !url.hostname.includes('.'))) return null;
    return url.origin.length <= 255 ? url.origin : null;
  } catch {
    return null;
  }
}

export async function urlTaken(url: string, exceptId = '') {
  const [rows] = await db().query<RowDataPacket[]>('SELECT 1 FROM salon WHERE url = ? AND id <> ? AND removedAt IS NULL', [url, exceptId]);
  return rows.length > 0;
}

export async function addSalon(name: string, url: string) {
  const id = randomUUID();
  await db().query('INSERT INTO salon (id, name, url, newKeyLocked, createdAt) VALUES (?, ?, ?, ?, ?)', [id, name, url, lock(newSalonKey(), id), new Date()]);
  return id;
}

export const setUrl = (id: string, url: string) => db().query("UPDATE salon SET url = ?, checkedAt = NULL WHERE id = ?", [url, id]);
export const setRemoved = (id: string, removed: boolean) => db().query('UPDATE salon SET removedAt = ? WHERE id = ?', [removed ? new Date() : null, id]);
export const makeNewKey = (id: string) => db().query('UPDATE salon SET newKeyLocked = ? WHERE id = ?', [lock(newSalonKey(), id), id]);
export const dropNewKey = (id: string) => db().query('UPDATE salon SET newKeyLocked = NULL WHERE id = ? AND keyLocked IS NOT NULL', [id]);
export const pendingKey = (salon: Salon) => unlock(salon.newKeyLocked, salon.id);

const saveProblem = (id: string, problem: Problem) => db().query('UPDATE salon SET problem = ?, checkedAt = ? WHERE id = ?', [problem, new Date(), id]);

// Asks the salon for its settings and totals. A new key that works takes over from the old one.
export async function checkSalon(salon: Salon): Promise<Problem | null> {
  const waiting = unlock(salon.newKeyLocked, salon.id);
  const current = unlock(salon.keyLocked, salon.id);
  let problem: Problem = 'locked';
  for (const [key, isNew] of [[waiting, true], [current, false]] as const) {
    if (!key) continue;
    const answer = await readSalon(salon.url, key);
    if (answer.ok) {
      const now = new Date();
      await db().query(
        `UPDATE salon SET snapshot = ?, name = ?, seenAt = ?, checkedAt = ?, problem = ''${isNew ? ', keyLocked = newKeyLocked, newKeyLocked = NULL' : ''} WHERE id = ? AND url = ?`,
        [JSON.stringify(answer.data), answer.data.salonName, now, now, salon.id, salon.url],
      );
      return null;
    }
    problem = answer.problem;
    // A refusal is worth trying the other key for. Anything else would only fail again.
    if (problem !== 'key') break;
  }
  await saveProblem(salon.id, problem);
  return problem;
}

async function eachSalon<T>(salons: Salon[], run: (salon: Salon) => Promise<T>) {
  const results: T[] = new Array(salons.length);
  let next = 0;
  const worker = async () => {
    while (next < salons.length) {
      const index = next++;
      results[index] = await run(salons[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, salons.length) }, worker));
  return results;
}

// Brings connected salons up to date before a page shows them, at most once a minute each.
// Salons still being set up are only checked when you press Check connection.
export async function refreshSalons(salons: Salon[], { force = false } = {}) {
  const due = salons.filter((salon) => salon.connected && (force || !salon.checkedAt || Date.now() - salon.checkedAt.getTime() > (salon.problem ? RETRY_MS : FRESH_MS)));
  await eachSalon(due, checkSalon);
  return due.length;
}

export async function freshSalons() {
  const salons = await listSalons();
  return (await refreshSalons(salons)) ? listSalons() : salons;
}

export type Applied = { salon: Salon; problem?: Problem; before?: Settings };

// Sends one change to each salon. Those that can't be reached are reported, not skipped quietly.
export function applyChange(targets: { salon: Salon; change: Change }[]): Promise<Applied[]> {
  const changes = new Map(targets.map(({ salon, change }) => [salon.id, change]));
  return eachSalon(
    targets.map(({ salon }) => salon),
    async (salon): Promise<Applied> => {
      const key = unlock(salon.keyLocked, salon.id);
      if (!key) return { salon, problem: salon.keyLocked ? 'locked' : 'missing' };
      const answer = await changeSalon(salon.url, key, changes.get(salon.id)!);
      if (!answer.ok) {
        await saveProblem(salon.id, answer.problem);
        return { salon, problem: answer.problem };
      }
      if (salon.snapshot) {
        const now = new Date();
        await db().query("UPDATE salon SET snapshot = ?, seenAt = ?, checkedAt = ?, problem = '' WHERE id = ?", [
          JSON.stringify({ ...salon.snapshot, ...answer.data.now }),
          now,
          now,
          salon.id,
        ]);
      }
      return { salon, before: answer.data.before };
    },
  );
}
