import { describe, expect, it } from 'vitest'
import { preferSameRoutine } from './sameRoutine'

const s = (routineId: string, routineName: string, kg: number) => ({
  workout: { routineId, routineName },
  kg,
})

describe('preferSameRoutine', () => {
  // La más reciente primero, como devuelve previousSessions
  const history = [
    s('lunes', 'Pecho, hombro y tríceps', 50),
    s('viernes', 'Pecho y espalda', 55),
    s('lunes', 'Pecho, hombro y tríceps', 47.5),
  ]

  it('usa la última vez en la misma rutina, no la última en general', () => {
    const r = preferSameRoutine(history, { routineId: 'viernes', routineName: 'Pecho y espalda' })
    expect(r.map((x) => x.kg)).toEqual([55])
  })

  it('reconoce la rutina por el nombre si cambió el id (p. ej. tras cargar un plan)', () => {
    const r = preferSameRoutine(history, { routineId: 'otro-id', routineName: 'pecho y espalda ' })
    expect(r.map((x) => x.kg)).toEqual([55])
  })

  it('si nunca se hizo en esta rutina, usa todo el historial', () => {
    const r = preferSameRoutine(history, { routineId: 'pierna', routineName: 'Pierna' })
    expect(r.map((x) => x.kg)).toEqual([50, 55, 47.5])
  })
})
