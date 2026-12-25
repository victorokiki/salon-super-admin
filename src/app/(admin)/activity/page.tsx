import ActivityRows from '@/components/ActivityRows';
import Notice, { type Result } from '@/components/Notice';
import { listActivity } from '@/lib/activity';
import { requireLogin } from '@/lib/session';

export const metadata = { title: 'Activity' };

export default async function Activity({ searchParams }: { searchParams: Promise<Result> }) {
  await requireLogin();
  const [entries, result] = await Promise.all([listActivity(), searchParams]);
  return (
    <>
      <div>
        <h1>Activity</h1>
        <p className="soft">The last 100 changes. Most can be undone for 24 hours.</p>
      </div>
      <Notice result={result} path="/activity" />
      <div className="card">{entries.length ? <ActivityRows entries={entries} path="/activity" /> : <p className="row">Nothing yet.</p>}</div>
    </>
  );
}
