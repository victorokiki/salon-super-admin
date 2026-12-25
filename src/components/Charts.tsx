'use client';

import { useState } from 'react';
import { monthName } from '@/lib/months';
import type { Month } from '@/lib/salon-api';
import { money, plural } from '@/lib/words';

type Bar = { key: string; label: string; full: string; value: number };
type SalonBar = { id: string; name: string; collectedCents: number; appointments: number };

const MOST_SALONS = 6;

// Bars from zero, on one scale. Each shows its value on hover, tap or focus, and all of them in the table.
function Bars({ bars, show, wide = false, name }: { bars: Bar[]; show: (value: number) => string; wide?: boolean; name: string }) {
  const peak = Math.max(...bars.map((bar) => bar.value), 0);
  if (peak === 0) return <p className="soft">Nothing in this time yet.</p>;
  return (
    <div>
      <div className={wide ? 'plot plot-wide' : 'plot'}>
        {!wide && <span className="peak">{show(peak)}</span>}
        {bars.map((bar) => (
          <div key={bar.key} className="col" tabIndex={0} role="img" aria-label={`${bar.full}: ${show(bar.value)}`}>
            {wide && <b style={{ bottom: `${(bar.value / peak) * 88}%` }}>{show(bar.value)}</b>}
            <i style={{ height: `${(bar.value / peak) * (wide ? 88 : 100)}%` }} />
            <span className="tip">
              <strong>{show(bar.value)}</strong>
              {bar.full}
            </span>
          </div>
        ))}
      </div>
      <div className="axis" aria-hidden>
        {bars.map((bar) => (
          <span key={bar.key}>{bar.label}</span>
        ))}
      </div>
      <details className="as-table">
        <summary>Show as a table</summary>
        <table>
          <caption className="sr">{name}</caption>
          <tbody>
            {bars.map((bar) => (
              <tr key={bar.key}>
                <th scope="row">{bar.full}</th>
                <td>{show(bar.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

export default function Charts({ months, salons }: { months: Month[]; salons?: SalonBar[] }) {
  const [measure, setMeasure] = useState<'collectedCents' | 'appointments'>('collectedCents');
  const isMoney = measure === 'collectedCents';
  const show = (value: number) => (isMoney ? money(value) : plural(value, 'appointment'));
  const ranked = [...(salons ?? [])].sort((a, b) => b[measure] - a[measure]).slice(0, MOST_SALONS);
  // On the bars themselves the number is enough, because the title says what it counts.
  const showShort = (value: number) => (isMoney ? money(value) : value.toLocaleString('en-CA'));
  return (
    <>
      <div className="seg" role="group" aria-label="Show in the charts" style={{ justifySelf: 'start' }}>
        <button type="button" aria-pressed={isMoney} onClick={() => setMeasure('collectedCents')}>
          Money
        </button>
        <button type="button" aria-pressed={!isMoney} onClick={() => setMeasure('appointments')}>
          Appointments
        </button>
      </div>
      <div className={salons ? 'charts' : 'stack'}>
        <section className="card pad" aria-labelledby="by-month">
          <div>
            <h2 id="by-month">{isMoney ? 'Money collected' : 'Appointments'}</h2>
            <p className="soft small">Last 12 months</p>
          </div>
          {months.length ? (
            <Bars
              name="By month"
              show={show}
              bars={months.map((item) => ({ key: item.month, label: monthName(item.month), full: monthName(item.month, 'long'), value: item[measure] }))}
            />
          ) : (
            <p className="soft">This needs the newest version of the salon’s site.</p>
          )}
        </section>
        {salons && (
          <section className="card pad" aria-labelledby="by-salon">
            <div>
              <h2 id="by-salon">By salon</h2>
              <p className="soft small">
                {isMoney ? 'Collected' : 'Appointments'} this month{salons.length > MOST_SALONS && `, top ${MOST_SALONS}`}
              </p>
            </div>
            <Bars name="By salon" wide show={showShort} bars={ranked.map((salon) => ({ key: salon.id, label: salon.name, full: salon.name, value: salon[measure] }))} />
          </section>
        )}
      </div>
    </>
  );
}
