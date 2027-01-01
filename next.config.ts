import type { NextConfig } from 'next';
export default {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'sharp', 'nodemailer'],
  outputFileTracingIncludes: { '/*': ['./migrations/**/*'] },
  outputFileTracingExcludes: {
    '/*': [
      './.data/**/*',
      './test-results/**/*',
      './studio/**/*',
      './public/**/*',
      './docs/**/*',
      './test/**/*',
      './e2e/**/*',
      './.env*',
    ],
  },
  images: {
    formats: ['image/webp'],
    qualities: [75, 85],
    deviceSizes: [480, 750, 1080, 1440, 1920],
    imageSizes: [96, 180, 320],
    minimumCacheTTL: 2_592_000,
    localPatterns: [
      { pathname: '/photos/**' },
      { pathname: '/renders/**' },
      { pathname: '/bonbons/**' },
      { pathname: '/media/**' },
    ],
  },
  headers: async () => [
    { source: '/brand/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
  ],
} satisfies NextConfig;
