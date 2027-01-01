'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
/** Lets anything marked data-rise drift in once as it is reached. Runs again after each page change. */
export function Rise() {
  const path = usePathname();
  useEffect(() => {
    const seen = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            seen.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -8% 0px' },
    );
    const look = () => document.querySelectorAll('[data-rise]:not(.in)').forEach((el) => seen.observe(el));
    look();
    const more = new MutationObserver(look);
    more.observe(document.body, { childList: true, subtree: true });
    return () => {
      seen.disconnect();
      more.disconnect();
    };
  }, [path]);
  return null;
}
