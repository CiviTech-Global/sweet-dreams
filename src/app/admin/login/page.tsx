import { redirect } from 'next/navigation';
import { SignIn } from '@/components/admin/sign-in';
import { Logo } from '@/components/logo';
import { currentStaff } from '@/server/auth';
export const metadata = { title: 'Sign in' };
export default async function Login() {
  if (await currentStaff()) redirect('/admin');
  return (
    <main className="login">
      <Logo id="logo-login" />
      <h1>Staff sign-in</h1>
      <SignIn />
    </main>
  );
}
