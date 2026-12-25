import { setFeatureForAll } from '@/app/(admin)/actions';
import Confirm from '@/components/Confirm';
import Notice, { type Result } from '@/components/Notice';
import Submit from '@/components/Submit';
import { freshSalons } from '@/lib/salons';
import { requireLogin } from '@/lib/session';
import { featureName, featureNote, plural } from '@/lib/words';

export const metadata = { title: 'Features' };

export default async function Features({ searchParams }: { searchParams: Promise<Result> }) {
  await requireLogin();
  const [salons, result] = await Promise.all([freshSalons(), searchParams]);
  const connected = salons.filter((salon) => salon.connected && salon.snapshot);
  const features = [...new Set(connected.flatMap((salon) => Object.keys(salon.snapshot!.features)))];
  return (
    <>
      <div>
        <h1>Features</h1>
        <p className="soft">Change a feature for every salon at once. To change one salon, open it.</p>
      </div>
      <Notice result={result} path="/features" />
      {features.length === 0 ? (
        <div className="card pad">
          <p>Connect a salon first.</p>
        </div>
      ) : (
        <ul className="card rows">
          {features.map((feature) => {
            const having = connected.filter((salon) => feature in salon.snapshot!.features);
            const on = having.filter((salon) => salon.snapshot!.features[feature]);
            const off = having.filter((salon) => !salon.snapshot!.features[feature]);
            const name = featureName(feature);
            return (
              <li key={feature} className="row">
                <div className="row-main">
                  <b>{name}</b>
                  <span className="small soft">{featureNote(feature)}</span>
                  <span className="small">
                    On for {on.length} of {plural(having.length, 'salon')}
                    {off.length > 0 && off.length < having.length && `. Off for ${off.map((salon) => salon.name).join(', ')}`}
                  </span>
                </div>
                <div className="actions">
                  {off.length > 0 && (
                    <form action={setFeatureForAll.bind(null, feature, true)}>
                      <Submit className="btn btn-line">Turn on for all</Submit>
                    </form>
                  )}
                  {on.length > 0 && (
                    <Confirm
                      action={setFeatureForAll.bind(null, feature, false)}
                      label="Turn off for all"
                      title={`Turn off ${name} for ${plural(on.length, 'salon')}?`}
                      text="It disappears from their sites. Nothing is deleted, and turning it on brings it back."
                      className="btn btn-line"
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
