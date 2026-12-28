/**
 * Cambio de un solo uso (v3.2): el curl predicador de la rutina «Gym Sábado» es una máquina
 * distinta, en otro gimnasio, a la de entre semana. Pasa a ser un ejercicio propio para que
 * no compartan serie anterior, récords ni gráficas.
 *
 * - Si ese ejercicio solo se usa en Gym Sábado, se le cambia el nombre.
 * - Si también se usa en otras rutinas, se crea uno nuevo y solo se le pasa lo de Gym Sábado.
 *
 * No borra ni cambia ningún peso. Se marca en Settings (`predicadorDecathlonAt`) cuando se
 * aplica; si aún no hay nada que separar, no se marca y se vuelve a mirar al abrir la app.
 */
import { normalizeName } from '@/domain/planMatch'
import { db, newId } from './db'
import { DEFAULT_SETTINGS, type Settings } from './schema'

export const PREDICADOR_DECATHLON = 'Curl predicador de Decathlon'

const isSaturdayGym = (name: string) => normalizeName(name).includes('sabado')

/** Devuelve true si ha separado el ejercicio en esta llamada. */
export async function applyPredicadorDecathlon(): Promise<boolean> {
  return db.transaction(
    'rw',
    [db.settings, db.exercises, db.routines, db.routineExercises, db.workouts, db.workoutExercises],
    async () => {
      const settings: Settings = (await db.settings.get('app')) ?? DEFAULT_SETTINGS
      if (settings.predicadorDecathlonAt) return false

      const exercises = await db.exercises.toArray()
      const target = normalizeName(PREDICADOR_DECATHLON)
      const preachers = exercises.filter((e) => {
        const n = normalizeName(e.name)
        return n.includes('predicador') && n !== target
      })
      const ids = new Set(preachers.map((e) => e.id))
      if (ids.size === 0) return false

      const routineIds = new Set(
        (await db.routines.toArray()).filter((r) => isSaturdayGym(r.name)).map((r) => r.id),
      )
      const workoutIds = new Set(
        (await db.workouts.toArray())
          .filter((w) => routineIds.has(w.routineId) || isSaturdayGym(w.routineName))
          .map((w) => w.id),
      )
      const planned = (await db.routineExercises.toArray()).filter((r) => ids.has(r.exerciseId))
      const done = (await db.workoutExercises.toArray()).filter((w) => ids.has(w.exerciseId))
      const saturdayPlanned = planned.filter((r) => routineIds.has(r.routineId))
      const saturdayDone = done.filter((w) => workoutIds.has(w.workoutId))

      const used = new Set([...saturdayPlanned, ...saturdayDone].map((x) => x.exerciseId))
      const source = preachers.find((e) => used.has(e.id))
      if (!source) return false

      const existing = exercises.find((e) => normalizeName(e.name) === target)
      const elsewhere =
        planned.some((r) => r.exerciseId === source.id && !routineIds.has(r.routineId)) ||
        done.some((w) => w.exerciseId === source.id && !workoutIds.has(w.workoutId))

      if (!existing && !elsewhere && used.size === 1) {
        await db.exercises.update(source.id, { name: PREDICADOR_DECATHLON })
      } else {
        const exerciseId = existing?.id ?? newId()
        if (!existing)
          await db.exercises.add({
            ...source,
            id: exerciseId,
            name: PREDICADOR_DECATHLON,
            archived: false,
            createdAt: Date.now(),
          })
        for (const r of saturdayPlanned) await db.routineExercises.update(r.id, { exerciseId })
        for (const w of saturdayDone) await db.workoutExercises.update(w.id, { exerciseId })
      }
      await db.settings.put({ ...settings, id: 'app', predicadorDecathlonAt: Date.now() })
      return true
    },
  )
}
