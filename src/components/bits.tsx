import type { ReactNode } from 'react';
/** A detail the shop has not supplied yet. It is meant to look unfinished. */
export const Ph = ({ children }: { children: ReactNode }) => <span className="ph">[{children}]</span>;
export const Or = ({ value, ask }: { value: string; ask: string }) => (value ? <>{value}</> : <Ph>{ask}</Ph>);
export const Json = ({ data }: { data: unknown }) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
  />
);
