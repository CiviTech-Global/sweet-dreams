// Writes the logo files: node studio/logo.mjs "Sweet Dreams"     (needs: npm i --no-save opentype.js wawoff2)
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { mark } from './mark.mjs';
const need = createRequire(process.env.OT_FROM ?? import.meta.url),
  opentype = need('opentype.js'),
  sharp = createRequire(import.meta.url)('sharp');
const name = process.argv[2] ?? 'Sweet Dreams';
const elsie = await (async () => {
  const b = await need('wawoff2').decompress(
    readFileSync('node_modules/@fontsource/elsie/files/elsie-latin-900-normal.woff2'),
  );
  return opentype.parse(Uint8Array.from(b).buffer);
})();
const out = (f, t, x, y, s, a) => f.getPath(t, x, y, s, { letterSpacing: a ?? 0 }).toPathData(2),
  wide = (f, t, s, a) => f.getAdvanceWidth(t, s, { letterSpacing: a ?? 0 });
const write = (n, w, h, body) =>
  writeFileSync(
    `public/brand/${n}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${name}">${body}</svg>\n`,
  );
for (const [suffix, c] of [
  ['', { ink: '#3b1a17', gap: '#fbf3e6', sweet: '#c22036' }],
  ['-light', { ink: '#fbf3e6', gap: '#3b1a17', sweet: '#f0b7b3' }],
]) {
  const m = mark(c),
    w = wide(elsie, name, 64);
  write(
    `logo${suffix}`,
    Math.ceil(112 + w + 6),
    100,
    `${m}<path fill="${c.ink}" d="${out(elsie, name, 110, 72, 64)}"/>`,
  );
  write(`mark${suffix}`, 100, 100, m);
  const words = name.split(' '),
    W = Math.max(...words.map((x) => wide(elsie, x, 84))) + 20;
  write(
    `logo-stacked${suffix}`,
    Math.ceil(W),
    110 + words.length * 74,
    `<g transform="translate(${W / 2 - 50} 0)">${m}</g>` +
      words
        .map((x, i) => `<path fill="${c.ink}" d="${out(elsie, x, (W - wide(elsie, x, 84)) / 2, 170 + i * 72, 84)}"/>`)
        .join(''),
  );
}
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="#f0c7bd"/><g transform="translate(10 10) scale(.8)">${mark({ gap: '#f0c7bd' })}</g></svg>`;
writeFileSync('src/app/icon.svg', icon);
await sharp(Buffer.from(icon.replace('rx="24"', '')), { density: 400 })
  .resize(180)
  .png()
  .toFile('src/app/apple-icon.png');
await sharp(Buffer.from(icon), { density: 600 }).resize(512).png().toFile('public/brand/icon-512.png');
