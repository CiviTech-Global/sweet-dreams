import 'server-only';
import { z } from 'zod';
import type { Settings } from '@/lib/types';

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a 24 hour time such as 09:30');
const cents = z.number().int().min(0).max(1_000_000);
export const settingsSchema = z.object({
  sample: z.boolean(),
  store: z.object({
    address: z.string().trim().max(200),
    city: z.string().trim().max(100),
    postcode: z.string().trim().max(20),
    country: z.string().trim().max(60),
    phone: z.string().trim().max(40),
    email: z.union([z.email(), z.literal('')]),
    lat: z.number().min(-90).max(90).nullable(),
    lng: z.number().min(-180).max(180).nullable(),
    directions: z.string().trim().max(1000),
    social: z.array(z.object({ label: z.string().trim().min(1).max(30), url: z.url({ protocol: /^https$/ }) })).max(6),
  }),
  hours: z
    .array(
      z
        .object({ open: clock, close: clock })
        .refine((h) => h.open < h.close, 'Closing time must be after opening time')
        .nullable(),
    )
    .length(7),
  closures: z.array(z.iso.date()).max(100),
  timezone: z.string().refine((t) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: t });
      return true;
    } catch {
      return false;
    }
  }, 'Unknown time zone'),
  currency: z.string().regex(/^[A-Z]{3}$/),
  locale: z.string().min(2).max(20),
  tax: z.object({ label: z.string().trim().min(1).max(40), bps: z.number().int().min(0).max(5000) }),
  ordering: z.object({
    open: z.boolean(),
    payAtCounter: z.boolean(),
    leadMinutes: z.number().int().min(0).max(10_080),
    cutoff: clock,
    maxDays: z.number().int().min(1).max(120),
    slotMinutes: z.number().int().min(10).max(240),
    slotCapacity: z.number().int().min(1).max(500),
    pickup: z.boolean(),
    delivery: z.boolean(),
    packagingFee: cents,
    zones: z
      .array(
        z.object({
          id: z.string().min(1).max(40),
          name: z.string().trim().min(1).max(60),
          prefixes: z.array(z.string().trim().min(1).max(12)).min(1).max(200),
          fee: cents,
          minimum: cents,
        }),
      )
      .max(50),
  }),
}) satisfies z.ZodType<Settings>;

/** What a new install starts with. Empty contact details show up on the site as marked placeholders, never as invented facts. */
export const startingSettings: Settings = {
  sample: true,
  store: {
    address: '',
    city: '',
    postcode: '',
    country: '',
    phone: '',
    email: '',
    lat: null,
    lng: null,
    directions: '',
    social: [],
  },
  hours: [
    { open: '09:00', close: '18:00' },
    null,
    { open: '08:00', close: '19:00' },
    { open: '08:00', close: '19:00' },
    { open: '08:00', close: '19:00' },
    { open: '08:00', close: '21:00' },
    { open: '08:00', close: '21:00' },
  ],
  closures: [],
  timezone: 'America/New_York',
  currency: 'USD',
  locale: 'en-US',
  tax: { label: 'Sales tax', bps: 800 },
  ordering: {
    open: false,
    payAtCounter: true,
    leadMinutes: 90,
    cutoff: '15:00',
    maxDays: 30,
    slotMinutes: 30,
    slotCapacity: 8,
    pickup: true,
    delivery: true,
    packagingFee: 0,
    zones: [
      { id: 'near', name: 'Near the shop', prefixes: ['100'], fee: 500, minimum: 2000 },
      { id: 'further', name: 'Further out', prefixes: ['101', '102'], fee: 900, minimum: 4000 },
    ],
  },
};
