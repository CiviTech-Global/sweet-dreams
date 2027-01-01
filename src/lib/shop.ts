import type { Dept } from './types';

/** The three rooms of the shop: names, lines and the shape each one frames its pictures in. */
export const rooms: Record<Dept, { name: string; nav: string; line: string; blurb: string; path: string }> = {
  bakery: {
    name: 'The Bakery',
    nav: 'Bakery',
    line: 'Freshly baked happiness',
    path: '/bakery',
    blurb: 'Laminated dough, long-proved loaves and cakes finished by hand.',
  },
  candy: {
    name: 'The Candy Shop',
    nav: 'Candy',
    line: 'Little pieces of sweetness',
    path: '/candy',
    blurb: 'Filled chocolates, soft caramels, jellies and jars you can hear from across the room.',
  },
  'ice-cream': {
    name: 'The Ice Cream Parlour',
    nav: 'Ice Cream',
    line: 'Happiness in every scoop',
    path: '/ice-cream',
    blurb: 'Gelato churned in small pans, bright sorbets, and sundaes built to order.',
  },
};
export const depts = Object.keys(rooms) as Dept[];

export const ALLERGENS = ['Gluten', 'Milk', 'Eggs', 'Nuts', 'Peanuts', 'Soya', 'Sesame', 'Sulphites'] as const;
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const EVENTS = [
  'Birthday cake',
  'Wedding cake',
  'Anniversary cake',
  'Corporate cake',
  'Themed cake',
  'Cupcake collection',
  'Dessert table',
  'Custom candy arrangement',
  'Party or bulk order',
] as const;
export const BUDGETS = ['Under 100', '100 to 250', '250 to 500', '500 to 1,000', 'Over 1,000', 'Not sure yet'] as const;

export const money = (cents: number, currency = 'USD', locale = 'en-US') =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).format(cents / 100);
export const fromPrice = (variants: { price: number }[]) => Math.min(...variants.map((v) => v.price));
export const time12 = (t: string) => {
  const [h = 0, m = 0] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
};
