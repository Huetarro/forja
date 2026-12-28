import type { RangeData } from '@/db/days'
import type { LocalDate } from '@/domain/dates'
import { formatDuration } from '@/domain/timer'
import { routineColor } from '@/lib/routineStyle'

/** Reparto del mes: el tiempo de cada rutina y de running, a escala. Sirve también de leyenda. */
export function MonthSplit({ data, inMonth }: { data: RangeData; inMonth: Set<LocalDate> }) {
  const parts = new Map<string, { name: string; color: string; seconds: number }>()
  const add = (key: string, name: string, color: string, seconds: number) => {
    const p = parts.get(key)
    if (p) p.seconds += seconds
    else parts.set(key, { name, color, seconds })
  }
  for (const w of data.workouts)
    if (inMonth.has(w.date))
      add(
        w.routineId,
        w.routineName,
        routineColor(data.routineColors.get(w.routineId) ?? 10),
        w.activeSeconds,
      )
  for (const r of data.runs)
    if (inMonth.has(r.date)) add('running', 'Running', 'var(--run)', r.durationSec)
  const list = [...parts.entries()].sort((a, b) => b[1].seconds - a[1].seconds)
  const total = list.reduce((t, [, p]) => t + p.seconds, 0)
  if (total === 0) return null

  return (
    <section className="mt-6 rounded-card bg-card p-5" aria-label="Reparto del mes">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-body font-semibold">Reparto del mes</h2>
        <span className="tnum text-footnote text-ink-2">{formatDuration(total)}</span>
      </div>
      <div className="mt-3 flex h-8 gap-[3px] overflow-hidden rounded-[10px]" aria-hidden>
        {list.map(([key, p]) => (
          <span key={key} className="min-w-1" style={{ flex: p.seconds, background: p.color }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {list.map(([key, p]) => (
          <li key={key} className="flex items-center gap-1.5 text-footnote text-ink-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: p.color }}
              aria-hidden
            />
            {p.name}
            <span className="tnum sr-only">{formatDuration(p.seconds)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
