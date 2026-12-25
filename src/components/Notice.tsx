import { undo } from '@/app/(admin)/actions';
import Submit from '@/components/Submit';
import { getEntry } from '@/lib/activity';
import { PROBLEMS } from '@/lib/salon-api';

const OTHER: Record<string, string> = {
  gone: 'That salon isn’t in your list any more.',
  name: 'Give the salon a name, up to 120 characters.',
  address: 'Use the site’s full address, such as https://www.example.com.',
  taken: 'Another salon in your list already uses that address.',
  'old-key': 'The site still uses its old key. Put the new one on its host, restart it, then check again.',
  'too-late': 'That can’t be undone any more. Undo works once, within 24 hours.',
  'undo-failed': 'Couldn’t reach every salon to undo that. Try again when it’s back.',
};

export type Result = { done?: string | string[]; problem?: string | string[] };

// What the last action did, with Undo. The words come from the activity list, never from the address bar.
export default async function Notice({ result, path }: { result: Result; path: string }) {
  if (typeof result.problem === 'string') {
    const text = { ...PROBLEMS, ...OTHER }[result.problem];
    return text ? (
      <div className="card notice" role="alert">
        <p className="bad">{text}</p>
      </div>
    ) : null;
  }
  const entry = await getEntry(result.done);
  if (!entry) return null;
  return (
    <div className="card notice" role="status">
      <p>{entry.undoneAt ? `Undone: ${entry.summary}` : entry.summary}</p>
      {entry.canUndo && (
        <form action={undo.bind(null, entry.id, path)}>
          <Submit className="btn btn-line" busy="Undoing…">
            Undo
          </Submit>
        </form>
      )}
    </div>
  );
}
