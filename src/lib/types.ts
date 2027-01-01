export type Dept = 'bakery' | 'candy' | 'ice-cream';
export type Availability = 'available' | 'preorder' | 'soldout' | 'hidden';
export type Method = 'pickup' | 'delivery';

export interface Photo {
  src: string;
  alt: string;
}
export interface Variant {
  id: string;
  name: string;
  price: number;
  pieces?: number;
}
/** A dietary label is only shown when someone has recorded what supports it. */
export interface Dietary {
  label: string;
  evidence: string;
}

export type Option =
  | {
      id: string;
      kind: 'choice';
      label: string;
      choices: { id: string; label: string; price?: number; swatch?: string }[];
    }
  | { id: string; kind: 'text'; label: string; max: number; price?: number; hint?: string }
  | {
      id: string;
      kind: 'assortment';
      label: string;
      pieces: { id: string; label: string; image: string; allergens: string[] }[];
    };

export interface Product {
  id: string;
  slug: string;
  name: string;
  dept: Dept;
  category: string;
  short: string;
  description: string;
  ingredients: string;
  allergens: string[];
  dietary: Dietary[];
  photos: Photo[];
  variants: Variant[];
  options: Option[];
  availability: Availability;
  stock: number | null;
  leadDays: number;
  pickupOnly: boolean;
  /** Weekdays it is baked, 0 = Sunday. Empty means every day. */
  bakeDays: number[];
  bestseller: boolean;
  isNew: boolean;
  signature: boolean;
  season: string | null;
  /** Ice cream flavours appear in the counter; the colour tints their panel. */
  flavour: boolean;
  tint: string | null;
  notes: string[];
  sort: number;
}
export interface Category {
  slug: string;
  dept: Dept;
  name: string;
  sort: number;
}
export interface Collection {
  slug: string;
  name: string;
  blurb: string;
  kind: 'seasonal' | 'gift' | 'combination';
  photo: Photo | null;
  products: string[];
  active: boolean;
  sort: number;
}

export type Choice = string | Record<string, number>;
export interface CartLine {
  slug: string;
  variant: string;
  qty: number;
  options: Record<string, Choice>;
}

export interface Hours {
  open: string;
  close: string;
}
export interface Zone {
  id: string;
  name: string;
  prefixes: string[];
  fee: number;
  minimum: number;
}
export interface Settings {
  sample: boolean;
  store: {
    address: string;
    city: string;
    postcode: string;
    country: string;
    phone: string;
    email: string;
    lat: number | null;
    lng: number | null;
    directions: string;
    social: { label: string; url: string }[];
  };
  hours: (Hours | null)[];
  closures: string[];
  timezone: string;
  currency: string;
  locale: string;
  tax: { label: string; bps: number };
  ordering: {
    open: boolean;
    payAtCounter: boolean;
    leadMinutes: number;
    cutoff: string;
    maxDays: number;
    slotMinutes: number;
    slotCapacity: number;
    pickup: boolean;
    delivery: boolean;
    zones: Zone[];
    packagingFee: number;
  };
}

export interface QuoteLine {
  slug: string;
  name: string;
  photo: Photo | null;
  variant: string;
  variantName: string;
  options: { label: string; value: string }[];
  raw: CartLine;
  qty: number;
  unit: number;
  total: number;
}
export interface Problem {
  line?: number;
  message: string;
}
export interface Day {
  date: string;
  label: string;
  slots: { time: string; label: string }[];
}
export interface Quote {
  lines: QuoteLine[];
  subtotal: number;
  packaging: number;
  delivery: number | null;
  tax: number;
  taxLabel: string;
  total: number;
  problems: Problem[];
  days: Day[];
  methods: Method[];
  zone: string | null;
  payments: ('card' | 'counter')[];
  open: boolean;
}
export type OrderStatus = 'awaiting_payment' | 'placed' | 'confirmed' | 'ready' | 'completed' | 'cancelled';
