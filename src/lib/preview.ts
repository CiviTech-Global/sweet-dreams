/** True only in the static preview made by `npm run preview:build`, which has no server behind it. */
export const preview = process.env.NEXT_PUBLIC_PREVIEW === 'true';
/** Where the site sits on its domain: empty, or something like /sweet-dreams. */
export const base = process.env.NEXT_PUBLIC_BASE ?? '';
