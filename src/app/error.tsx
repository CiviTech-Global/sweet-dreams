'use client';
import Link from 'next/link';
export default function Oops({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="lost">
      <h1>Something fell on the floor</h1>
      <p className="lead">This page could not be loaded. Nothing you did was lost.</p>
      <div className="row">
        <button className="btn" onClick={reset}>
          Try again
        </button>
        <Link className="link" href="/">
          Back to the shop
        </Link>
      </div>
    </main>
  );
}
