import type { Photo } from '@/lib/types';
import list from './photos.json';
/** Photographs used outside the catalogue. Every file, its author and licence are listed in photos.json and shown on /credits. */
const all = list as Record<string, { alt: string }>;
export const photo = (key: string): Photo => ({ src: `/photos/${key}.jpg`, alt: all[key]?.alt ?? '' });
const render = (name: string, alt: string): Photo => ({ src: `/renders/${name}.jpg`, alt });
export const shots = {
  heroLeft: photo('hero-croissants'),
  heroRight: photo('hero-icecream'),
  roomBakery: photo('room-bakery'),
  roomIce: photo('room-icecream'),
  cabinet: ['cabinet-1', 'cabinet-2', 'cabinet-3', 'cabinet-4'].map(photo),
  craft: photo('craft-dough'),
  party: photo('party-cake'),
  gallery: ['gallery-1', 'gallery-2', 'gallery-3', 'gallery-4', 'gallery-5', 'gallery-6'].map(photo),
  bakery: photo('page-bakery'),
  candy: photo('page-candy'),
  ice: photo('page-icecream'),
  cakes: photo('page-cakes'),
  cakes2: photo('page-cakes-2'),
  about: photo('page-about'),
  about2: photo('page-about-2'),
  bulk: photo('page-bulk'),
  family: render(
    'family',
    'Sweet Dreams cake box, ribboned gift boxes, a candy jar, a paper bag and two ice cream tubs on a marble counter under blush arches',
  ),
  moonbox: render('moonbox', 'Blush gift box tied with a strawberry red ribbon'),
  plumbox: render('plumbox', 'Small blush box stacked on a larger plum box, both tied with ribbon'),
  jars: render('jars', 'Two glass jars filled with round candies'),
  tubs: render('tubs', 'Two striped ice cream tubs with lids'),
  cake: render('cake', 'White cake box with a blush lid and a red bow'),
  bags: render('bags', 'Striped paper bag beside a small plum gift box'),
};
