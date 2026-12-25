import type { Problem } from '@/lib/salon-api';

// Wording shared by the pages and the activity list. Safe in the browser.

const FEATURE_WORDS: Record<string, [string, string]> = {
  shop: ['Shop', 'Sell products online'],
  coupons: ['Coupons', 'Discount codes and the sale banner'],
  waitlist: ['Waitlist', 'Clients can wait for a full day'],
  reports: ['Reports', 'Money and bookings over time'],
  team: ['Team', 'Staff logins for the salon’s admin'],
};
// A feature added to the salon site later still shows, under its own name.
export const featureName = (feature: string) => FEATURE_WORDS[feature]?.[0] ?? feature.charAt(0).toUpperCase() + feature.slice(1);
export const featureNote = (feature: string) => FEATURE_WORDS[feature]?.[1] ?? '';

export const money = (cents: number) =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol' }).format(cents / 100);
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-CA')} ${n === 1 ? one : many}`;
export const when = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium', timeStyle: 'short', timeZone: process.env.TIME_ZONE || 'America/Vancouver' }).format(date);
export const day = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium', timeZone: process.env.TIME_ZONE || 'America/Vancouver' }).format(date);

type Shown = { connected: boolean; problem: Problem | ''; snapshot: { status: string } | null };
export const statusOf = (salon: Shown): { label: string; tone: 'good' | 'warn' | 'bad' | 'quiet' } => {
  if (!salon.connected) return { label: 'Not connected', tone: 'quiet' };
  if (salon.problem) return { label: 'Can’t reach', tone: 'bad' };
  return salon.snapshot?.status === 'suspended' ? { label: 'Paused', tone: 'warn' } : { label: 'Live', tone: 'good' };
};

// Which column of the board a salon sits in.
export const groupOf = (salon: Shown): 'live' | 'paused' | 'problem' | 'setup' =>
  !salon.connected ? 'setup' : salon.problem ? 'problem' : salon.snapshot?.status === 'suspended' ? 'paused' : 'live';
