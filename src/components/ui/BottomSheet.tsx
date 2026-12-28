import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'motion/react'
import { hideKeyboard } from '@/lib/keyboard'
import { useFitVisibleViewport } from '@/lib/useFitVisibleViewport'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** Botón a la derecha de la cabecera (p. ej. "Guardar"). Sin él, se muestra "Hecho". */
  action?: ReactNode
  /** Botón principal siempre a la vista, abajo (p. ej. "Guardar entreno"). */
  footer?: ReactNode
  /** Altura completa (para listas largas). */
  tall?: boolean
}

/**
 * Hoja inferior al estilo iOS. Se cierra tocando fuera, deslizando hacia abajo o con
 * "Hecho"/"Cerrar"; al cerrarse oculta el teclado. Nunca da el foco a un campo por su cuenta.
 */
export function BottomSheet({ open, onClose, title, children, action, footer, tall }: Props) {
  const reduce = useReducedMotion()
  const titleId = useId()
  const controls = useDragControls()
  const scrollRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  useFitVisibleViewport(frameRef, open)

  const close = () => {
    hideKeyboard()
    onClose()
  }

  // En una ref: `onClose` suele ser una función nueva en cada render y no debe relanzar el efecto
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // Solo depende de `open`: el teclado se oculta al cerrarse la hoja, nunca en un render cualquiera
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hideKeyboard()
        onCloseRef.current()
      }
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      hideKeyboard()
    }
  }, [open])

  /** Arrastre desde el contenido: solo si está arriba del todo y no se toca un control. */
  const grabFromContent = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement
    if (target.closest('button, a, input, textarea, select, [role="slider"], [data-no-drag]'))
      return
    if ((scrollRef.current?.scrollTop ?? 0) > 0) return
    controls.start(e)
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40">
          <motion.div
            className="absolute inset-0 bg-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={close}
          />
          {/* Marco del tamaño de la zona visible: con el teclado abierto, la hoja cabe entera */}
          <div ref={frameRef} className="pointer-events-none absolute inset-0">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              className={`pointer-events-auto absolute inset-x-0 bottom-0 mx-auto flex max-w-xl flex-col rounded-t-sheet bg-raised [--color-card:var(--sheet-well)] [--surface:var(--sheet-well)] shadow-[var(--sombra-pop)] ${tall ? 'h-[92%]' : 'max-h-[92%]'}`}
              initial={reduce ? { opacity: 0 } : { y: '100%' }}
              animate={reduce ? { opacity: 1 } : { y: 0 }}
              exit={reduce ? { opacity: 0 } : { y: '100%' }}
              transition={{ type: 'tween', duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              drag={reduce ? false : 'y'}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              dragListener={false}
              dragControls={controls}
              dragSnapToOrigin
              onDragEnd={(_, info) => {
                if (info.offset.y > 120 || info.velocity.y > 600) close()
              }}
            >
              <SheetHeader
                onGrab={(e) => {
                  if (!(e.target as HTMLElement).closest('button, a, input')) controls.start(e)
                }}
                titleId={titleId}
                title={title}
                onClose={close}
                action={action}
                closeOnly={footer !== undefined}
              />
              <div
                ref={scrollRef}
                onPointerDown={grabFromContent}
                className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 ${footer ? '' : 'pb-safe'}`}
              >
                <div className="pb-6">{children}</div>
              </div>
              {footer && (
                <div className="pb-safe shrink-0 border-t border-sep">
                  <div className="px-4 py-3">{footer}</div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

function SheetHeader({
  onGrab,
  titleId,
  title,
  onClose,
  action,
  closeOnly,
}: {
  onGrab: (e: React.PointerEvent) => void
  titleId: string
  title: string
  onClose: () => void
  action?: ReactNode
  /** Solo "Cerrar": la acción principal está en el pie de la hoja */
  closeOnly: boolean
}) {
  return (
    <div className="shrink-0 touch-none px-2 pt-2" onPointerDown={onGrab}>
      <div className="mx-auto mb-1 h-[5px] w-9 rounded-full bg-fill-strong" aria-hidden />
      <div className="grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="justify-self-start">
          {(action || closeOnly) && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-touch px-3 text-body text-accent-ink"
            >
              Cerrar
            </button>
          )}
        </div>
        <h2 id={titleId} className="max-w-[55vw] truncate text-body font-semibold">
          {title}
        </h2>
        <div className="justify-self-end">
          {action ??
            (!closeOnly && (
              <button
                type="button"
                onClick={onClose}
                className="min-h-touch px-3 text-body font-semibold text-accent-ink"
              >
                Hecho
              </button>
            ))}
        </div>
      </div>
    </div>
  )
}
