import { brand } from '@/content/brand';

/** Generated from studio/mark.mjs: a crescent moon that is also a croissant. The folds are cut out, so it sits on any colour. */
export const Mark = ({
  size = 44,
  sweet = 'var(--berry)',
  id = 'mark',
}: {
  size?: number;
  sweet?: string;
  id?: string;
}) => (
  <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
    <mask id={id}>
      <path fill="#fff" d="M89.77 48.64A42 42 0 1 1 49.01 11.01A31 31 0 1 0 89.77 48.64Z" />
      <path
        fill="none"
        stroke="#000"
        strokeWidth="2.6"
        strokeLinecap="round"
        d="M71.91 89.93Q68.18 76.64 79.69 61.29M50.4 96.93Q52.17 83.8 64.58 68.64M27.86 92.12Q34.53 81.01 47.64 66.23M10.61 76.2Q21.16 68.67 34.84 54.42M4.01 54.12Q16.97 51.3 31.09 37.72M9.27 32.11Q22.82 34.77 37.2 22.08"
      />
    </mask>
    <rect width="100" height="100" fill="currentColor" mask={`url(#${id})`} />
    <circle cx="66" cy="36" r="9.5" fill={sweet} />
  </svg>
);
export const Logo = ({ light = false, id }: { light?: boolean; id: string }) => (
  <span className="logo">
    <Mark id={id} sweet={light ? '#f0b7b3' : undefined} />
    <span>{brand.name}</span>
  </span>
);
