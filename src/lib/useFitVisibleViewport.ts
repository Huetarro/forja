import { useEffect, type RefObject } from 'react'

/**
 * Ajusta un marco fijo a la zona que se ve de verdad. En el iPhone, al abrirse el teclado la
 * página no encoge: Safari la desplaza, y la cabecera y los botones de una hoja quedan fuera
 * de la pantalla. Escribe el estilo directamente, sin volver a pintar nada ni tocar el foco.
 */
export function useFitVisibleViewport(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const vv = window.visualViewport
    if (!active || !vv) return
    const fit = () => {
      const el = ref.current
      if (!el) return
      // El padre ocupa toda la pantalla; `innerHeight` no sirve, en iOS puede encoger también
      const full = el.parentElement?.clientHeight ?? window.innerHeight
      const hidden = full - vv.height
      // Con zoom de accesibilidad, o sin teclado, manda el tamaño normal de la pantalla
      if (vv.scale > 1.01 || (hidden < 1 && vv.offsetTop < 1)) {
        el.style.removeProperty('top')
        el.style.removeProperty('bottom')
        el.style.removeProperty('height')
        return
      }
      el.style.top = `${vv.offsetTop}px`
      el.style.bottom = 'auto'
      el.style.height = `${vv.height}px`
      const field = document.activeElement
      if (field instanceof HTMLElement && field.matches('input, textarea') && el.contains(field))
        field.scrollIntoView({ block: 'nearest' })
    }
    fit()
    vv.addEventListener('resize', fit)
    vv.addEventListener('scroll', fit)
    return () => {
      vv.removeEventListener('resize', fit)
      vv.removeEventListener('scroll', fit)
    }
  }, [ref, active])
}
