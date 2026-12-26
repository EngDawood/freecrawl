'use client';

import { useEffect, useRef, useState } from 'react';
import type { Usage } from '@/query/dashboard.client';

/** Calls per day, stacked: successful below, failed on top. */

const HEIGHT = 200;
const LEFT = 40;
const BOTTOM = 22;
const TOP = 8;

type Day = Usage['days'][number];

const count = (n: number) => n.toLocaleString('en-US');

/** Whole-number ticks: calls cannot be fractions. */
function tickStep(max: number) {
  let size = 1;
  while (size * 20 < max) {
    size *= 10;
  }
  return [1, 2, 5].map((m) => m * size).find((s) => s * 4 >= max) ?? size * 10;
}

/** Rounded at the top end only, square where it meets what is below. */
function bar(
  x: number,
  width: number,
  from: number,
  to: number,
  round: boolean,
) {
  const r = round ? Math.max(0, Math.min(4, width / 2, from - to)) : 0;
  return `M${x} ${from}V${to + r}q0 ${-r} ${r} ${-r}h${width - 2 * r}q${r} 0 ${r} ${r}V${from}z`;
}

export function UsageChart({ days }: { days: Day[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  // Drawn at its real size, so text stays readable on a phone.
  useEffect(() => {
    if (!box.current) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry?.contentRect.width ?? 0)),
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const max = Math.max(...days.map((d) => d.ok + d.errors));
  const step = tickStep(max);
  const ceiling = Math.max(1, Math.ceil(max / step)) * step;
  const ticks = Array.from({ length: ceiling / step + 1 }, (_, i) => i * step);
  const y = (n: number) => TOP + (HEIGHT - TOP - BOTTOM) * (1 - n / ceiling);
  const slot = (width - LEFT) / days.length;
  const barWidth = Math.min(24, Math.max(1.5, slot * 0.7));
  const week = days.length <= 7;
  const shown = active === null ? null : days[active];

  return (
    <div className="relative min-h-[200px]" ref={box}>
      {width > 0 && (
        <svg
          aria-label="Calls per day"
          className="absolute block text-[11px] tabular-nums"
          height={HEIGHT}
          role="group"
          width={width}
        >
          {ticks.map((n) => (
            <g key={n}>
              <line
                className="stroke-border"
                x1={LEFT}
                x2={width}
                y1={y(n)}
                y2={y(n)}
              />
              <text
                className="fill-muted-foreground"
                textAnchor="end"
                x={LEFT - 8}
                y={y(n) + 4}
              >
                {count(n)}
              </text>
            </g>
          ))}
          {days.map((d, i) => {
            const start = LEFT + i * slot;
            const x = start + (slot - barWidth) / 2;
            const total = d.ok + d.errors;
            const base = y(d.ok) - (d.ok ? 2 : 0);
            return (
              <g key={d.day}>
                {d.ok > 0 && (
                  <path
                    className="fill-series-ok"
                    d={bar(x, barWidth, y(0), y(d.ok), !d.errors)}
                  />
                )}
                {d.errors > 0 && (
                  <path
                    className="fill-series-failed"
                    d={bar(
                      x,
                      barWidth,
                      base,
                      Math.min(y(total), base - 1),
                      true,
                    )}
                  />
                )}
                {/* biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: focus shows the day's numbers */}
                <rect
                  aria-label={`${d.day}: ${total} calls, ${d.errors} failed`}
                  className="fill-transparent outline-none hover:fill-foreground/5 focus-visible:fill-foreground/5"
                  height={HEIGHT - TOP - BOTTOM}
                  onBlur={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  role="img"
                  tabIndex={total ? 0 : -1}
                  width={slot}
                  x={start}
                  y={TOP}
                />
                {(week || i === 0 || i === days.length - 1) && (
                  <text
                    className="fill-muted-foreground"
                    textAnchor={week ? 'middle' : i ? 'end' : 'start'}
                    x={week ? start + slot / 2 : i ? width : LEFT}
                    y={HEIGHT - 4}
                  >
                    {d.day.slice(5)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {shown && active !== null && (
        // Beside the day, so that it never covers the bar it describes.
        <div
          className="pointer-events-none absolute top-0 whitespace-nowrap rounded-lg border bg-card px-3 py-2 text-xs shadow-lg"
          style={
            active < days.length / 2
              ? { left: LEFT + (active + 1) * slot + 4 }
              : { right: width - LEFT - active * slot + 4 }
          }
        >
          <div className="text-muted-foreground">{shown.day}</div>
          <div>
            <b>{count(shown.ok)}</b> successful
          </div>
          <div>
            <b>{count(shown.errors)}</b> failed
          </div>
        </div>
      )}
    </div>
  );
}
