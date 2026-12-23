'use client';

import { useState } from 'react';
import type { Analytics } from '@/lib/data/account';

const date = (day: string, long = false) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: long ? 'long' : 'short', timeZone: 'UTC' });
const many = (n: number, word: string) => `${n.toLocaleString('en')} ${word}${n === 1 ? '' : 's'}`;

/** The top of the axis: a round number at or above the busiest day. */
function ceiling(max: number) {
  if (max <= 4) return 4;
  const unit = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 10].map((m) => m * unit).find((v) => v >= max) ?? max;
}

export function ViewsChart({ data, live }: { data: Analytics; live: boolean }) {
  const [on, setOn] = useState<number | null>(null);
  const { days, clicks, top } = data;
  const views = days.reduce((n, d) => n + d.views, 0);
  const max = ceiling(Math.max(...days.map((d) => d.views)));
  const active = on === null ? null : days[on];

  if (views === 0 && clicks === 0) {
    return (
      <section>
        <h2 className="display text-3xl">Visits</h2>
        <p className="mt-4 max-w-[56ch] text-smoke">{live ? 'Nobody has visited in the last 30 days. Share your link and the numbers will show up here.' : 'Visits are counted once your site is published.'}</p>
      </section>
    );
  }

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
        <h2 className="display text-3xl">Visits</h2>
        <p className="text-smoke">Last 30 days, UTC</p>
      </div>
      <p className="mt-4 text-lg"><span className="font-semibold">{many(views, 'view')}</span> and <span className="font-semibold">{many(clicks, 'click')}</span> on your links and projects.</p>

      <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_300px]">
        <figure>
          <div className="relative h-56" onPointerLeave={() => setOn(null)}>
            {[1, 0.5, 0].map((f) => (
              <div key={f} className="absolute inset-x-0 border-t border-ash" style={{ bottom: `${f * 100}%` }}>
                <span className="absolute -top-2.5 left-0 bg-void pr-2 text-xs text-smoke tabular-nums">{max * f}</span>
              </div>
            ))}
            <div className="absolute inset-0 left-10 flex" aria-hidden="true">
              {days.map((d, i) => (
                <div key={d.day} className="flex h-full flex-1 items-end justify-center px-px" onPointerEnter={() => setOn(i)}>
                  <div className={`w-full max-w-5 rounded-t-[4px] bg-sakura transition-opacity ${on !== null && on !== i ? 'opacity-45' : ''}`} style={{ height: `${(d.views / max) * 100}%`, minHeight: d.views ? 2 : 0 }} />
                </div>
              ))}
            </div>
            {active && on !== null && (
              <div className="pointer-events-none absolute top-0 left-10 right-0">
                <div className="absolute w-max bg-bone px-3 py-2 text-sm text-void" style={{ left: `${((on + 0.5) / days.length) * 100}%`, transform: `translateX(${on < 5 ? '-10%' : on > 24 ? '-90%' : '-50%'})` }}>
                  <strong>{many(active.views, 'view')}</strong> from {many(active.visitors, 'visitor')}<br />{date(active.day, true)}
                </div>
              </div>
            )}
          </div>
          <figcaption className="mt-2 flex justify-between pl-10 text-xs text-smoke"><span>{date(days[0]!.day)}</span><span>{date(days[15]!.day)}</span><span>Today</span></figcaption>
          <details className="mt-5 text-sm text-smoke">
            <summary className="w-max hover:text-bone">Show as a table</summary>
            <table className="mt-3 w-full max-w-md tabular-nums">
              <thead><tr className="text-left text-bone"><th className="py-1 font-medium">Day</th><th className="font-medium">Views</th><th className="font-medium">Visitors</th></tr></thead>
              <tbody>{[...days].reverse().map((d) => <tr key={d.day} className="border-t border-ash"><td className="py-1">{date(d.day)}</td><td>{d.views}</td><td>{d.visitors}</td></tr>)}</tbody>
            </table>
          </details>
        </figure>
        <div>
          <h3 className="font-semibold">Most clicked</h3>
          {top.length === 0 ? <p className="mt-3 text-smoke">No clicks yet.</p> : (
            <ol className="mt-3">
              {top.map((t) => <li key={t.kind + t.target} className="flex justify-between gap-4 border-t border-ash py-2.5 text-[15px]"><span className="min-w-0 truncate">{t.target}</span><span className="text-smoke tabular-nums">{t.clicks}</span></li>)}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
