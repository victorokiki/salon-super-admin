import { ThemeAndLogOut } from '@/components/Nav';
import { ChangePassword, TwoStep } from '@/components/Security';
import { requireLogin } from '@/lib/session';

export const metadata = { title: 'Settings' };

export default async function Settings() {
  const user = await requireLogin();
  return (
    <>
      <div>
        <h1>Settings</h1>
        <p className="soft">Logged in as {user.email}</p>
      </div>
      <div className="two">
        <section className="card pad">
          <TwoStep enabled={Boolean((user as { twoFactorEnabled?: boolean | null }).twoFactorEnabled)} />
        </section>
        <section className="card pad">
          <ChangePassword />
        </section>
      </div>
      <div className="phone-only">
        <div className="card pad">
          <ThemeAndLogOut />
        </div>
      </div>
    </>
  );
}
