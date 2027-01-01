// Draws the packaging artwork that studio/packaging.py wraps around the boxes, tubs, jars and bags.
import { readFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';
const dir = process.argv[2];
mkdirSync(dir, { recursive: true });
const art = (f) => {
  const s = readFileSync(`public/brand/${f}.svg`, 'utf8'),
    [, w, h] = s.match(/viewBox="0 0 (\S+) (\S+)"/);
  return { w: +w, h: +h, body: s.replace(/^<svg[^>]*>|<\/svg>\s*$/g, '') };
};
const put = (a, cx, cy, width, recolour = {}) => {
  const k = width / a.w;
  let b = a.body;
  for (const [x, y] of Object.entries(recolour)) b = b.replaceAll(x, y);
  return `<g transform="translate(${cx - width / 2} ${cy - (a.h * k) / 2}) scale(${k})">${b}</g>`;
};
const st = art('logo-stacked'),
  lg = art('logo'),
  brass = '#b58545';
const arch = (x, y, w, h) => `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`;
const save = (n, w, h, body, bg) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${body}</svg>`,
    ),
  )
    .png()
    .toFile(`${dir}/${n}.png`);
const stripes = (w, h, n, c) =>
  Array.from({ length: n }, (_, i) => `<rect x="${(i * w) / n}" width="${w / n / 2}" height="${h}" fill="${c}"/>`).join(
    '',
  );
await Promise.all([
  save(
    'lid',
    1000,
    1000,
    `<rect x="50" y="50" width="900" height="900" rx="60" fill="none" stroke="${brass}" stroke-width="7"/><rect x="74" y="74" width="852" height="852" rx="42" fill="none" stroke="${brass}" stroke-width="2.5"/>`,
    '#edbfb6',
  ),
  save(
    'front',
    1000,
    1000,
    `<path d="${arch(215, 110, 570, 780)}" fill="#fbf3e6" stroke="${brass}" stroke-width="9"/><path d="${arch(243, 138, 514, 724)}" fill="none" stroke="${brass}" stroke-width="3"/>${put(st, 500, 530, 390)}`,
  ),
  save(
    'tub',
    2400,
    600,
    stripes(2400, 600, 40, '#c4d6a8') +
      [600, 1800]
        .map(
          (x) =>
            `<rect x="${x - 250}" y="70" width="500" height="460" rx="230" fill="#fbf3e6" stroke="${brass}" stroke-width="8"/>${put(st, x, 290, 290)}`,
        )
        .join(''),
    '#f7f0df',
  ),
  save(
    'tub2',
    2400,
    600,
    stripes(2400, 600, 40, '#f0a9ae') +
      [600, 1800]
        .map(
          (x) =>
            `<rect x="${x - 250}" y="70" width="500" height="460" rx="230" fill="#fbf3e6" stroke="${brass}" stroke-width="8"/>${put(st, x, 290, 290)}`,
        )
        .join(''),
    '#fdf0ea',
  ),
  save(
    'jar',
    800,
    560,
    `<rect x="14" y="14" width="772" height="532" rx="120" fill="#fbf3e6" stroke="${brass}" stroke-width="12"/>${put(st, 400, 280, 350)}`,
  ),
  save(
    'bag',
    900,
    1300,
    stripes(900, 1300, 18, '#f3d9a4') +
      `<path d="${arch(190, 330, 520, 720)}" fill="#fbf3e6" stroke="${brass}" stroke-width="8"/>${put(st, 450, 740, 370)}`,
    '#fbf3e6',
  ),
  save(
    'plum',
    1000,
    400,
    `<rect x="30" y="30" width="940" height="340" rx="30" fill="none" stroke="#d9ae6c" stroke-width="5"/>${put(lg, 500, 200, 720, { '#3b1a17': '#f3dfc0', '#fbf3e6': '#5a1a2c', '#c22036': '#f0a9ae' })}`,
  ),
]);
