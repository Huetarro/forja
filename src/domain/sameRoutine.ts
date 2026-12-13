/**
 * Historial de un ejercicio dentro del mismo tipo de entreno.
 *
 * Un ejercicio puede repetirse en dos rutinas (p. ej. press inclinado en Smith el lunes
 * de pecho-hombro-tríceps y el viernes de pecho-espalda), con pesos distintos. La serie
 * anterior y «Sube peso» deben salir de la última vez que se hizo en ESA rutina.
 * Si nunca se ha hecho en esa rutina, se usa el historial de cualquier rutina.
 */
export interface RoutineRef {
  routineId: string
  routineName: string
}

export function preferSameRoutine<T extends { workout: RoutineRef }>(
  sessions: readonly T[],
  current: RoutineRef,
): T[] {
  const name = current.routineName.trim().toLowerCase()
  const same = sessions.filter(
    (s) =>
      s.workout.routineId === current.routineId ||
      (name !== '' && s.workout.routineName.trim().toLowerCase() === name),
  )
  return same.length > 0 ? same : sessions.slice()
}
