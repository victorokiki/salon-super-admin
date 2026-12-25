'use client';

import { CircleUser, History, LayoutDashboard, LogOut, Moon, Plus, RefreshCw, Search, Settings2, ShieldCheck, Store, Sun, ToggleRight } from 'lucide-react';
import Form from 'next/form';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { logOut, refreshAll } from '@/app/(admin)/actions';
import Icon from '@/components/Icon';
import Submit from '@/components/Submit';
import { toggleTheme } from '@/lib/theme';

const LINKS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/salons', label: 'Salons', icon: Store },
  { href: '/features', label: 'Features', icon: ToggleRight },
  { href: '/activity', label: 'Activity', icon: History },
  { href: '/settings', label: 'Settings', icon: Settings2 },
];
export type SideSalon = { id: string; name: string; label: string; tone: string };

export function Brand() {
  return (
    <Link className="brand" href="/">
      <Icon icon={ShieldCheck} size={22} />
      Super Admin
    </Link>
  );
}

export function ThemeAndLogOut() {
  return (
    <>
      <button className="side-link" type="button" onClick={toggleTheme}>
        <span className="to-light">
          <Icon icon={Sun} />
        </span>
        <span className="to-dark">
          <Icon icon={Moon} />
        </span>
        <span className="to-light">White mode</span>
        <span className="to-dark">Dark mode</span>
      </button>
      <form action={logOut}>
        <button className="side-link" type="submit">
          <Icon icon={LogOut} />
          Log out
        </button>
      </form>
    </>
  );
}

export function SearchSalons({ shortcut = false }: { shortcut?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!shortcut) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut]);
  return (
    <Form className="search" action="/salons" role="search">
      <Icon icon={Search} size={16} />
      <input ref={input} type="search" name="q" placeholder="Search salons" aria-label="Search salons" maxLength={120} autoComplete="off" />
      {shortcut && <kbd aria-hidden>Ctrl K</kbd>}
    </Form>
  );
}

export default function Nav({ salons, email }: { salons: SideSalon[]; email: string }) {
  const path = usePathname();
  const current = (href: string) => ((href === '/' ? path === '/' : path.startsWith(href)) ? 'page' : undefined);
  return (
    <>
      <nav className="side" aria-label="Main">
        <Brand />
        {LINKS.map((link) => (
          <Link key={link.href} className="side-link" href={link.href} aria-current={link.href === '/salons' && path !== '/salons' ? undefined : current(link.href)}>
            <Icon icon={link.icon} />
            {link.label}
          </Link>
        ))}
        {salons.length > 0 && <p className="side-label">Your salons</p>}
        {salons.map((salon) => (
          <Link key={salon.id} className="side-link" href={`/salons/${salon.id}`} aria-current={current(`/salons/${salon.id}`)}>
            <Icon icon={Store} />
            <span>{salon.name}</span>
            <i className={`dot ${salon.tone}`} role="img" aria-label={salon.label} title={salon.label} />
          </Link>
        ))}
        <div className="side-end">
          <ThemeAndLogOut />
          <div className="me">
            <Icon icon={CircleUser} size={22} />
            <span>{email}</span>
          </div>
        </div>
      </nav>
      <nav className="tabs" aria-label="Main">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} aria-current={current(link.href)}>
            <Icon icon={link.icon} size={22} />
            {link.label}
          </Link>
        ))}
      </nav>
    </>
  );
}

export function TopBar({ salons }: { salons: SideSalon[] }) {
  const path = usePathname();
  const salon = salons.find((item) => path === `/salons/${item.id}`);
  const here = salon?.name ?? (path === '/salons/new' ? 'Add a salon' : null);
  const section = LINKS.find((link) => link.href !== '/' && path.startsWith(link.href)) ?? LINKS[0];
  return (
    <header className="top">
      <Brand />
      <div className="crumbs">
        {here ? (
          <>
            <Link href="/salons">Salons</Link>
            <span aria-hidden>/</span>
            <b>{here}</b>
          </>
        ) : (
          <b>{section.label}</b>
        )}
      </div>
      <SearchSalons shortcut />
      <div className="actions">
        <form action={refreshAll.bind(null, path)}>
          <Submit className="btn btn-line" busy={<Busy />}>
            <Icon icon={RefreshCw} size={16} />
            <span className="wide">Refresh</span>
            <span className="phone-only">
              <span className="sr">Refresh</span>
            </span>
          </Submit>
        </form>
        <Link className="btn" href="/salons/new">
          <Icon icon={Plus} size={16} />
          Add salon
        </Link>
      </div>
    </header>
  );
}

const Busy = () => (
  <>
    <Icon icon={RefreshCw} size={16} />
    <span className="wide">Checking…</span>
  </>
);
