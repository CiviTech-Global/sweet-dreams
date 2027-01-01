import Link from 'next/link';
import { Mark } from '@/components/logo';
export default function NotFound() {
  return (
    <main className="lost">
      <Mark id="lost" size={110} />
      <h1>This shelf is empty</h1>
      <p className="lead">The page you wanted has moved, or has been eaten.</p>
      <div className="row">
        <Link className="btn" href="/">
          Back to the shop
        </Link>
        <Link className="link" href="/menu">
          See the menu
        </Link>
      </div>
    </main>
  );
}
