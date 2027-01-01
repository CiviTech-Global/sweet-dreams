'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './icons';
/** A panel over the page. The browser's own dialog traps focus, closes on Escape and returns focus afterwards. */
export function Sheet({
  open,
  close,
  title,
  side,
  children,
}: {
  open: boolean;
  close: () => void;
  title: string;
  side: 'right' | 'left' | 'top';
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = 'hidden';
    } else if (!open && d.open) d.close();
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`sheet ${side}`}
      aria-label={title}
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      {open && (
        <div className="sheet-in">
          <div className="sheet-head">
            <h2>{title}</h2>
            <button type="button" className="round" onClick={close} aria-label={`Close ${title.toLowerCase()}`}>
              <Icon name="close" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
