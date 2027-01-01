// Turns Blender's PNGs into web files: node studio/renders.mjs <packaging folder> <bonbon folder>
import sharp from 'sharp';
import { readdirSync } from 'node:fs';
const [pack, bon] = process.argv.slice(2);
for (const f of readdirSync(pack)) {
  const n = f.replace('.png', ''),
    i = sharp(`${pack}/${f}`);
  await (n === 'globe'
    ? i.trim().resize({ width: 420 }).webp({ quality: 90 }).toFile(`public/renders/${n}.webp`)
    : i.flatten({ background: '#fff' }).jpeg({ quality: 88, mozjpeg: true }).toFile(`public/renders/${n}.jpg`));
}
// fade each bonbon's shadow out before the edge of its square
const mask = Buffer.from(
  '<svg width="480" height="480"><defs><radialGradient id="g"><stop offset=".82" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="240" cy="240" r="240" fill="url(#g)"/></svg>',
);
for (const f of readdirSync(bon))
  await sharp(
    await sharp(`${bon}/${f}`)
      .composite([{ input: mask, blend: 'dest-in' }])
      .png()
      .toBuffer(),
  )
    .resize(360)
    .webp({ quality: 88 })
    .toFile(`public/bonbons/${f.replace('.png', '.webp')}`);
