/** «Aductor en máquina» pasa a libras una sola vez, con lo apuntado convertido. */
import 'fake-indexeddb/auto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { db } from './db'
import { applyAdductorLb } from './planV2'
import { DEFAULT_SETTINGS, type Exercise } from './schema'

const exercise = (id: string, name: string): Exercise => ({
  id,
  name,
  primaryMuscle: 'Aductores',
  secondaryMuscles: [],
  equipment: 'Máquina',
  unilateral: false,
  unit: 'kg',
  fixedNotes: '',
  archived: false,
  createdAt: 1,
})

describe('aductor en libras', () => {
  beforeAll(async () => {
    await db.open()
    await db.settings.put({ ...DEFAULT_SETTINGS, onboarded: true })
    await db.exercises.bulkAdd([
      exercise('adu', 'Aductor en máquina'),
      exercise('otro', 'Abductor en máquina'),
    ])
    await db.workoutExercises.bulkAdd([
      { id: 'we1', workoutId: 'w1', exerciseId: 'adu', order: 0, notes: '' },
      { id: 'we2', workoutId: 'w1', exerciseId: 'otro', order: 1, notes: '' },
    ])
    await db.workoutSets.bulkAdd([
      // 45,4 kg es lo que Dani apuntaba al convertir 100 lb a mano
      {
        id: 's1',
        workoutExerciseId: 'we1',
        workoutId: 'w1',
        order: 0,
        type: 'normal',
        weight: 45.4,
        reps: 12,
        completed: true,
        drops: [{ weight: 36.3, reps: 8 }],
      },
      {
        id: 's2',
        workoutExerciseId: 'we1',
        workoutId: 'w1',
        order: 1,
        type: 'normal',
        weight: null,
        reps: null,
        completed: false,
        drops: [],
      },
      {
        id: 's3',
        workoutExerciseId: 'we2',
        workoutId: 'w1',
        order: 0,
        type: 'normal',
        weight: 40,
        reps: 12,
        completed: true,
        drops: [],
      },
    ])
  })

  afterAll(() => db.close())

  it('convierte los kg apuntados a libras enteras y cambia la unidad', async () => {
    expect(await applyAdductorLb()).toBe(2)
    expect((await db.exercises.get('adu'))?.unit).toBe('lb')
    const s1 = await db.workoutSets.get('s1')
    expect(s1?.weight).toBe(100)
    expect(s1?.drops[0]?.weight).toBe(80)
    expect((await db.workoutSets.get('s2'))?.weight).toBeNull()
  })

  it('no toca otros ejercicios', async () => {
    expect((await db.exercises.get('otro'))?.unit).toBe('kg')
    expect((await db.workoutSets.get('s3'))?.weight).toBe(40)
  })

  it('solo se aplica una vez', async () => {
    expect(await applyAdductorLb()).toBe(0)
    expect((await db.workoutSets.get('s1'))?.weight).toBe(100)
    expect((await db.settings.get('app'))?.adductorLbAt).toBeTypeOf('number')
  })
})
