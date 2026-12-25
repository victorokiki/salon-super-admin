import { CircleCheck, type LucideIcon, Pause, Plug, Plus, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { restoreSalon } from '@/app/(admin)/actions';
import Icon from '@/components/Icon';
import { SearchSalons } from '@/components/Nav';
import Notice, { type Result } from '@/components/Notice';
import Submit from '@/components/Submit';
import { freshSalons, listSalons, type Salon } from '@/lib/salons';
import { requireLogin } from '@/lib/session';
import { groupOf, money, plural, when } from '@/lib/words';

export const metadata = { title: 'Salons' };

const LANES: { key: ReturnType<typeof groupOf>; label: string; icon: LucideIcon; tone: string; empty: string }[] = [
  { key: 'live', label: 'Live', icon: CircleCheck, tone: 'good', empty: 'No live salons' },
  { key: 'paused', label: 'Paused', icon: Pause, tone: 'warn', empty: 'None paused' },
  { key: 'problem', label: 'Can’t reach', icon: WifiOff, tone: 'bad', empty: 'All answering' },
  { key: 'setup', label: 'Not connected', icon: Plug, tone: 'quiet', empty: 'None waiting' },
];

function Tile({ salon }: { salon: Salon }) {
  const { snapshot } = salon;
  const setup = snapshot ? Object.values(snapshot.setup) : [];
  return (
    <Link className="tile" href={`/salons/${salon.id}`}>
      <span className="small soft">{snapshot?.city || salon.url.replace(/^https?:\/\//, '')}</span>
      <b>{salon.name}</b>
      {snapshot && salon.connected ? (
        <>
          <strong>{money(snapshot.thisMonth.collectedCents)}</strong>
          <span className="small soft">collected this month</span>
          <span className="tile-foot">
            <span>{plural(snapshot.upcoming, 'appointment')} to come</span>
            <span>{salon.problem && salon.seenAt ? `Seen ${when(salon.seenAt)}` : `${setup.filter(Boolean).length} of ${setup.length} set up`}</span>
          </span>
        </>
      ) : (
        <span className="tile-foot">Finish connecting it</span>
      )}
    </Link>
  );
}

export default async function Salons({ searchParams }: { searchParams: Promise<Result & { q?: string | string[] }> }) {
  await requireLogin();
  const [all, removed, result] = await Promise.all([freshSalons(), listSalons({ removed: true }), searchParams]);
  const q = typeof result.q === 'string' ? result.q.trim().slice(0, 120) : '';
  const matches = (salon: Salon) => [salon.name, salon.url, salon.snapshot?.city, salon.snapshot?.owner].some((text) => text?.toLowerCase().includes(q.toLowerCase()));
  const salons = q ? all.filter(matches) : all;
  return (
    <>
      <div>
        <h1>Salons</h1>
        <p className="soft">
          {q ? (
            <>
              {plural(salons.length, 'match', 'matches')} for “{q}”. <Link href="/salons">Show all</Link>
            </>
          ) : (
            'Open one to pause it, change its features or see its numbers.'
          )}
        </p>
      </div>
      <div className="phone-only">
        <SearchSalons />
      </div>
      <Notice result={result} path="/salons" />

      {!(q && salons.length === 0) && (
        <div className="board">
          {LANES.map((lane) => {
            const items = salons.filter((salon) => groupOf(salon) === lane.key);
            return (
              <section key={lane.key} className={items.length ? 'lane' : 'lane lane-empty'} aria-label={lane.label}>
                <h2>
                  <span className={lane.tone}>
                    <Icon icon={lane.icon} />
                  </span>
                  {lane.label}
                  <small>{items.length}</small>
                </h2>
                {items.map((salon) => (
                  <Tile key={salon.id} salon={salon} />
                ))}
                {items.length === 0 && lane.key !== 'setup' && <p className="dashed small">{lane.empty}</p>}
                {lane.key === 'setup' && (
                  <Link className="dashed" href="/salons/new">
                    <Icon icon={Plus} size={16} />
                    Add salon
                  </Link>
                )}
              </section>
            );
          })}
        </div>
      )}

      {removed.length > 0 && !q && (
        <section className="card pad" aria-labelledby="removed">
          <h2 id="removed">Removed salons</h2>
          <p className="soft small">Their sites still run as they were. Restore one to manage it again.</p>
          <ul className="rows inset">
            {removed.map((salon) => (
              <li key={salon.id} className="row">
                <span className="row-main">
                  {salon.name}
                  <span className="small soft">Removed {when(salon.removedAt!)}</span>
                </span>
                <form action={restoreSalon.bind(null, salon.id)}>
                  <Submit className="btn btn-line" busy="Restoring…">
                    Restore
                  </Submit>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
