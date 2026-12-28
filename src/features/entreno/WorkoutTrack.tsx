import type { WorkoutExercise, WorkoutSet } from '@/db/schema'
import { isEffective } from '@/domain/setTypes'

/** El color de la rutina, alternando intensidad por ejercicio para ver dónde acaba cada uno. */
const TONES = [
  'var(--rutina, var(--tono-1))',
  'color-mix(in srgb, var(--rutina, var(--tono-1)) 78%, var(--bg))',
]

/** La pista del entreno: una casilla por serie, en su sitio. Hecha, con el color de la rutina; la siguiente, en blanco; pendiente, hueco. */
export function WorkoutTrack({
  exercises,
  sets,
}: {
  exercises: WorkoutExercise[]
  sets: WorkoutSet[]
}) {
  const cells = exercises.flatMap((we, i) =>
    sets
      .filter((s) => s.workoutExerciseId === we.id && isEffective(s.type))
      .map((s) => ({ id: s.id, done: s.completed, tone: TONES[i % TONES.length] })),
  )
  if (cells.length === 0) return null
  const next = cells.findIndex((c) => !c.done)
  const done = cells.filter((c) => c.done).length
  return (
    <div className="mt-2 flex items-center gap-2.5">
      <div
        className="pista min-w-0 flex-1"
        role="img"
        aria-label={`${done} de ${cells.length} series hechas`}
      >
        {cells.map((c, i) => (
          <span
            key={c.id}
            style={
              c.done || i === next
                ? ({ '--tono': c.done ? c.tone : 'var(--ink)' } as React.CSSProperties)
                : undefined
            }
          />
        ))}
      </div>
      <span className="tnum shrink-0 text-footnote text-ink-2" aria-hidden>
        {done}/{cells.length}
      </span>
    </div>
  )
}
