import { useEffect } from 'react'
import { applyAdductorLb, applyAnatomyIcons, loadPlanV2 } from '@/db/planV2'
import { applyPredicadorDecathlon, PREDICADOR_DECATHLON } from '@/db/predicadorDecathlon'
import type { Settings } from '@/db/schema'
import { toast } from '@/stores/ui'

let started = false

/**
 * Carga de un solo uso del plan semanal al abrir la v2 en un móvil que ya tenía datos de
 * la v1. Es idempotente (se marca en Settings), así que repetirla no inserta nada.
 */
export function useAutoLoadPlanV2(settings: Settings | undefined): void {
  const pending = !!settings?.onboarded && !!settings.planV2Pending && !settings.planV2LoadedAt
  useEffect(() => {
    if (!pending || started) return
    started = true
    void loadPlanV2()
      .then((r) => {
        if (r.loaded) toast('Tu plan semanal ya está en la app')
      })
      .catch(() => toast('No se pudo cargar el plan semanal. Se intentará de nuevo.'))
      .finally(() => {
        started = false
      })
  }, [pending])
}

/** Aplica una vez los iconos anatómicos a las rutinas del plan ya cargado. */
export function useAnatomyIconsUpdate(settings: Settings | undefined): void {
  const pending = !!settings?.planV2LoadedAt && !settings.routineIconsV2At
  useEffect(() => {
    if (pending) void applyAnatomyIcons().catch(() => undefined)
  }, [pending])
}

/** Pasa una vez «Aductor en máquina» a libras (con lo ya apuntado convertido). */
export function useAdductorLbUpdate(settings: Settings | undefined): void {
  const pending = !!settings?.onboarded && !settings.adductorLbAt
  useEffect(() => {
    if (!pending) return
    void applyAdductorLb()
      .then((n) => {
        if (n > 0) toast('Aductor en máquina ahora va en libras')
      })
      .catch(() => undefined)
  }, [pending])
}

/** Separa una vez el curl predicador de Gym Sábado: es otra máquina, en otro gimnasio. */
export function usePredicadorDecathlonUpdate(settings: Settings | undefined): void {
  const pending = !!settings?.onboarded && !settings.predicadorDecathlonAt
  useEffect(() => {
    if (!pending) return
    void applyPredicadorDecathlon()
      .then((done) => {
        if (done) toast(`«${PREDICADOR_DECATHLON}» ya va por separado`)
      })
      .catch(() => undefined)
  }, [pending])
}
