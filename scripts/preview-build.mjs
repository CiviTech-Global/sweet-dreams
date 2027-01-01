// Builds a static preview for GitHub Pages in .preview/out. It has the public pages, search and a working basket,
// but no server: no staff area, no orders, and forms that say they send nothing.
//   npm run preview:build [https://owner.github.io/repository]
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, parse, relative, sep } from 'node:path';
import sharp from 'sharp';

const site = (process.argv[2] ?? 'https://civitech-global.github.io/sweet-dreams').replace(/\/$/, '');
const base = new URL(site).pathname.replace(/\/$/, '');
const dir = '.preview',
  out = join(dir, 'out'),
  WIDTHS = [96, 180, 320, 480, 750, 1080, 1440];

// A copy of the source without the parts that need a server
for (const d of ['src', 'public', 'migrations', 'out']) rmSync(join(dir, d), { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
for (const f of ['src', 'public', 'migrations', 'tsconfig.json', 'package.json'])
  cpSync(f, join(dir, f), { recursive: true });
for (const f of ['proxy.ts', 'app/admin', 'app/api', 'app/media', 'app/(shop)/order', 'components/admin'])
  rmSync(join(dir, 'src', f), { recursive: true });

/** Changes one file, and stops the build if the text it expects has moved. */
const change = (file, ...pairs) => {
  const path = join(dir, 'src', file);
  let t = readFileSync(path, 'utf8');
  for (const [from, to] of pairs) {
    if (!t.includes(from)) throw new Error(`${file} no longer contains: ${from}`);
    t = t.replaceAll(from, () => to);
  }
  writeFileSync(path, t);
};
const every = (file, list) => {
  const path = join(dir, 'src', file);
  writeFileSync(path, `${readFileSync(path, 'utf8')}\nexport const generateStaticParams = async () => ${list};\n`);
};
change(
  'app/layout.tsx',
  ["export const dynamic = 'force-dynamic';\n", ''],
  ["import { headers } from 'next/headers';\n", ''],
  ["  const nonce = (await headers()).get('x-nonce') ?? undefined;\n", ''],
  ['          nonce={nonce}\n', ''],
  ['  applicationName: brand.name,\n', '  applicationName: brand.name,\n  robots: { index: false },\n'],
);
for (const f of ['app/robots.ts', 'app/sitemap.ts']) change(f, ["'force-dynamic'", "'force-static'"]);
change('app/manifest.ts', ['export default', "export const dynamic = 'force-static';\nexport default"]);
change('app/fonts.ts', ["'../../node_modules/", "'../../../node_modules/"]);
change('app/styles/base.css', ['url(/brand/', `url(${base}/brand/`]);
every('app/(shop)/products/[slug]/page.tsx', '(await shop()).products.filter(onMenu).map((p) => ({ slug: p.slug }))');
every(
  'app/(shop)/collections/[slug]/page.tsx',
  '(await shop()).collections.filter((c) => c.active).map((c) => ({ slug: c.slug }))',
);
every('app/(shop)/legal/[doc]/page.tsx', 'Object.keys(docs).map((doc) => ({ doc }))');
mkdirSync(join(dir, 'src/app/shop.json'));
writeFileSync(
  join(dir, 'src/app/shop.json/route.ts'),
  `import { onMenu, searchList, shop } from '@/server/catalog';
export const dynamic = 'force-static';
export async function GET() {
  const { products, settings } = await shop();
  return Response.json({ hits: searchList(products), products: products.filter(onMenu), settings });
}
`,
);
writeFileSync(
  join(dir, 'src/image-loader.ts'),
  `const widths = ${JSON.stringify(WIDTHS)};
export default function loader({ src, width }: { src: string; width: number }) {
  return \`${base}/i\${src.replace(/\\.\\w+$/, '')}-\${widths.find((w) => w >= width) ?? widths.at(-1)}.webp\`;
}
`,
);
writeFileSync(
  join(dir, 'next.config.mjs'),
  `import { resolve } from 'node:path';
export default {
  output: 'export', basePath: ${JSON.stringify(base)}, trailingSlash: true, reactStrictMode: true, turbopack: { root: resolve('..') },
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'sharp', 'nodemailer'],
  images: { loader: 'custom', loaderFile: './src/image-loader.ts', deviceSizes: [480, 750, 1080, 1440], imageSizes: [96, 180, 320] },
};
`,
);

const r = spawnSync(process.execPath, [join('..', 'node_modules/next/dist/bin/next'), 'build'], {
  cwd: dir,
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    NEXT_TELEMETRY_DISABLED: '1',
    DATABASE_URL: 'memory',
    ALLOW_EMBEDDED_DB: 'true',
    SITE_URL: site,
    NEXT_PUBLIC_PREVIEW: 'true',
    NEXT_PUBLIC_BASE: base,
  },
});
if (r.status) process.exit(r.status);

// On Windows, Next.js 16.5 writes page data as __next.a/b.txt, but browsers ask for __next.a.b.txt as on other systems
const flatten = (folder) => {
  for (const e of readdirSync(folder, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const here = join(folder, e.name);
    if (!e.name.startsWith('__next.')) {
      flatten(here);
      continue;
    }
    for (const f of readdirSync(here, { recursive: true, withFileTypes: true }))
      if (f.isFile()) {
        const from = join(f.parentPath, f.name);
        renameSync(from, join(folder, relative(folder, from).split(sep).join('.')));
      }
    rmSync(here, { recursive: true });
  }
};
flatten(out);

// Every picture in the sizes that pages ask for. Finished ones are kept in .preview/i for the next build.
const jobs = [];
for (const folder of ['photos', 'renders', 'bonbons']) {
  mkdirSync(join(dir, 'i', folder), { recursive: true });
  for (const f of readdirSync(join('public', folder)))
    for (const w of WIDTHS) {
      const to = join(dir, 'i', folder, `${parse(f).name}-${w}.webp`);
      if (!existsSync(to)) jobs.push([join('public', folder, f), w, to]);
    }
}
await Promise.all(
  Array.from({ length: Math.max(2, Math.floor(availableParallelism() / 4)) }, async () => {
    for (let j; (j = jobs.pop());)
      await sharp(j[0]).resize({ width: j[1], withoutEnlargement: true }).webp({ quality: 76 }).toFile(j[2]);
  }),
);
cpSync(join(dir, 'i'), join(out, 'i'), { recursive: true });
writeFileSync(join(out, '.nojekyll'), '');
console.log(`\nReady in ${out}, for ${site}`);
