'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="door">
      <h1>Something went wrong</h1>
      <p className="soft">Nothing on your salons’ sites was changed by this page. Try again.</p>
      <button className="btn" type="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
