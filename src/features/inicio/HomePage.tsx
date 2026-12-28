import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Archive, Dumbbell, FolderOpen, Footprints, Plus, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  useLastWorkoutDates,
  usePrograms,
  useRoutineExerciseCounts,
  useRoutines,
} from '@/db/routines'
import { useSettings } from '@/db/settings'
import { capitalize, longDate, todayLocal } from '@/domain/dates'
import { planForDate } from '@/domain/weekPlan'
import { ProgramsSheet } from '@/features/rutinas/ProgramsSheet'
import { RoutineMetaSheet } from '@/features/rutinas/RoutineMetaSheet'
import { TodayCard } from './NextRoutineCard'
import { DeloadCard } from './DeloadCard'
import { ActiveWorkoutCard } from './ActiveWorkoutCard'
import { BackupWarning } from './BackupWarning'
import { TodayChecks } from './TodayChecks'
import { BodyWeightCard } from './BodyWeightCard'
import { WeekHero } from './WeekHero'
import { useActiveWorkout } from '@/db/workouts'
import { RoutineList } from './RoutineList'

export default function HomePage() {
  const navigate = useNavigate()
  const settings = useSettings()
  const routines = useRoutines(true)
  const programs = usePrograms(true)
  const counts = useRoutineExerciseCounts()
  const lastDates = useLastWorkoutDates()
  const active = useActiveWorkout()
  const [creating, setCreating] = useState(false)
  const [managingPrograms, setManagingPrograms] = useState(false)

  const loaded = routines && programs && counts && lastDates && settings
  const activePrograms = programs?.filter((p) => !p.archived) ?? []
  const visibleRoutines =
    routines?.filter(
      (r) => !r.archived && (!r.programId || activePrograms.some((p) => p.id === r.programId)),
    ) ?? []
  // "Te toca hoy" según el día de la semana (plan semanal)
  const today = planForDate(settings?.weekPlan, todayLocal())
  const todayRoutine =
    today?.kind === 'rutina'
      ? routines?.find((r) => r.id === today.routineId && !r.archived)
      : undefined
  const showToday = today !== null || visibleRoutines.length > 0

  return (
    <>
      <header className="flex items-baseline justify-between gap-3 pt-3 pb-5">
        <h1 className="truncate text-body font-semibold">Hola, {settings?.userName ?? ''}</h1>
        <span className="shrink-0 text-footnote text-ink-2">
          {capitalize(longDate(todayLocal()))}
        </span>
      </header>

      {loaded && (
        <div className="space-y-6">
          <WeekHero />

          {active && <ActiveWorkoutCard workout={active} />}

          {!active && showToday && (
            <TodayCard
              plan={today}
              routine={todayRoutine}
              exerciseCount={todayRoutine ? (counts.get(todayRoutine.id) ?? 0) : 0}
            />
          )}

          <DeloadCard />

          {visibleRoutines.length === 0 ? (
            <EmptyState
              icon={Dumbbell}
              title="Crea tu primera rutina"
              text="Monta tus rutinas con los ejercicios que haces y empieza a apuntar cada serie."
              action={<Button onClick={() => setCreating(true)}>Crear rutina</Button>}
            />
          ) : (
            <RoutineList
              routines={visibleRoutines}
              programs={activePrograms}
              counts={counts}
              lastDates={lastDates}
            />
          )}

          <BodyWeightCard />
          <TodayChecks />

          <BackupWarning />

          <div className="lista">
            <QuickAction icon={Plus} onClick={() => setCreating(true)}>
              Nueva rutina
            </QuickAction>
            <QuickAction icon={Footprints} to="/running?nueva=1">
              Registrar carrera
            </QuickAction>
            <QuickAction icon={Dumbbell} to="/ejercicios">
              Ejercicios
            </QuickAction>
            <QuickAction icon={FolderOpen} onClick={() => setManagingPrograms(true)}>
              Programas
            </QuickAction>
            <QuickAction icon={Archive} to="/archivados">
              Archivados
            </QuickAction>
          </div>
        </div>
      )}

      <RoutineMetaSheet
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => navigate(`/rutinas/${id}/editar`)}
      />
      <ProgramsSheet open={managingPrograms} onClose={() => setManagingPrograms(false)} />
    </>
  )
}

function QuickAction({
  icon: Icon,
  children,
  to,
  onClick,
}: {
  icon: LucideIcon
  children: ReactNode
  to?: string
  onClick?: () => void
}) {
  const cls = 'flex min-h-14 w-full items-center gap-3 px-4 text-body active:bg-fill'
  const content = (
    <>
      <Icon size={20} className="text-accent-ink" aria-hidden />
      {children}
    </>
  )
  return to ? (
    <Link to={to} className={cls}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {content}
    </button>
  )
}
