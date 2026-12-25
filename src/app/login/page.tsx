import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/Security';
import { currentUser, loginExists } from '@/lib/session';

export const metadata = { title: 'Log in' };

export default async function Login({ searchParams }: { searchParams: Promise<{ ready?: string }> }) {
  if (!(await loginExists())) redirect('/setup');
  if (await currentUser()) redirect('/');
  const { ready } = await searchParams;
  return (
    <main className="door">
      <div>
        <p className="soft">Super Admin</p>
        <h1>Log in</h1>
      </div>
      {ready && <p role="status">Your login is ready.</p>}
      <LoginForm />
    </main>
  );
}
