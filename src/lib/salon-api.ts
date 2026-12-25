// Server only. The one place that talks to a salon's site. See "The super admin connection" in the
// salon project's README. The key goes only to the address you saved, and never follows a redirect.

export type Totals = {
  collectedCents: number;
  appointments: number;
  completed: number;
  noShows: number;
  cancelled: number;
  clients: number;
  newClients: number;
};
export type Month = { month: string; collectedCents: number; appointments: number };
export type Snapshot = {
  salonName: string;
  owner: string;
  city: string;
  version: string;
  status: 'active' | 'suspended';
  note: string;
  features: Record<string, boolean>;
  upcoming: number;
  thisMonth: Totals;
  lastMonth: Totals;
  allTime: Totals;
  // The last 12 months, oldest first. Empty when the salon's site is older than this.
  history?: Month[];
  setup: { livePayments: boolean; email: boolean; reminders: boolean };
};
export type Settings = Pick<Snapshot, 'status' | 'note' | 'features'>;
export type Change = { status?: Snapshot['status']; note?: string; features?: Record<string, boolean> };

export const PROBLEMS = {
  offline: 'The site didn’t answer.',
  moved: 'That address sends visitors somewhere else. Use the salon’s main address, with or without www.',
  missing: 'The site answered, but its connection isn’t set up. Check PLATFORM_KEY on its host, then restart it.',
  key: 'The site refused the key. Check that PLATFORM_KEY on its host matches.',
  database: 'The site is up, but its database didn’t answer. Check that db/platform.sql was imported.',
  strange: 'The site sent an answer this version doesn’t understand.',
  locked: 'The saved key can’t be opened, because ENCRYPTION_KEY changed. Make a new key.',
} as const;
export type Problem = keyof typeof PROBLEMS;
type Answer<T> = { ok: true; data: T } | { ok: false; problem: Problem };

const TIMEOUT_MS = 6000;
const MAX_ANSWER = 100_000;

type Raw = Record<string, unknown>;
const object = (value: unknown): Raw => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : {});
const text = (value: unknown, max = 200) => (typeof value === 'string' ? value.slice(0, max) : '');
const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 0);
const totals = (value: unknown): Totals => {
  const raw = object(value);
  return {
    collectedCents: count(raw.collectedCents),
    appointments: count(raw.appointments),
    completed: count(raw.completed),
    noShows: count(raw.noShows),
    cancelled: count(raw.cancelled),
    clients: count(raw.clients),
    newClients: count(raw.newClients),
  };
};

const months = (value: unknown): Month[] =>
  (Array.isArray(value) ? value : [])
    .slice(-12)
    .map(object)
    .filter((item) => /^\d{4}-\d{2}$/.test(text(item.month)))
    .map((item) => ({ month: text(item.month), collectedCents: count(item.collectedCents), appointments: count(item.appointments) }));

function toSettings(raw: Raw): Settings | null {
  if (raw.status !== 'active' && raw.status !== 'suspended') return null;
  const features = Object.entries(object(raw.features)).filter(([name, on]) => /^[a-z][a-zA-Z-]{0,29}$/.test(name) && typeof on === 'boolean');
  return { status: raw.status, note: text(raw.note, 500), features: Object.fromEntries(features.slice(0, 50)) as Record<string, boolean> };
}

async function call(url: string, key: string, change?: Change): Promise<Answer<Raw>> {
  let response: Response;
  let body: string;
  try {
    response = await fetch(`${url}/api/platform/`, {
      method: change ? 'PATCH' : 'GET',
      headers: { Authorization: `Bearer ${key}`, ...(change ? { 'Content-Type': 'application/json' } : {}) },
      body: change && JSON.stringify(change),
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (Number(response.headers.get('content-length') ?? 0) > MAX_ANSWER) return { ok: false, problem: 'strange' };
    body = await response.text();
  } catch {
    return { ok: false, problem: 'offline' };
  }
  if (response.status >= 300 && response.status < 400) return { ok: false, problem: 'moved' };
  if (response.status === 401 || response.status === 403) return { ok: false, problem: 'key' };
  if (response.status === 404) return { ok: false, problem: 'missing' };
  if (response.status === 503) return { ok: false, problem: 'database' };
  if (response.status >= 500) return { ok: false, problem: 'offline' };
  if (!response.ok || body.length > MAX_ANSWER) return { ok: false, problem: 'strange' };
  try {
    return { ok: true, data: object(JSON.parse(body)) };
  } catch {
    return { ok: false, problem: 'strange' };
  }
}

export async function readSalon(url: string, key: string): Promise<Answer<Snapshot>> {
  const answer = await call(url, key);
  if (!answer.ok) return answer;
  const settings = toSettings(answer.data);
  const salon = object(answer.data.salon);
  if (!settings || !text(salon.name)) return { ok: false, problem: 'strange' };
  const sums = object(answer.data.totals);
  const setup = object(answer.data.setup);
  return {
    ok: true,
    data: {
      ...settings,
      salonName: text(salon.name, 120),
      owner: text(salon.owner, 120),
      city: text(salon.city, 120),
      version: text(answer.data.version, 30),
      upcoming: count(sums.upcomingAppointments),
      thisMonth: totals(sums.thisMonth),
      lastMonth: totals(sums.lastMonth),
      allTime: totals(sums.allTime),
      history: months(answer.data.history),
      setup: { livePayments: setup.livePayments === true, email: setup.email === true, reminders: setup.reminders === true },
    },
  };
}

// The salon answers with its settings now and from just before, which is what Undo puts back.
export async function changeSalon(url: string, key: string, change: Change): Promise<Answer<{ now: Settings; before: Settings }>> {
  const answer = await call(url, key, change);
  if (!answer.ok) return answer;
  const now = toSettings(answer.data);
  const before = toSettings(object(answer.data.previous));
  return now && before ? { ok: true, data: { now, before } } : { ok: false, problem: 'strange' };
}
