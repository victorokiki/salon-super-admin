import { ArrowUpRight, CalendarDays, Store, Users, Wallet } from 'lucide-react';
import { notFound } from 'next/navigation';
import { changeAddress, checkConnection, pauseSalon, removeSalon, replaceKey, resumeSalon, setFeature } from '@/app/(admin)/actions';
import ActivityRows from '@/components/ActivityRows';
import Charts from '@/components/Charts';
import Confirm from '@/components/Confirm';
import CopyKey from '@/components/CopyKey';
import Icon from '@/components/Icon';
import Notice, { type Result } from '@/components/Notice';
import Stat from '@/components/Stat';
import Submit, { SwitchButton } from '@/components/Submit';
import { listActivity } from '@/lib/activity';
import { PROBLEMS, type Totals } from '@/lib/salon-api';
import { getSalon, pendingKey, refreshSalons, type Salon } from '@/lib/salons';
import { requireLogin } from '@/lib/session';
import { day, featureName, featureNote, money, statusOf, when } from '@/lib/words';

export const metadata = { title: 'Salon' };

const LINES: [string, (totals: Totals) => string][] = [
  ['Collected', (totals) => money(totals.collectedCents)],
  ['Appointments', (totals) => String(totals.appointments)],
  ['Completed', (totals) => String(totals.completed)],
  ['No-shows', (totals) => String(totals.noShows)],
  ['Cancelled', (totals) => String(totals.cancelled)],
  ['Clients', (totals) => String(totals.clients)],
  ['New clients', (totals) => String(totals.newClients)],
];

// The key to put on the salon's host, for a first connection or a replacement.
function KeySteps({ salon, value }: { salon: Salon; value: string | null }) {
  return (
    <section className="card pad" aria-labelledby="connect">
      <h2 id="connect">{salon.connected ? 'Finish replacing the key' : 'Connect this salon'}</h2>
      {salon.connected && <p className="soft">The old key keeps working until the new one does.</p>}
      {value ? (
        <ol className="steps">
          {!salon.connected && <li>Import db/platform.sql into the salon’s database.</li>}
          <li>
            <p>On the salon’s host, set PLATFORM_KEY to this key, then restart the site.</p>
            <CopyKey value={value} />
          </li>
          <li>
            <p>Come back and check it.</p>
            <form action={checkConnection.bind(null, salon.id)}>
              <Submit busy="Checking…">Check connection</Submit>
            </form>
          </li>
        </ol>
      ) : (
        <>
          <p className="bad">{PROBLEMS.locked}</p>
          <form action={replaceKey.bind(null, salon.id)}>
            <Submit>Make a new key</Submit>
          </form>
        </>
      )}
    </section>
  );
}

