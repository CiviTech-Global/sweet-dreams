import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignOut } from '@/components/admin/sign-in';
import { Logo } from '@/components/logo';
import { currentStaff } from '@/server/auth';
export default async function Inside({ children }: { children: React.ReactNode }) {
  const u = await currentStaff();
  if (!u) redirect('/admin/login');
  return (
    <>
      <header className="admin-top">
        <Link href="/admin" className="home">
          <Logo id="logo-admin" />
        </Link>
        <nav aria-label="Administration">
          <Link href="/admin/orders">Orders</Link>
          <Link href="/admin/inquiries">Custom requests</Link>
          <Link href="/admin/products">Products</Link>
          {u.role === 'owner' && (
            <>
              <Link href="/admin/collections">Collections</Link>
              <Link href="/admin/store">Store</Link>
              <Link href="/admin/team">Team</Link>
            </>
          )}
          <Link href="/admin/messages">Messages</Link>
          <Link href="/">View site</Link>
        </nav>
        <span className="row small">
          {u.name}, {u.role} <SignOut />
        </span>
      </header>
      <main className="admin-main">{children}</main>
    </>
  );
}
