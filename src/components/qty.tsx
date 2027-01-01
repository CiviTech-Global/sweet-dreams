'use client';
export const Qty = ({
  value,
  set,
  name,
  min = 1,
  max = 50,
}: {
  value: number;
  set: (n: number) => void;
  name: string;
  min?: number;
  max?: number;
}) => (
  <span className="qty" role="group" aria-label={`Quantity of ${name}`}>
    <button type="button" onClick={() => set(value - 1)} disabled={value <= min} aria-label={`One fewer ${name}`}>
      −
    </button>
    <output aria-live="polite">{value}</output>
    <button type="button" onClick={() => set(value + 1)} disabled={value >= max} aria-label={`One more ${name}`}>
      +
    </button>
  </span>
);
