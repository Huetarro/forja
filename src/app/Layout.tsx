import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { TabBar } from './TabBar'

export function Layout() {
  const location = useLocation()
  const reduce = useReducedMotion()
  // Cada pantalla nueva empieza arriba
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  return (
    <div className="pt-safe min-h-dvh">
      {/* Franja del reloj: el contenido pasa por debajo sin mezclarse con la hora */}
      <div
        className="fixed inset-x-0 top-0 z-10 h-[env(safe-area-inset-top)] bg-bg/80 backdrop-blur-[20px] backdrop-saturate-[1.8]"
        aria-hidden
      />
      <main className="px-safe mx-auto max-w-xl pb-[calc(84px+env(safe-area-inset-bottom))]">
        <motion.div
          key={location.pathname}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
        >
          <Suspense fallback={<div className="h-[60vh]" aria-busy="true" />}>
            <Outlet />
          </Suspense>
        </motion.div>
      </main>
      <TabBar />
    </div>
  )
}
