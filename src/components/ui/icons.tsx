import type { ReactNode } from 'react';

const paths = {
  up: <path d="m6 15 6-6 6 6" />, down: <path d="m6 9 6 6 6-6" />, left: <path d="m15 6-6 6 6 6" />, right: <path d="m9 6 6 6-6 6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />, plus: <path d="M12 5v14M5 12h14" />, check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
  eyeOff: <><path d="M4 4l16 16M9.6 5.8A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6.300 7.700A16.500 16.500 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9" /></>,
  trash: <path d="M4.500 7h15M10 4h4M6.500 7l.8 12.500h9.400L17.500 7M10 11v5M14 11v5" />,
  grip: <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth="2.600" />,
  undo: <path d="M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3" />, redo: <path d="m16 5 4 4-4 4M20 9H10a6 6 0 0 0 0 12h3" />,
  desktop: <path d="M3 5h18v11H3zM9 20h6M12 16v4" />, tablet: <path d="M6 3h12v18H6zM11 18h2" />, mobile: <path d="M8 3h8v18H8zM11.500 18h1" />,
  external: <path d="M13 5h6v6M19 5l-9 9M17 14v5H5V7h5" />, menu: <path d="M4 8h16M4 16h16" />, copy: <path d="M9 9h11v11H9zM5 15H4V4h11v1" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof paths;
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {paths[name]}
    </svg>
  );
}
