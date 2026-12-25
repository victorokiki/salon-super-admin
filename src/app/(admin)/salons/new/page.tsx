import Link from 'next/link';
import { addSalon } from '@/app/(admin)/actions';
import Notice, { type Result } from '@/components/Notice';
import Submit from '@/components/Submit';
import { requireLogin } from '@/lib/session';

export const metadata = { title: 'Add a salon' };

export default async function NewSalon({ searchParams }: { searchParams: Promise<Result> }) {
  await requireLogin();
  return (
    <>
      <h1>Add a salon</h1>
      <Notice result={await searchParams} path="/salons" />
      <form className="card pad form" action={addSalon}>
        <label className="field">
          Salon name
          <input name="name" maxLength={120} placeholder="HairGlambyRuth" autoComplete="off" required />
        </label>
        <label className="field">
          Website address
          <input name="url" inputMode="url" maxLength={250} placeholder="https://www.example.com" autoComplete="off" autoCapitalize="none" spellCheck={false} required />
          <small>The salon’s site must already be online.</small>
        </label>
        <div className="actions">
          <Submit busy="Adding…">Add salon</Submit>
          <Link className="btn btn-line" href="/salons">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
