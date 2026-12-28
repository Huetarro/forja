/** El curl predicador de Gym Sábado se separa del de entre semana sin tocar ningún peso. */
import 'fake-indexeddb/auto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { applyPredicadorDecathlon, PREDICADOR_DECATHLON } from './predicadorDecathlon'
import { DEFAULT_SETTINGS, type Exercise, type Routine, type Workout } from './schema'

const exercise = (id: string, name: string): Exercise => ({
  id,
  name,
  primaryMuscle: 'Bíceps',
  secondaryMuscles: [],
  equipment: 'Máquina',
  unilateral: false,
  unit: 'kg',
  fixedNotes: '',
  archived: false,
  createdAt: 1,
})
const routine = (id: string, name: string): Routine => ({
  id,
  name,
  color: 1,
  icon: 'dumbbell',
  notes: '',
  order: 0,
  archived: false,
  createdAt: 1,
})
const workout = (id: string, routineId: string, routineName: string): Workout => ({
  id,
  routineId,
  routineName,
  date: '2026-12-19',
  startedAt: 1,
  pauses: [],
  activeSeconds: 1,
  status: 'terminado',
  notes: '',
})
const planned = (id: string, routineId: string, exerciseId: string) =>
  db.routineExercises.add({ id, routineId, exerciseId, order: 0, notes: '', sets: ['normal'] })
async function done(workoutId: string, exerciseId: string, weight: number) {
  const id = `we-${workoutId}`
  await db.workoutExercises.add({ id, workoutId, exerciseId, order: 0, notes: '' })
  await db.workoutSets.add({
    id: `s-${workoutId}`,
    workoutExerciseId: id,
    workoutId,
    order: 0,
    type: 'normal',
    weight,
    reps: 10,
    completed: true,
    drops: [],
  })
}

describe('curl predicador de Decathlon', () => {
  beforeEach(async () => {
    await db.open()
    for (const t of db.tables) await t.clear()
    await db.settings.put({ ...DEFAULT_SETTINGS, onboarded: true })
    await db.routines.bulkAdd([routine('sab', 'Gym Sábado'), routine('tir', 'Tirón')])
    await db.exercises.add(exercise('cp', 'Curl predicador'))
    await planned('r-sab', 'sab', 'cp')
    await db.workouts.add(workout('w-sab', 'sab', 'Gym Sábado'))
    await done('w-sab', 'cp', 45)
  })
  afterAll(() => db.close())

  it('compartido con otra rutina: crea uno propio y reparte el historial', async () => {
    await planned('r-tir', 'tir', 'cp')
    await db.workouts.add(workout('w-tir', 'tir', 'Tirón'))
    await done('w-tir', 'cp', 15)
    const setsBefore = await db.workoutSets.toArray()

    expect(await applyPredicadorDecathlon()).toBe(true)
    const own = (await db.exercises.toArray()).find((e) => e.name === PREDICADOR_DECATHLON)
    expect(own).toMatchObject({ primaryMuscle: 'Bíceps', equipment: 'Máquina', unit: 'kg' })
    expect((await db.exercises.get('cp'))?.name).toBe('Curl predicador')
    expect((await db.routineExercises.get('r-sab'))?.exerciseId).toBe(own?.id)
    expect((await db.workoutExercises.get('we-w-sab'))?.exerciseId).toBe(own?.id)
    expect((await db.routineExercises.get('r-tir'))?.exerciseId).toBe('cp')
    expect((await db.workoutExercises.get('we-w-tir'))?.exerciseId).toBe('cp')
    expect(await db.workoutSets.toArray()).toEqual(setsBefore)
  })

  it('usado solo en Gym Sábado: cambia el nombre y conserva el historial', async () => {
    expect(await applyPredicadorDecathlon()).toBe(true)
    expect(await db.exercises.toArray()).toEqual([
      { ...exercise('cp', 'Curl predicador'), name: PREDICADOR_DECATHLON },
    ])
    expect((await db.workoutExercises.get('we-w-sab'))?.exerciseId).toBe('cp')
  })

  it('si Dani ya lo creó a mano, usa ese y no lo duplica', async () => {
    await db.exercises.add(exercise('dec', 'Curl predicador Decathlon'))
    expect(await applyPredicadorDecathlon()).toBe(true)
    expect(await db.exercises.count()).toBe(2)
    expect((await db.workoutExercises.get('we-w-sab'))?.exerciseId).toBe('dec')
  })

  it('solo se aplica una vez, y sin Gym Sábado no toca nada', async () => {
    expect(await applyPredicadorDecathlon()).toBe(true)
    expect(await applyPredicadorDecathlon()).toBe(false)

    for (const t of db.tables) await t.clear()
    await db.settings.put({ ...DEFAULT_SETTINGS, onboarded: true })
    await db.routines.add(routine('tir', 'Tirón'))
    await db.exercises.add(exercise('cp', 'Curl predicador'))
    await planned('r-tir', 'tir', 'cp')
    expect(await applyPredicadorDecathlon()).toBe(false)
    expect((await db.exercises.get('cp'))?.name).toBe('Curl predicador')
    expect((await db.settings.get('app'))?.predicadorDecathlonAt).toBeUndefined()
  })
})
