const paths = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4.5 4.5',
  bag: 'M5 8h14l1 12H4L5 8Zm4 0V6.5a3 3 0 0 1 6 0V8',
  menu: 'M3 7h18M3 12h18M3 17h12',
  close: 'm6 6 12 12M18 6 6 18',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4.5l3 1.8',
  pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21Zm0-9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  filter: 'M4 7h16M7 12h10M10 17h4',
  plus: 'M12 5v14M5 12h14',
  bin: 'M5 7h14M10 7V5h4v2m-7 0 1 13h8l1-13',
  bakery: 'M5 20V11a7 7 0 0 1 14 0v9ZM8.500 20v-8.500a3.500 3.500 0 0 1 7 0V20',
  candy: 'M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9ZM8 10 3 7.500v9L8 14m8-4 5-2.500v9L16 14',
  'ice-cream':
    'M6 11a6 6 0 0 1 12 0c0 1.700-2 1.700-3 .700-1 1.300-2.600 1.300-3.200 0-.9 1.300-2.600 1.300-3.300 0C7.500 12.700 6 12.700 6 11Zm1.700 2L12 21l4.300-8',
} as const;
export type IconName = keyof typeof paths;
export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={paths[name]} />
  </svg>
);
