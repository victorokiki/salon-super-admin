'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { claim, record, type Undo, unclaim } from '@/lib/activity';
import { auth } from '@/lib/auth';
import type { Change } from '@/lib/salon-api';
import * as store from '@/lib/salons';
import { requireLogin } from '@/lib/session';
import { featureName, plural } from '@/lib/words';

// Every action checks the login itself, records what it did, and goes back to a page that shows the result.

const NOTE_LENGTH = 500;
const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();

function show(path: string, result: { done?: string; problem?: string }): never {
  revalidatePath('/', 'layout');
  redirect(`${path}?${new URLSearchParams(result as Record<string, string>)}`);
}

const knownPath = (path: unknown) =>
  typeof path === 'string' && (['/', '/salons', '/features', '/activity'].includes(path) || /^\/salons\/[0-9a-f-]{36}$/.test(path)) ? path : '/';

async function mustFind(id: string) {
  const salon = await store.getSalon(id);
  if (!salon) show('/salons', { problem: 'gone' });
  return salon;
}

// Puts back only what was changed, so an undo doesn't disturb anything changed since.
function reverse(change: Change, before: store.Applied['before']): Change {
  return {
    ...(change.status && { status: before!.status }),
    ...(change.note !== undefined && { note: before!.note }),
    ...(change.features && { features: Object.fromEntries(Object.keys(change.features).map((name) => [name, before!.features[name] ?? true])) }),
  };
}

async function change(id: string, wanted: Change, summary: (name: string) => string) {
  const salon = await mustFind(id);
  const [result] = await store.applyChange([{ salon, change: wanted }]);
  if (result.problem) show(`/salons/${id}`, { problem: result.problem });
  const done = await record(summary(salon.name), id, { type: 'settings', changes: [{ salonId: id, change: reverse(wanted, result.before) }] });
  show(`/salons/${id}`, { done });
}

export async function addSalon(form: FormData) {
  await requireLogin();
  const name = text(form, 'name');
  const url = store.cleanUrl(form.get('url'));
  if (!name || name.length > 120) show('/salons/new', { problem: 'name' });
  if (!url) show('/salons/new', { problem: 'address' });
  if (await store.urlTaken(url)) show('/salons/new', { problem: 'taken' });
  const id = await store.addSalon(name, url);
  show(`/salons/${id}`, { done: await record(`Added ${name}`, id, { type: 'added', salonId: id }) });
}

export async function checkConnection(id: string) {
  await requireLogin();
  const salon = await mustFind(id);
  const problem = await store.checkSalon(salon);
  if (problem) show(`/salons/${id}`, { problem });
  if (!salon.newKeyLocked) show(`/salons/${id}`, {});
  const after = await mustFind(id);
  // Still waiting: the old key answered, so the new one isn't on the host yet.
  if (after.newKeyLocked) show(`/salons/${id}`, { problem: 'old-key' });
  show(`/salons/${id}`, { done: await record(salon.connected ? `Replaced the key for ${after.name}` : `Connected ${after.name}`, id) });
}

export async function refreshAll(path: string) {
  await requireLogin();
  await store.refreshSalons(await store.listSalons(), { force: true });
  show(knownPath(path), {});
}

export async function pauseSalon(id: string, form: FormData) {
  await requireLogin();
  await change(id, { status: 'suspended', note: text(form, 'note').slice(0, NOTE_LENGTH) }, (name) => `Paused ${name}`);
}

export async function resumeSalon(id: string) {
  await requireLogin();
  await change(id, { status: 'active', note: '' }, (name) => `Reopened ${name}`);
}

export async function setFeature(id: string, feature: string, on: boolean) {
  await requireLogin();
  await change(id, { features: { [feature]: on === true } }, (name) => `Turned ${on ? 'on' : 'off'} ${featureName(feature)} for ${name}`);
}

