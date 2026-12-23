import Link from 'next/link';
import type { ComponentProps } from 'react';

const base = 'inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors duration-200 disabled:opacity-45 disabled:pointer-events-none select-none';
const looks = {
  primary: 'slant-end bg-sakura text-void hover:bg-white focus-visible:bg-white focus-visible:outline-none',
  glass: 'slant-end bg-[var(--hue)] text-[var(--ground)] hover:bg-[var(--ink)] focus-visible:bg-[var(--ink)] focus-visible:outline-none',
  solid: 'rounded-sm bg-ash text-bone hover:bg-line',
  plain: 'rounded-sm text-smoke hover:text-bone hover:bg-ash',
  danger: 'rounded-sm bg-ash text-alarm hover:bg-alarm hover:text-void',
};
const sizes = { sm: 'h-9 px-3.5 text-sm', md: 'h-11 px-5 text-[15px]', lg: 'h-14 px-7 text-base' };
type Look = { look?: keyof typeof looks; size?: keyof typeof sizes };

export const buttonClass = ({ look = 'solid', size = 'md' }: Look = {}, extra = '') =>
  `${base} ${looks[look]} ${sizes[size]} ${look === 'primary' || look === 'glass' ? (size === 'lg' ? 'pr-11' : 'pr-8') : ''} ${extra}`;

export function Button({ look, size, className, busy, children, disabled, ...props }: Look & { busy?: boolean } & ComponentProps<'button'>) {
  return (
    <button type="button" {...props} disabled={disabled || busy} aria-busy={busy || undefined} className={buttonClass({ look, size }, className)}>
      {children}
    </button>
  );
}

export function ButtonLink({ look, size, className, ...props }: Look & ComponentProps<typeof Link>) {
  return <Link {...props} className={buttonClass({ look, size }, className)} />;
}
