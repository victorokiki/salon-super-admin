import { CalendarDays, ChevronRight, CircleCheck, CreditCard, type LucideIcon, Mail, Pause, Plug, ShieldCheck, Store, Wallet, WifiOff } from 'lucide-react';
import Link from 'next/link';
import ActivityRows from '@/components/ActivityRows';
import Charts from '@/components/Charts';
import Icon from '@/components/Icon';
import Notice, { type Result } from '@/components/Notice';
import Stat from '@/components/Stat';
import { listActivity } from '@/lib/activity';
import { addMonths } from '@/lib/months';
import { freshSalons, type Salon } from '@/lib/salons';
import { requireLogin } from '@/lib/session';
import { groupOf, money, plural, when } from '@/lib/words';

export const metadata = { title: 'Dashboard' };

type Item = { key: string; href: string; icon: LucideIcon; tone: string; title: string; text: string };

function attention(salon: Salon): Item[] {
  const href = `/salons/${salon.id}`;
  const item = (icon: LucideIcon, tone: string, text: string): Item => ({ key: `${salon.id}-${text}`, href, icon, tone, title: salon.name, text });
  if (!salon.connected) return [item(Plug, 'quiet', 'Finish connecting it')];
  return [
    ...(salon.problem ? [item(WifiOff, 'bad', salon.seenAt ? `Not answering since ${when(salon.seenAt)}` : 'Not answering')] : []),
    ...(salon.snapshot?.status === 'suspended' ? [item(Pause, 'warn', 'Paused, so clients can’t book')] : []),
    ...(salon.snapshot && !salon.snapshot.setup.livePayments ? [item(CreditCard, 'warn', 'Payments are in test mode')] : []),
    ...(salon.snapshot && !salon.snapshot.setup.email ? [item(Mail, 'warn', 'Email isn’t set up')] : []),
  ];
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<Result> }) {
  const user = await requireLogin();
  const [salons, entries, result] = await Promise.all([freshSalons(), listActivity({ limit: 6 }), searchParams]);
  const reporting = salons.filter((salon) => salon.connected && salon.snapshot);
  const snapshots = reporting.map((salon) => salon.snapshot!);
  const sum = (pick: (snapshot: (typeof snapshots)[number]) => number) => snapshots.reduce((total, snapshot) => total + pick(snapshot), 0);
  const months = addMonths(snapshots);
  const late = reporting.filter((salon) => salon.problem);
  const groups = { live: 0, paused: 0, problem: 0, setup: 0 };
  for (const salon of salons) groups[groupOf(salon)] += 1;
  const split = [
    { label: 'live', count: groups.live, tone: 'good' },
    { label: 'paused', count: groups.paused, tone: 'warn' },
    { label: 'can’t reach', count: groups.problem, tone: 'bad' },
    { label: 'not connected', count: groups.setup, tone: 'quiet' },
  ].filter((part) => part.count > 0);
  const todo: Item[] = [
    ...((user as { twoFactorEnabled?: boolean | null }).twoFactorEnabled
      ? []
      : [{ key: 'two-step', href: '/settings', icon: ShieldCheck, tone: 'warn', title: 'Turn on two-step login', text: 'This login controls every salon' }]),
    ...salons.flatMap(attention),
  ];

  return (
    <>
      <div>
        <h1>Overview</h1>
        <p className="soft">All your salons together, in Canadian dollars</p>
      </div>
      <Notice result={result} path="/" />

      {salons.length === 0 ? (
        <div className="card pad">
          <h2>No salons yet</h2>
          <p className="soft">Add a salon to see its totals, pause its site and choose its features.</p>
        </div>
      ) : (
        <>
          <div className="stats">
            <Stat
              icon={Wallet}
              label="Collected this month"
              value={money(sum((s) => s.thisMonth.collectedCents))}
              note={`${money(sum((s) => s.lastMonth.collectedCents))} in all of last month`}
              trend={months.map((item) => item.collectedCents)}
            />
            <Stat
              icon={CalendarDays}
              label="Appointments this month"
              value={sum((s) => s.thisMonth.appointments).toLocaleString('en-CA')}
              note={`${sum((s) => s.lastMonth.appointments).toLocaleString('en-CA')} last month, ${sum((s) => s.upcoming).toLocaleString('en-CA')} still to come`}
              trend={months.map((item) => item.appointments)}
            />
            <Stat icon={Store} label="Live salons" value={String(groups.live)} note={`of ${plural(salons.length, 'salon')}`}>
              <div className="split" aria-hidden>
                {split.map((part) => (
                  <i key={part.label} className={part.tone} style={{ flex: part.count }} />
                ))}
              </div>
              <div className="legend">
                {split.map((part) => (
                  <span key={part.label}>
                    <i className={`dot ${part.tone}`} />
                    {part.count} {part.label}
                  </span>
                ))}
              </div>
            </Stat>
          </div>
          {late.length > 0 && <p className="small soft">Totals include the last known numbers for {late.map((salon) => salon.name).join(', ')}.</p>}
          {reporting.length > 0 && (
            <Charts
              months={months}
              salons={reporting.map((salon) => ({
                id: salon.id,
                name: salon.name,
                collectedCents: salon.snapshot!.thisMonth.collectedCents,
                appointments: salon.snapshot!.thisMonth.appointments,
              }))}
            />
          )}
        </>
      )}

      <div className="charts">
        <section className="card" aria-labelledby="recent">
          <div className="row">
            <h2 id="recent">Recent activity</h2>
            <Link href="/activity">View all</Link>
          </div>
          {entries.length ? <ActivityRows entries={entries} path="/" /> : <p className="row soft">Nothing yet.</p>}
        </section>
        <section className="card" aria-labelledby="todo">
          <div className="row">
            <h2 id="todo">Needs attention</h2>
            {todo.length > 0 && <span className="soft">{todo.length}</span>}
          </div>
          {todo.length ? (
            <ul className="rows">
              {todo.map((item) => (
                <li key={item.key}>
                  <Link className="row row-link" href={item.href}>
                    <span className="with-tick">
                      <span className={`tick ${item.tone}`}>
                        <Icon icon={item.icon} />
                      </span>
                      <span className="row-main">
                        <b>{item.title}</b>
                        <span className="small soft">{item.text}</span>
                      </span>
                      <Icon icon={ChevronRight} size={16} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="row soft">
              <span className="with-tick">
                <Icon icon={CircleCheck} />
                Everything is set up and answering.
              </span>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
