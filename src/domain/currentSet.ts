/** Qué serie toca ahora en un entreno en curso. Funciones puras. */
import { supersetPosition } from './supersets'

interface Item {
  id: string
  supersetId?: string
}
interface SetLike {
  id: string
  workoutExerciseId: string
  completed: boolean
}

/**
 * Serie que toca: la primera sin hacer del ejercicio en el que se está. Se sigue en el
 * último ejercicio apuntado (`lastDoneId`) aunque no vaya en orden; en una superserie se
 * alterna con la pareja. Si ya está completo, la primera pendiente del entreno.
 * `sets` viene en el orden en que se muestran.
 */
export function currentSetId(
  items: readonly Item[],
  sets: readonly SetLike[],
  lastDoneId: string | null,
): string | null {
  const of = (id: string) => sets.filter((s) => s.workoutExerciseId === id)
  const pending = (id: string) => of(id).find((s) => !s.completed)
  const last = items.findIndex((i) => i.id === lastDoneId)
  const start =
    last >= 0 && group(items, last).some((i) => pending(i.id))
      ? last
      : items.findIndex((i) => pending(i.id))
  if (start < 0) return null
  const done = (id: string) => of(id).filter((s) => s.completed).length
  const next = group(items, start)
    .filter((i) => pending(i.id))
    .reduce((a, b) => (done(b.id) < done(a.id) ? b : a))
  return pending(next.id)?.id ?? null
}

/** Ejercicios de la misma superserie (o solo él). */
function group(items: readonly Item[], index: number): Item[] {
  const it = items[index]
  if (!it) return []
  if (!it.supersetId || supersetPosition(items, index) === 'none') return [it]
  return items.filter((x) => x.supersetId === it.supersetId)
}
