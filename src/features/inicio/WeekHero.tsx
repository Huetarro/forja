import type { CSSProperties } from 'react'
import { marksFor } from '@/features/calendario/dayMarks'
import { useRangeData, useStreak, useWeekTotals } from '@/db/days'
import { addDaysLocal, longDate, todayLocal } from '@/domain/dates'
import { formatDuration } from '@/domain/timer'
import { formatNumber } from '@/domain/units'
import { WEEKDAY_LABEL, weekdayOf } from '@/domain/weekPlan'
import { cn } from '@/lib/cn'
import { routineColor } from '@/lib/routineStyle'

const BAR_MAX = 168
const BAR_MIN = 28
const LETTER = ['', 'L', 'M', 'X', 'J', 'V', 'S', 'D']

interface Part {
  color: string
  seconds: number
}

/** El gesto de la app: los últimos 7 días a escala, cada entreno con el color de su rutina. */
export function WeekHero() {
  const today = todayLocal()
  const from = addDaysLocal(today, -6)
  const data = useRangeData(from, today)
  const totals = useWeekTotals(from)
  const streak = useStreak()
  if (!data || !totals || !streak) return <div className="h-[360px]" />

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysLocal(from, i)
    const m = marksFor(data, date)
    const parts: Part[] = [
      ...data.workouts
        .filter((w) => w.date === date)
        .map((w) => ({
          color: routineColor(data.routineColors.get(w.routineId) ?? 10),
          seconds: w.activeSeconds,
        })),
      ...data.runs
        .filter((r) => r.date === date)
        .map((r) => ({ color: 'var(--run)', seconds: r.durationSec })),
    ]
    if (m.sport) parts.push({ color: 'var(--sport)', seconds: 0 })
    return { date, m, parts, seconds: parts.reduce((t, p) => t + p.seconds, 0) }
  })
  const max = Math.max(1, ...days.map((d) => d.seconds))

  return (
    <section aria-label="Últimos 7 días">
      <h2 className="text-body font-normal text-ink-2">Últimos 7 días</h2>
      <p className="tnum font-display text-hero font-bold tracking-[-0.045em] whitespace-nowrap">
        {totals.seconds ? formatDuration(totals.seconds) : '0 min'}
      </p>

      <ol className="mt-5 grid grid-cols-7 gap-2">
        {days.map(({ date, m, parts, seconds }) => {
          const isToday = date === today
          const height = Math.max(BAR_MIN, Math.round((seconds / max) * BAR_MAX))
          const what = [
            m.workouts ? 'gimnasio' : null,
            m.runs ? 'running' : null,
            m.sport ? 'deporte' : null,
            m.rest ? 'descanso' : null,
            seconds ? formatDuration(seconds) : null,
          ].filter(Boolean)
          return (
            <li key={date} className="flex flex-col items-center gap-2">
              <span
                role="img"
                aria-label={[longDate(date), ...(what.length ? what : ['sin actividad'])].join(
                  ', ',
                )}
                className="flex w-full items-end"
                style={{ height: BAR_MAX }}
              >
                {parts.length > 0 ? (
                  <span
                    className="flex w-full flex-col gap-[2px] overflow-hidden rounded-md"
                    style={{ height }}
                  >
                    {parts.map((p, i) => (
                      <span
                        key={i}
                        className="min-h-2 w-full"
                        style={
                          { flexGrow: Math.max(1, p.seconds), background: p.color } as CSSProperties
                        }
                      />
                    ))}
                  </span>
                ) : (
                  <span
                    className={cn(
                      'w-full rounded-md',
                      isToday
                        ? 'h-7 border-[1.5px] border-dashed border-ink-2/70'
                        : m.rest
                          ? 'h-7 bg-rest'
                          : 'h-2 rounded-full bg-fill',
                    )}
                  />
                )}
              </span>
              <span
                aria-hidden
                title={WEEKDAY_LABEL[weekdayOf(date)]}
                className={cn('text-caption', isToday ? 'font-semibold text-ink' : 'text-ink-2')}
              >
                {isToday ? 'Hoy' : LETTER[weekdayOf(date)]}
              </span>
            </li>
          )
        })}
      </ol>

      <dl className="mt-5 flex justify-between gap-3">
        <Stat
          label="Racha"
          value={`${streak.current} ${streak.current === 1 ? 'semana' : 'semanas'}`}
        />
        <Stat label="Volumen" value={`${formatNumber(Math.round(totals.volumeKg), 0)} kg`} />
        <Stat label="Running" value={`${formatNumber(totals.km, 1)} km`} />
      </dl>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-caption text-ink-2">{label}</dt>
      <dd className="tnum text-body font-bold whitespace-nowrap">{value}</dd>
    </div>
  )
}
