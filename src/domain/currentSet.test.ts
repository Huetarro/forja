import { describe, expect, it } from 'vitest'
import { currentSetId } from './currentSet'

const sets = (we: string, ...done: boolean[]) =>
  done.map((completed, i) => ({ id: `${we}${i + 1}`, workoutExerciseId: we, completed }))

describe('serie que toca', () => {
  const items = [{ id: 'a' }, { id: 'b' }]
  it('al empezar, la primera', () => {
    expect(currentSetId(items, [...sets('a', false, false), ...sets('b', false)], null)).toBe('a1')
  })
  it('sigue en el ejercicio que se está haciendo, aunque no vaya en orden', () => {
    const s = [...sets('a', false, false), ...sets('b', true, false)]
    expect(currentSetId(items, s, 'b')).toBe('b2')
  })
  it('al acabar un ejercicio, la primera pendiente', () => {
    expect(currentSetId(items, [...sets('a', true, false), ...sets('b', true)], 'b')).toBe('a2')
  })
  it('en una superserie alterna con la pareja', () => {
    const ss = [
      { id: 'a', supersetId: 'x' },
      { id: 'b', supersetId: 'x' },
    ]
    expect(currentSetId(ss, [...sets('a', true, false), ...sets('b', false, false)], 'a')).toBe(
      'b1',
    )
    expect(currentSetId(ss, [...sets('a', true, false), ...sets('b', true, false)], 'b')).toBe('a2')
  })
  it('todo hecho: ninguna', () => {
    expect(currentSetId(items, [...sets('a', true), ...sets('b', true)], 'a')).toBeNull()
  })
})
