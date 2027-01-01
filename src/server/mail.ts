import 'server-only';
import { brand } from '@/content/brand';
import { env } from './env';
import { log } from './log';

/** Sends a plain email when SMTP is configured. Returns whether it really went, so pages never claim an email that was not sent. */
export async function send(to: string | undefined, subject: string, text: string): Promise<boolean> {
  if (!env.SMTP_URL || !env.MAIL_FROM || !to) return false;
  try {
    const { createTransport } = await import('nodemailer');
    await createTransport(env.SMTP_URL).sendMail({
      from: env.MAIL_FROM,
      to,
      subject: subject.replace(/[\r\n]+/g, ' '),
      text: `${text}\n\n${brand.name}\n${env.SITE_URL}`,
    });
    return true;
  } catch (e) {
    log.error('mail_failed', e, { subject });
    return false;
  }
}
export const toStaff = (subject: string, text: string) => send(env.STAFF_EMAIL, subject, text);
