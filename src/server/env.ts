import 'server-only';
import { z } from 'zod';

const blank = (v: unknown) => (v === '' ? undefined : v);
const flag = z.preprocess(blank, z.enum(['true', 'false']).default('false')).transform((v) => v === 'true');
const text = z.preprocess(blank, z.string().optional());

/** Every environment variable the server reads, checked once. Secrets never reach client code: this module is server-only. */
export const env = z
  .object({
    NODE_ENV: z.string().default('development'),
    DATABASE_URL: text,
    ALLOW_EMBEDDED_DB: flag,
    DATA_DIR: z.preprocess(blank, z.string().default('.data')),
    SITE_URL: z.preprocess(blank, z.url().default('http://localhost:3000')),
    TRUST_PROXY: flag,
    ADMIN_EMAIL: text,
    ADMIN_PASSWORD: z.preprocess(blank, z.string().min(12, 'ADMIN_PASSWORD needs at least 12 characters').optional()),
    STRIPE_SECRET_KEY: text,
    STRIPE_WEBHOOK_SECRET: text,
    SMTP_URL: text,
    MAIL_FROM: text,
    STAFF_EMAIL: text,
  })
  .parse(process.env);

/** Card payments need both keys: without the webhook secret a payment could never be confirmed. */
export const cardsReady = Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
