import type { ReactNode } from 'react';
import Nav, { TopBar } from '@/components/Nav';
import { listSalons } from '@/lib/salons';
import { requireLogin } from '@/lib/session';
import { statusOf } from '@/lib/words';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireLogin();
  const salons = (await listSalons()).map((salon) => ({ id: salon.id, name: salon.name, ...statusOf(salon) }));
  return (
    <div className="shell">
      <Nav salons={salons} email={user.email} />
      <div>
        <TopBar salons={salons} />
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
