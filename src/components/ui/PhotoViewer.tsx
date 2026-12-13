import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { capitalize, longDate, type LocalDate } from '@/domain/dates'
import { BlobImage } from './BlobImage'

export interface ViewerPhoto {
  id: string
  date: LocalDate
  image: Blob
}

interface Props {
  photos: readonly ViewerPhoto[]
  /** Índice de la foto abierta; null = visor cerrado. */
  index: number | null
  onIndexChange: (i: number) => void
  onClose: () => void
}

const MAX_SCALE = 5
const DOUBLE_TAP_SCALE = 2.5
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/**
 * Visor de fotos a pantalla completa: pellizcar para ampliar, doble toque para
 * ampliar o volver, arrastrar para moverse por la foto ampliada, deslizar a los
 * lados para pasar de foto y hacia abajo para cerrar.
 */
export function PhotoViewer({ photos, index, onIndexChange, onClose }: Props) {
  const open = index !== null && photos.length > 0
  const i = open ? clamp(index, 0, photos.length - 1) : 0
  const photo = open ? photos[i] : undefined

  const [view, setView] = useState({ scale: 1, x: 0, y: 0 })
  const [swipe, setSwipe] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{
    startScale: number
    startDist: number
    startX: number
    startY: number
    startView: { scale: number; x: number; y: number }
    moved: boolean
  } | null>(null)
  const lastTap = useRef(0)

  // Cada foto se abre sin zoom (al cambiar de foto o al volver a abrir el visor)
  const shownKey = open ? photo?.id : undefined
  const [lastKey, setLastKey] = useState(shownKey)
  if (shownKey !== lastKey) {
    setLastKey(shownKey)
    setView({ scale: 1, x: 0, y: 0 })
    setSwipe({ x: 0, y: 0 })
  }

  const go = (d: number) => {
    const n = i + d
    if (n >= 0 && n < photos.length) onIndexChange(n)
  }

  // Teclado (Escape y flechas) y bloqueo del scroll de fondo
  const goRef = useRef(go)
  const closeRef = useRef(onClose)
  useEffect(() => {
    goRef.current = go
    closeRef.current = onClose
  })
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current()
      } else if (e.key === 'ArrowLeft') goRef.current(-1)
      else if (e.key === 'ArrowRight') goRef.current(1)
    }
    document.addEventListener('keydown', onKey, true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prev
    }
  }, [open])

  if (!open || !photo) return null

  const dist = () => {
    const [a, b] = [...pointers.current.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 1
  }

  const startGesture = () => {
    const pts = [...pointers.current.values()]
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length
    gesture.current = {
      startScale: view.scale,
      startDist: dist(),
      startX: cx,
      startY: cy,
      startView: view,
      moved: gesture.current?.moved ?? false,
    }
  }

  const onPointerDown = (e: ReactPointerEvent) => {
    e.stopPropagation()
    if ((e.target as HTMLElement).closest('button')) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 1) gesture.current = null
    startGesture()
    setDragging(true)
  }

  const onPointerMove = (e: ReactPointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    const pts = [...pointers.current.values()]
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length
    const dx = cx - g.startX
    const dy = cy - g.startY
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) g.moved = true

    if (pts.length >= 2) {
      const scale = clamp((g.startScale * dist()) / g.startDist, 1, MAX_SCALE)
      setView({ scale, x: g.startView.x + dx, y: g.startView.y + dy })
    } else if (view.scale > 1) {
      setView({ scale: view.scale, x: g.startView.x + dx, y: g.startView.y + dy })
    } else {
      setSwipe({ x: dx, y: dy })
    }
  }

  const onPointerUp = (e: ReactPointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.delete(e.pointerId)
    const g = gesture.current
    if (pointers.current.size > 0) {
      startGesture()
      return
    }
    gesture.current = null
    setDragging(false)

    // Sin zoom: deslizar a los lados cambia de foto; hacia abajo, cierra
    if (view.scale <= 1.01) {
      const { x, y } = swipe
      setSwipe({ x: 0, y: 0 })
      if (view.scale !== 1) setView({ scale: 1, x: 0, y: 0 })
      if (Math.abs(x) > 60 && Math.abs(x) > Math.abs(y)) return go(x < 0 ? 1 : -1)
      if (y > 110 && y > Math.abs(x)) return onClose()
    }

    // Doble toque: ampliar donde se toca o volver al tamaño normal
    if (g && !g.moved) {
      const now = Date.now()
      if (now - lastTap.current < 300) {
        lastTap.current = 0
        if (view.scale > 1) setView({ scale: 1, x: 0, y: 0 })
        else {
          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
          const ox = e.clientX - (rect.left + rect.width / 2)
          const oy = e.clientY - (rect.top + rect.height / 2)
          setView({
            scale: DOUBLE_TAP_SCALE,
            x: -ox * (DOUBLE_TAP_SCALE - 1),
            y: -oy * (DOUBLE_TAP_SCALE - 1),
          })
        }
      } else lastTap.current = now
    }
  }

  const transform =
    view.scale > 1 || view.x !== 0 || view.y !== 0
      ? `translate(${view.x}px, ${view.y}px) scale(${view.scale})`
      : `translate(${swipe.x}px, ${Math.max(0, swipe.y)}px)`

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Foto del ${longDate(photo.date)}`}
      className="fixed inset-0 z-50 flex flex-col bg-black text-white"
      // El visor vive en un portal: sus toques no deben llegar a la hoja que lo abrió
      onClick={(e) => e.stopPropagation()}
    >
      <div className="pt-safe flex items-center justify-between gap-2 px-2 py-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar foto"
          className="grid size-11 place-items-center rounded-full bg-white/15"
        >
          <X size={22} />
        </button>
        <div className="min-w-0 text-center">
          <div className="truncate text-subhead font-semibold">
            {capitalize(longDate(photo.date))}
          </div>
          <div className="text-footnote text-white/70">
            {i + 1} de {photos.length}
          </div>
        </div>
        <div className="size-11" aria-hidden />
      </div>

      <div
        className="relative min-h-0 flex-1 touch-none overflow-hidden select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        data-no-drag
      >
        <BlobImage
          key={photo.id}
          blob={photo.image}
          alt={`Foto del ${longDate(photo.date)}`}
          draggable={false}
          className="size-full object-contain"
          style={{
            transform,
            transition: dragging ? 'none' : 'transform 200ms ease-out',
            willChange: 'transform',
          }}
        />
        {view.scale === 1 && (
          <>
            {i > 0 && (
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Foto anterior"
                className="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/15"
              >
                <ChevronLeft size={24} />
              </button>
            )}
            {i < photos.length - 1 && (
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Foto siguiente"
                className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/15"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </>
        )}
      </div>

      <p className="pb-safe px-4 py-3 text-center text-footnote text-white/60">
        Pellizca o toca dos veces para ampliar
      </p>
    </div>,
    document.body,
  )
}