export async function setFeatureForAll(feature: string, on: boolean) {
  await requireLogin();
  const salons = (await store.listSalons()).filter((salon) => salon.connected && salon.snapshot && feature in salon.snapshot.features && salon.snapshot.features[feature] !== on);
  if (salons.length === 0) show('/features', {});
  const wanted: Change = { features: { [feature]: on === true } };
  const results = await store.applyChange(salons.map((salon) => ({ salon, change: wanted })));
  const worked = results.filter((result) => !result.problem);
  const failed = results.filter((result) => result.problem).map((result) => result.salon.name);
  const undo: Undo | null = worked.length
    ? { type: 'settings', changes: worked.map((result) => ({ salonId: result.salon.id, change: reverse(wanted, result.before) })) }
    : null;
  const summary = [
    worked.length > 0 && `Turned ${on ? 'on' : 'off'} ${featureName(feature)} for ${plural(worked.length, 'salon')}.`,
    failed.length > 0 && `Couldn’t change ${failed.join(', ')}.`,
  ];
  show('/features', { done: await record(summary.filter(Boolean).join(' '), null, undo) });
}

export async function changeAddress(id: string, form: FormData) {
  await requireLogin();
  const salon = await mustFind(id);
  const url = store.cleanUrl(form.get('url'));
  if (!url) show(`/salons/${id}`, { problem: 'address' });
  if (url === salon.url) show(`/salons/${id}`, {});
  if (await store.urlTaken(url, id)) show(`/salons/${id}`, { problem: 'taken' });
  await store.setUrl(id, url);
  show(`/salons/${id}`, { done: await record(`Changed the address of ${salon.name} to ${url}`, id, { type: 'address', salonId: id, url: salon.url }) });
}

export async function replaceKey(id: string) {
  await requireLogin();
  const salon = await mustFind(id);
  await store.makeNewKey(id);
  show(`/salons/${id}`, { done: await record(`Made a new key for ${salon.name}`, id, salon.connected ? { type: 'new-key', salonId: id } : null) });
}

export async function removeSalon(id: string) {
  await requireLogin();
  const salon = await mustFind(id);
  await store.setRemoved(id, true);
  show('/salons', { done: await record(`Removed ${salon.name}`, id, { type: 'removed', salonId: id }) });
}

export async function restoreSalon(id: string) {
  await requireLogin();
  const salon = await store.getSalon(id, { removed: true });
  if (!salon) show('/salons', { problem: 'gone' });
  if (await store.urlTaken(salon.url)) show('/salons', { problem: 'taken' });
  await store.setRemoved(id, false);
  show('/salons', { done: await record(`Restored ${salon.name}`, id, { type: 'restored', salonId: id }) });
}

export async function undo(id: string, path: string) {
  await requireLogin();
  const back = knownPath(path);
  const entry = await claim(id);
  if (!entry?.undo) show(back, { problem: 'too-late' });
  const action = entry.undo;
  try {
    if (action.type === 'settings') {
      const targets = [];
      for (const item of action.changes) {
        const salon = await store.getSalon(item.salonId);
        if (salon) targets.push({ salon, change: item.change });
      }
      if (targets.length === 0) {
        await unclaim(id);
        show(back, { problem: 'gone' });
      }
      const failed = (await store.applyChange(targets)).filter((result) => result.problem).map((result) => result.salon.id);
      if (failed.length) {
        await unclaim(id, { type: 'settings', changes: action.changes.filter((item) => failed.includes(item.salonId)) });
        show(back, { problem: 'undo-failed' });
      }
    } else if (action.type === 'address') {
      if (await store.urlTaken(action.url, action.salonId)) {
        await unclaim(id);
        show(back, { problem: 'taken' });
      }
      await store.setUrl(action.salonId, action.url);
    } else if (action.type === 'removed') {
      const salon = await store.getSalon(action.salonId, { removed: true });
      if (salon && (await store.urlTaken(salon.url))) {
        await unclaim(id);
        show(back, { problem: 'taken' });
      }
      await store.setRemoved(action.salonId, false);
    } else if (action.type === 'new-key') {
      await store.dropNewKey(action.salonId);
    } else {
      await store.setRemoved(action.salonId, true);
    }
  } catch (error) {
    // A redirect is how `show` leaves; anything else means the undo didn't happen.
    if (!(error && typeof error === 'object' && 'digest' in error)) await unclaim(id).catch(() => undefined);
    throw error;
  }
  // The salon's own page is gone once adding it is undone.
  show(action.type === 'added' ? '/salons' : back, { done: id });
}

export async function logOut() {
  await auth().api.signOut({ headers: await headers() });
  redirect('/login');
}
