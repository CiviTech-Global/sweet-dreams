import localFont from 'next/font/local';
export const display = localFont({
  variable: '--f-display',
  display: 'swap',
  src: [
    { path: '../../node_modules/@fontsource/elsie/files/elsie-latin-400-normal.woff2', weight: '400' },
    { path: '../../node_modules/@fontsource/elsie/files/elsie-latin-900-normal.woff2', weight: '900' },
  ],
  fallback: ['Bodoni MT', 'Didot', 'serif'],
  adjustFontFallback: 'Times New Roman',
});
export const script = localFont({
  variable: '--f-script',
  display: 'swap',
  preload: false,
  src: '../../node_modules/@fontsource/molle/files/molle-latin-400-italic.woff2',
  style: 'italic',
  fallback: ['cursive'],
});
export const body = localFont({
  variable: '--f-body',
  display: 'swap',
  src: '../../node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2',
  weight: '300 900',
  fallback: ['Segoe UI', 'system-ui', 'sans-serif'],
  adjustFontFallback: 'Arial',
});