export default async function SalonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Result> }) {
  await requireLogin();
  const [{ id }, result] = await Promise.all([params, searchParams]);
  let salon = await getSalon(id);
  if (!salon) notFound();
  if (await refreshSalons([salon])) salon = (await getSalon(id)) ?? salon;
  const entries = await listActivity({ salonId: id, limit: 10 });
  const { snapshot } = salon;
  const path = `/salons/${id}`;
  const status = statusOf(salon);
  const paused = snapshot?.status === 'suspended';
  const setup = snapshot && [
    { label: 'Payments', text: snapshot.setup.livePayments ? 'Live' : 'Test mode', good: snapshot.setup.livePayments },
    { label: 'Email', text: snapshot.setup.email ? 'Set up' : 'Not set up', good: snapshot.setup.email },
    { label: 'Reminders', text: snapshot.setup.reminders ? 'Set up' : 'Not set up', good: snapshot.setup.reminders },
  ];
  const done = setup ? setup.filter((item) => item.good).length : 0;

  return (
    <>
      <Notice result={result} path={path} />
      {salon.connected && salon.problem && typeof result.problem !== 'string' && (
        <div className="card notice" role="status">
          <p>
            <span className="bad">{PROBLEMS[salon.problem]}</span> {salon.seenAt && `These are the numbers from ${when(salon.seenAt)}.`}
          </p>
        </div>
      )}

      {salon.newKeyLocked && <KeySteps salon={salon} value={pendingKey(salon)} />}

      <div className="salon">
        <div className="stack">
          <section className="card profile" aria-label="About this salon">
            <div className="banner" aria-hidden />
            <div className="pad">
              <span className="face">
                <Icon icon={Store} size={22} />
              </span>
              <div className="head">
                <div className="row-main">
                  <h1>{salon.name}</h1>
                  {snapshot && <p className="soft">{[snapshot.owner, snapshot.city].filter(Boolean).join(', ')}</p>}
                </div>
                <span className={`pill ${status.tone}`}>{status.label}</span>
              </div>
              <a className="btn btn-line" href={salon.url} target="_blank" rel="noopener noreferrer">
                Open site
                <Icon icon={ArrowUpRight} size={16} />
              </a>
              <dl className="facts">
                <div>
                  <dt>Added</dt>
                  <dd>{day(salon.createdAt)}</dd>
                </div>
                <div>
                  <dt>Site version</dt>
                  <dd>{snapshot?.version || 'Unknown'}</dd>
                </div>
              </dl>
            </div>
          </section>

          {salon.connected && setup && (
            <section className="card pad" aria-labelledby="setup">
              <div className="head">
                <h2 id="setup">Set-up</h2>
                <span className="soft">
                  {done} of {setup.length} done
                </span>
              </div>
              <div className="meter" aria-hidden>
                <i style={{ width: `${(done / setup.length) * 100}%` }} />
              </div>
              <ul className="rows inset">
                {setup.map((item) => (
                  <li key={item.label} className="row">
                    <span>{item.label}</span>
                    <span className={`pill ${item.good ? 'good' : 'warn'}`}>{item.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="stack">
          {salon.connected && snapshot && (
            <>
              <div className="stats">
                <Stat
                  icon={Wallet}
                  label="Collected this month"
                  value={money(snapshot.thisMonth.collectedCents)}
                  note={`${money(snapshot.lastMonth.collectedCents)} in all of last month`}
                />
                <Stat
                  icon={CalendarDays}
                  label="Appointments this month"
                  value={String(snapshot.thisMonth.appointments)}
                  note={`${snapshot.upcoming} still to come`}
                />
                <Stat icon={Users} label="Clients this month" value={String(snapshot.thisMonth.clients)} note={`${snapshot.thisMonth.newClients} new`} />
              </div>
              <Charts months={snapshot.history ?? []} />
              <div className="two">
                <section className="card pad" aria-labelledby="features">
                  <h2 id="features">Features</h2>
                  <ul className="rows inset">
                    {Object.entries(snapshot.features).map(([feature, on]) => (
                      <li key={feature} className="row">
                        <span className="row-main">
                          {featureName(feature)}
                          <span className="small soft">{featureNote(feature)}</span>
                        </span>
                        <form action={setFeature.bind(null, id, feature, !on)}>
                          <SwitchButton on={on} label={featureName(feature)} />
                        </form>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="card pad" aria-labelledby="pause">
                  <h2 id="pause">{paused ? 'This site is paused' : 'Pause this site'}</h2>
                  <p className="soft">
                    {paused
                      ? 'New clients can’t book online. Existing bookings still work.'
                      : 'Stops new online bookings and payments. Existing bookings, client logins and the owner’s admin keep working.'}
                  </p>
                  {paused && snapshot.note && <p>Your note to the owner: {snapshot.note}</p>}
                  <div className="actions">
                    {paused ? (
                      <form action={resumeSalon.bind(null, id)}>
                        <Submit busy="Reopening…">Reopen site</Submit>
                      </form>
                    ) : (
                      <Confirm
                        action={pauseSalon.bind(null, id)}
                        label="Pause site"
                        title={`Pause ${salon.name}?`}
                        text="Visitors will see that online booking is paused, within about 5 seconds."
                      >
                        <label className="field">
                          Note to the owner (optional)
                          <textarea name="note" rows={3} maxLength={500} placeholder="Please contact me about your plan." />
                          <small>Only shown in the salon’s admin.</small>
                        </label>
                      </Confirm>
                    )}
                  </div>
                </section>
              </div>
              <section className="card pad" aria-labelledby="totals">
                <h2 id="totals">All totals</h2>
                <div className="table">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">
                          <span className="sr">Total</span>
                        </th>
                        <th scope="col">This month</th>
                        <th scope="col">Last month</th>
                        <th scope="col">All time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {LINES.map(([label, show]) => (
                        <tr key={label}>
                          <th scope="row">{label}</th>
                          <td>{show(snapshot.thisMonth)}</td>
                          <td>{show(snapshot.lastMonth)}</td>
                          <td>{show(snapshot.allTime)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="small soft">Canadian dollars.</p>
              </section>
            </>
          )}

          <section className="card pad" aria-labelledby="connection">
            <h2 id="connection">Connection</h2>
            <form className="form" action={changeAddress.bind(null, id)}>
              <label className="field">
                Website address
                <input
                  name="url"
                  inputMode="url"
                  maxLength={250}
                  defaultValue={salon.url}
                  key={salon.url}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                />
              </label>
              <div className="actions">
                <Submit className="btn btn-line" busy="Saving…">
                  Save address
                </Submit>
              </div>
            </form>
            <div className="actions">
              {salon.connected && !salon.newKeyLocked && (
                <Confirm
                  action={replaceKey.bind(null, id)}
                  label="Replace key"
                  title="Replace the key?"
                  text="You’ll put a new key on the salon’s host. The old one works until then."
                  className="btn btn-line"
                />
              )}
              <Confirm
                action={removeSalon.bind(null, id)}
                label="Remove salon"
                title={`Remove ${salon.name}?`}
                text="It leaves your list. Its site, bookings and settings stay exactly as they are, and you can restore it."
              />
            </div>
          </section>

          {entries.length > 0 && (
            <section className="card pad" aria-labelledby="recent">
              <h2 id="recent">Recent activity</h2>
              <div className="inset">
                <ActivityRows entries={entries} path={path} />
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
