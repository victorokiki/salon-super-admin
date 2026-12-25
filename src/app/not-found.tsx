import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="door">
      <h1>This page doesn’t exist</h1>
      <Link className="btn" href="/">
        See your salons
      </Link>
    </main>
  );
}
