import { undo } from '@/app/(admin)/actions';
import Submit from '@/components/Submit';
import type { Entry } from '@/lib/activity';
import { when } from '@/lib/words';

export default function ActivityRows({ entries, path }: { entries: Entry[]; path: string }) {
  return (
    <ul className="rows">
      {entries.map((entry) => (
        <li key={entry.id} className="row">
          <div className="row-main">
            <span>{entry.summary}</span>
            <span className="small soft">
              {when(entry.createdAt)}
              {entry.undoneAt && ' · Undone'}
            </span>
          </div>
          {entry.canUndo && (
            <form action={undo.bind(null, entry.id, path)}>
              <Submit className="btn btn-line" busy="Undoing…">
                Undo
              </Submit>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}
