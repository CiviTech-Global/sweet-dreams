import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type {
  Availability,
  CartLine,
  Dept,
  Dietary,
  Method,
  Option,
  OrderStatus,
  Photo,
  QuoteLine,
  Variant,
} from '@/lib/types';

const at = (name: string) => timestamp(name, { withTimezone: true });
const created = () => at('created_at').notNull().defaultNow();

export const categories = pgTable('categories', {
  slug: text('slug').primaryKey(),
  dept: text('dept').$type<Dept>().notNull(),
  name: text('name').notNull(),
  sort: integer('sort').notNull().default(0),
});

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    dept: text('dept').$type<Dept>().notNull(),
    category: text('category')
      .notNull()
      .references(() => categories.slug),
    short: text('short').notNull(),
    description: text('description').notNull(),
    ingredients: text('ingredients').notNull().default(''),
    allergens: jsonb('allergens').$type<string[]>().notNull().default([]),
    dietary: jsonb('dietary').$type<Dietary[]>().notNull().default([]),
    photos: jsonb('photos').$type<Photo[]>().notNull().default([]),
    variants: jsonb('variants').$type<Variant[]>().notNull(),
    options: jsonb('options').$type<Option[]>().notNull().default([]),
    availability: text('availability').$type<Availability>().notNull().default('available'),
    stock: integer('stock'),
    leadDays: integer('lead_days').notNull().default(0),
    pickupOnly: boolean('pickup_only').notNull().default(false),
    bakeDays: jsonb('bake_days').$type<number[]>().notNull().default([]),
    bestseller: boolean('bestseller').notNull().default(false),
    isNew: boolean('is_new').notNull().default(false),
    signature: boolean('signature').notNull().default(false),
    season: text('season'),
    flavour: boolean('flavour').notNull().default(false),
    tint: text('tint'),
    notes: jsonb('notes').$type<string[]>().notNull().default([]),
    sort: integer('sort').notNull().default(0),
    createdAt: created(),
    updatedAt: at('updated_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('products_slug').on(t.slug), index('products_dept').on(t.dept, t.sort)],
);

export const collections = pgTable('collections', {
  slug: text('slug').primaryKey(),
  name: text('name').notNull(),
  blurb: text('blurb').notNull(),
  kind: text('kind').$type<'seasonal' | 'gift' | 'combination'>().notNull(),
  photo: jsonb('photo').$type<Photo | null>(),
  products: jsonb('products').$type<string[]>().notNull().default([]),
  active: boolean('active').notNull().default(true),
  sort: integer('sort').notNull().default(0),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: at('updated_at').notNull().defaultNow(),
});

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    number: serial('number').notNull(),
    token: text('token').notNull(),
    requestId: text('request_id').notNull(),
    status: text('status').$type<OrderStatus>().notNull(),
    payment: text('payment').$type<'card' | 'counter'>().notNull(),
    paidAt: at('paid_at'),
    stripeSession: text('stripe_session'),
    method: text('method').$type<Method>().notNull(),
    date: text('date').notNull(),
    time: text('time').notNull(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    address: text('address'),
    postcode: text('postcode'),
    notes: text('notes').notNull().default(''),
    currency: text('currency').notNull(),
    subtotal: integer('subtotal').notNull(),
    packaging: integer('packaging').notNull(),
    delivery: integer('delivery').notNull(),
    tax: integer('tax').notNull(),
    total: integer('total').notNull(),
    createdAt: created(),
    updatedAt: at('updated_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('orders_token').on(t.token),
    uniqueIndex('orders_request').on(t.requestId),
    uniqueIndex('orders_number').on(t.number),
    index('orders_slot').on(t.date, t.time),
    index('orders_created').on(t.createdAt),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    line: integer('line').notNull(),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    variant: text('variant').notNull(),
    options: jsonb('options').$type<QuoteLine['options']>().notNull(),
    raw: jsonb('raw').$type<CartLine>().notNull(),
    qty: integer('qty').notNull(),
    unit: integer('unit').notNull(),
    total: integer('total').notNull(),
  },
  (t) => [primaryKey({ columns: [t.orderId, t.line] })],
);

export const orderEvents = pgTable(
  'order_events',
  {
    id: serial('id').primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    event: text('event').notNull(),
    actor: text('actor').notNull(),
    createdAt: created(),
  },
  (t) => [index('order_events_order').on(t.orderId)],
);

export const inquiries = pgTable(
  'inquiries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    number: serial('number').notNull(),
    status: text('status').$type<'new' | 'quoted' | 'agreed' | 'closed'>().notNull().default('new'),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    event: text('event').notNull(),
    date: text('date').notNull(),
    product: text('product').notNull(),
    guests: integer('guests').notNull(),
    flavours: text('flavours').notNull(),
    design: text('design').notNull(),
    budget: text('budget').notNull(),
    extra: text('extra').notNull(),
    files: jsonb('files').$type<string[]>().notNull().default([]),
    staffNote: text('staff_note').notNull().default(''),
    createdAt: created(),
  },
  (t) => [index('inquiries_created').on(t.createdAt)],
);

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  topic: text('topic').notNull(),
  body: text('body').notNull(),
  handled: boolean('handled').notNull().default(false),
  createdAt: created(),
});
export const subscribers = pgTable('subscribers', { email: text('email').primaryKey(), createdAt: created() });

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    role: text('role').$type<'owner' | 'staff'>().notNull(),
    password: text('password').notNull(),
    createdAt: created(),
  },
  (t) => [uniqueIndex('users_email').on(t.email)],
);
export const sessions = pgTable('sessions', {
  hash: text('hash').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: at('expires_at').notNull(),
});
