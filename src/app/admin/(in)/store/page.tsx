import { redirect } from 'next/navigation';
import { StoreForm } from '@/components/admin/store-form';
import { currentStaff } from '@/server/auth';
import { shop } from '@/server/catalog';
import { cardsReady, env } from '@/server/env';
export const metadata = { title: 'Store settings' };
export default async function Store() {
  if ((await currentStaff())?.role !== 'owner') redirect('/admin');
  const { settings } = await shop();
  return (
    <>
      <h1>Store settings</h1>
      <StoreForm settings={settings} cards={cardsReady} mail={Boolean(env.SMTP_URL && env.MAIL_FROM)} />
    </>
  );
}
