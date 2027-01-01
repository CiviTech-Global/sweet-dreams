'use client';
import { useEffect, useRef, useState } from 'react';
import type { CartLine } from '@/lib/types';
import { cart, openBasket } from './cart';
import { Icon } from './icons';
/** Adds to the basket and says so on the button, where the eye already is. */
export function Add({
  line,
  name,
  label = 'Add to basket',
  small = false,
  disabled = false,
  wide = false,
}: {
  line: CartLine;
  name: string;
  label?: string;
  small?: boolean;
  disabled?: boolean;
  wide?: boolean;
}) {
  const [done, set] = useState(false),
    t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <>
      <button
        type="button"
        className={`btn add ${small ? 'sm' : ''} ${wide ? 'wide' : ''} ${done ? 'done' : ''}`}
        disabled={disabled}
        onClick={() => {
          if (done) {
            openBasket();
            return;
          }
          cart.add(line);
          set(true);
          clearTimeout(t.current);
          t.current = setTimeout(() => set(false), 2600);
        }}
      >
        {done ? (
          <>
            <Icon name="check" size={20} /> In your basket
          </>
        ) : (
          label
        )}
        {!done && small && <span className="sr">: {name}</span>}
      </button>
      <span className="sr" role="status">
        {done ? `${name} added to your basket` : ''}
      </span>
    </>
  );
}
