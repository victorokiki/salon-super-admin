import { redirect } from 'next/navigation';
import SetupForm from '@/app/setup/SetupForm';
import { loginExists } from '@/lib/session';

export const metadata = { title: 'Set up' };

export default async function Setup() {
  if (await loginExists()) redirect('/login');
  return (
    <main className="door">
      <div>
        <h1>Create your login</h1>
        <p className="soft">There’s only one, and this page closes once it’s made.</p>
      </div>
      <SetupForm />
    </main>
  );
}
