import { randomUUID } from 'node:crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { db } from '@/lib/db';
import type { Change } from '@/lib/salon-api';

// Server only. A record of everything done here. Entries that can be undone carry what puts them back.

export type Undo =
  | { type: 'settings'; changes: { salonId: string; change: Change }[] }
  | { type: 'removed' | 'restored' | 'added' | 'new-key'; salonId: string }
  | { type: 'address'; salonId: string; url: string };
export type Entry = { id: string; salonId: string | null; summary: string; undo: Undo | null; undoneAt: Date | null; createdAt: Date; canUndo: boolean };

const UNDO_HOURS = 24;
const ID = /^[0-9a-f-]{36}$/;
const undoSince = () => new Date(Date.now() - UNDO_HOURS * 3_600_000);

const toEntry = (row: RowDataPacket) => {
  const undo = row.undoData ? (JSON.parse(row.undoData) as Undo) : null;
  return { ...row, undo, canUndo: Boolean(undo) && !row.undoneAt && row.createdAt > undoSince() } as unknown as Entry;
};

export async function record(summary: string, salonId: string | null, undo: Undo | null = null) {
  const id = randomUUID();
  await db().query('INSERT INTO activity (id, salonId, summary, undoData, createdAt) VALUES (?, ?, ?, ?, ?)', [
    id,
    salonId,
    summary.slice(0, 500),
    undo && JSON.stringify(undo),
    new Date(),
  ]);
  return id;
}

export async function getEntry(id: unknown) {
  if (typeof id !== 'string' || !ID.test(id)) return null;
  const [rows] = await db().query<RowDataPacket[]>('SELECT * FROM activity WHERE id = ?', [id]);
  return rows[0] ? toEntry(rows[0]) : null;
}

export async function listActivity({ salonId, limit = 100 }: { salonId?: string; limit?: number } = {}) {
  const [rows] = await db().query<RowDataPacket[]>(
    `SELECT * FROM activity ${salonId ? 'WHERE salonId = ?' : ''} ORDER BY createdAt DESC LIMIT ?`,
    salonId ? [salonId, limit] : [limit],
  );
  return rows.map(toEntry);
}

// Claims an entry, so pressing Undo twice can't undo twice. Give it back with `unclaim` if the undo fails.
export async function claim(id: unknown) {
  if (typeof id !== 'string' || !ID.test(id)) return null;
  const [result] = await db().query<ResultSetHeader>('UPDATE activity SET undoneAt = ? WHERE id = ? AND undoneAt IS NULL AND undoData IS NOT NULL AND createdAt > ?', [
    new Date(),
    id,
    undoSince(),
  ]);
  return result.affectedRows === 1 ? getEntry(id) : null;
}
// With `left`, only what still needs undoing stays, for when some salons couldn't be reached.
export const unclaim = (id: string, left?: Undo) =>
  db().query(`UPDATE activity SET undoneAt = NULL${left ? ', undoData = ?' : ''} WHERE id = ?`, left ? [JSON.stringify(left), id] : [id]);
