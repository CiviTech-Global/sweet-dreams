import { z } from 'zod';
import { BUDGETS, EVENTS } from '@/lib/shop';

const text = (max: number, min = 0) =>
  z
    .string()
    .trim()
    .min(min, min ? 'Please fill this in' : undefined)
    .max(max, `Please keep this under ${max} characters`);
const email = z
  .email('Enter an email such as name@example.com')
  .max(200)
  .transform((v) => v.toLowerCase());
const phone = text(40).regex(/^[+\d][\d\s().-]{5,}$/, 'Enter a phone number, with the area code');
export const lineSchema = z.object({
  slug: text(120, 1),
  variant: text(60, 1),
  qty: z.number().int().min(1).max(50),
  options: z
    .record(
      z.string().max(60),
      z.union([z.string().max(300), z.record(z.string().max(60), z.number().int().min(0).max(100))]),
    )
    .default({}),
});
export const quoteSchema = z.object({
  lines: z.array(lineSchema).max(40),
  method: z.enum(['pickup', 'delivery']).default('pickup'),
  postcode: text(20).default(''),
});
export const orderSchema = z
  .object({
    requestId: z.uuid(),
    lines: z.array(lineSchema).min(1, 'Your basket is empty').max(40),
    method: z.enum(['pickup', 'delivery']),
    payment: z.enum(['card', 'counter']),
    expected: z.number().int().min(0),
    date: z.iso.date('Choose a day'),
    time: z.string().regex(/^\d\d:\d\d$/, 'Choose a time'),
    name: text(100, 1),
    email,
    phone,
    address: text(300).default(''),
    postcode: text(20).default(''),
    notes: text(500).default(''),
  })
  .superRefine((o, c) => {
    if (o.method === 'delivery') {
      if (o.address.length < 5)
        c.addIssue({ code: 'custom', path: ['address'], message: 'Enter the delivery address' });
      if (!o.postcode) c.addIssue({ code: 'custom', path: ['postcode'], message: 'Enter the postcode' });
      if (o.payment === 'counter')
        c.addIssue({ code: 'custom', path: ['payment'], message: 'Deliveries are paid for online' });
    }
  });
export type OrderInput = z.infer<typeof orderSchema>;
export const inquirySchema = z.object({
  name: text(100, 1),
  email,
  phone,
  event: z.enum(EVENTS, 'Choose the occasion'),
  date: z.iso
    .date('Choose a date')
    .refine((d) => d > new Date().toISOString().slice(0, 10), 'Choose a date in the future'),
  product: text(200, 1),
  guests: z.coerce.number('Enter a number').int().min(1, 'Enter at least 1').max(5000),
  flavours: text(500).default(''),
  design: text(2000, 1),
  budget: z.enum(BUDGETS, 'Choose a range'),
  extra: text(1500).default(''),
});
export const messageSchema = z.object({ name: text(100, 1), email, topic: text(80, 1), body: text(2000, 1) });
export const newsletterSchema = z.object({ email, agree: z.literal(true, 'Please tick the box so we know you agree') });

const slug = z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lower-case letters, numbers and dashes')
    .max(80),
  cents = z.number().int().min(0).max(1_000_000),
  path = z.string().regex(/^\/(photos|renders|media|bonbons)\/[\w.-]+$/, 'Upload the picture first');
const photo = z.object({ src: path, alt: text(200, 1) });
const option = z.discriminatedUnion('kind', [
  z.object({
    id: slug,
    kind: z.literal('choice'),
    label: text(60, 1),
    choices: z
      .array(
        z.object({
          id: slug,
          label: text(60, 1),
          price: cents.optional(),
          swatch: z
            .string()
            .regex(/^#[0-9a-f]{6}$/i)
            .optional(),
        }),
      )
      .min(1)
      .max(20),
  }),
  z.object({
    id: slug,
    kind: z.literal('text'),
    label: text(60, 1),
    max: z.number().int().min(1).max(300),
    price: cents.optional(),
    hint: text(160).optional(),
  }),
  z.object({
    id: slug,
    kind: z.literal('assortment'),
    label: text(60, 1),
    pieces: z
      .array(z.object({ id: slug, label: text(60, 1), image: path, allergens: z.array(text(40, 1)) }))
      .min(1)
      .max(30),
  }),
]);
export const productSchema = z.object({
  slug,
  name: text(100, 1),
  dept: z.enum(['bakery', 'candy', 'ice-cream']),
  category: slug,
  short: text(160, 1),
  description: text(2000, 1),
  ingredients: text(2000),
  allergens: z.array(text(40, 1)).max(20),
  dietary: z.array(z.object({ label: text(40, 1), evidence: text(300, 1) })).max(8),
  photos: z.array(photo).max(8),
  variants: z
    .array(z.object({ id: slug, name: text(60, 1), price: cents, pieces: z.number().int().min(1).max(60).optional() }))
    .min(1, 'Add at least one size')
    .max(12),
  options: z.array(option).max(8),
  availability: z.enum(['available', 'preorder', 'soldout', 'hidden']),
  stock: z.number().int().min(0).max(100_000).nullable(),
  leadDays: z.number().int().min(0).max(60),
  pickupOnly: z.boolean(),
  bakeDays: z.array(z.number().int().min(0).max(6)).max(7),
  bestseller: z.boolean(),
  isNew: z.boolean(),
  signature: z.boolean(),
  season: text(40).nullable(),
  flavour: z.boolean(),
  tint: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .nullable(),
  notes: z.array(text(40, 1)).max(6),
  sort: z.number().int().min(0).max(100_000),
});
/** What staff who are not owners may change on a product. */
export const stockSchema = productSchema.pick({ availability: true, stock: true }).partial();
export const collectionSchema = z.object({
  slug,
  name: text(80, 1),
  blurb: text(300, 1),
  kind: z.enum(['seasonal', 'gift', 'combination']),
  photo: photo.nullable(),
  products: z.array(slug).max(40),
  active: z.boolean(),
  sort: z.number().int().min(0).max(1000),
});
export const categorySchema = z.object({
  slug,
  dept: z.enum(['bakery', 'candy', 'ice-cream']),
  name: text(60, 1),
  sort: z.number().int().min(0).max(1000),
});
export const newPassword = z.string().min(12, 'Use at least 12 characters').max(200);
export const memberSchema = z.object({
  email,
  name: text(80, 1),
  role: z.enum(['owner', 'staff']),
  password: newPassword,
});
