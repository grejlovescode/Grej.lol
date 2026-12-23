'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';

const box = 'w-full rounded-sm bg-ash text-bone placeholder:text-smoke/70 border border-transparent transition-colors hover:border-line focus:border-sakura focus:outline-none aria-invalid:border-alarm';

type FieldProps = { label: string; hint?: ReactNode; error?: string | null };

function Shell({ label, hint, error, id, children, aside }: FieldProps & { id: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {aside}
      </div>
      {children}
      {error ? <p id={`${id}-note`} role="alert" className="text-sm text-alarm">{error}</p>
        : hint && <p id={`${id}-note`} className="text-sm text-smoke">{hint}</p>}
    </div>
  );
}

export function TextField({ label, hint, error, ...props }: FieldProps & Omit<ComponentProps<'input'>, 'id'>) {
  const id = useId();
  return (
    <Shell {...{ label, hint, error, id }}>
      <input id={id} type="text" {...props} aria-invalid={!!error || undefined} aria-describedby={error || hint ? `${id}-note` : undefined} className={`${box} h-11 px-3.5 text-[15px]`} />
    </Shell>
  );
}

export function TextArea({ label, hint, error, ...props }: FieldProps & Omit<ComponentProps<'textarea'>, 'id'>) {
  const id = useId();
  const used = typeof props.value === 'string' ? props.value.length : 0;
  const near = props.maxLength && used > props.maxLength * 0.8;
  return (
    <Shell {...{ label, hint, error, id }} aside={near ? <span className="text-sm tabular-nums text-smoke">{props.maxLength! - used} left</span> : undefined}>
      <textarea id={id} rows={5} {...props} aria-invalid={!!error || undefined} aria-describedby={error || hint ? `${id}-note` : undefined} className={`${box} resize-y px-3.5 py-2.5 text-[15px] leading-relaxed`} />
    </Shell>
  );
}

export function SelectField({ label, hint, error, options, ...props }: FieldProps & { options: Record<string, string> } & Omit<ComponentProps<'select'>, 'id'>) {
  const id = useId();
  return (
    <Shell {...{ label, hint, error, id }}>
      <select id={id} {...props} className={`${box} h-11 px-3 text-[15px]`}>
        {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </Shell>
  );
}

export function RangeField({ label, value, min, max, step, format, onChange }: {
  label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <Shell label={label} id={id} aside={<output htmlFor={id} className="text-sm tabular-nums text-smoke">{format(value)}</output>}>
      <input
        id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))} className="h-6 w-full accent-sakura"
      />
    </Shell>
  );
}

export function Switch({ label, checked, onChange, name, defaultChecked, hint }: {
  label: string; hint?: string; checked?: boolean; defaultChecked?: boolean; name?: string; onChange?: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-6 py-1.5">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-sm text-smoke">{hint}</span>}
      </span>
      <input
        type="checkbox" role="switch" name={name} checked={checked} defaultChecked={defaultChecked} onChange={onChange && ((e) => onChange(e.target.checked))}
        className="relative mt-0.5 h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-line transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-bone before:transition-transform checked:bg-sakura checked:before:translate-x-4 checked:before:bg-void"
      />
    </label>
  );
}

/** A small set of choices, all visible. Arrow keys move between them, as with any radio group. */
export function Choice<T extends string>({ label, value, options, onChange, columns }: {
  label: string; value: T; options: Record<T, ReactNode>; onChange: (v: T) => void; columns?: number;
}) {
  const id = useId();
  const entries = Object.entries(options) as [T, ReactNode][];
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="grid gap-px overflow-hidden rounded-sm bg-void" style={{ gridTemplateColumns: `repeat(${columns ?? entries.length}, minmax(0, 1fr))` }}>
        {entries.map(([key, text]) => (
          <label key={key} className="flex min-h-10 cursor-pointer items-center justify-center bg-ash px-2 py-1.5 text-center text-sm text-smoke transition-colors hover:text-bone has-checked:bg-bone has-checked:font-medium has-checked:text-void has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-sakura">
            <input type="radio" name={id} checked={value === key} onChange={() => onChange(key)} className="sr-only" />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const Note = ({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) => (
  <p role={tone === 'error' ? 'alert' : 'status'} className={`border-l-2 py-1 pl-3.5 text-[15px] ${{ info: 'border-smoke text-smoke', error: 'border-alarm text-alarm', success: 'border-moss text-moss' }[tone]}`}>
    {children}
  </p>
);
