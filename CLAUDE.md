# Forja — guía del proyecto

App personal de gimnasio y running para iPhone (PWA instalada desde Safari). Interfaz en español de España. Usuario principal: Dani (no programa). Especificación completa y vinculante: [docs/ESPECIFICACION.md](docs/ESPECIFICACION.md), con los cambios de la v2 en [docs/CAMBIOS-V2.md](docs/CAMBIOS-V2.md) y de la v3 en [docs/CAMBIOS-V3.md](docs/CAMBIOS-V3.md).

**Diseño:** [DESIGN.md](DESIGN.md) es el sistema «Cuaderno» y manda sobre cualquier otra indicación de estilo; sustituye a la sección 3 de la especificación. **Excepción decidida por Dani (28 dic 2026, idea «Noche»): la app va siempre en oscuro**, sin selector de tema ni modo claro, y los colores vivos de la paleta (tono 3, con tinta `--on-color` encima) llevan las rutinas, el calendario y la pista del entreno. Lo pulsable sigue siendo azul.

## Stack

Vite + React + TypeScript estricto · Tailwind CSS v4 (tokens de DESIGN.md en `src/styles/tokens.css`, CSS literal de su sección 6 en `src/styles/cuaderno.css`, capa base) · HashRouter · Dexie + dexie-react-hooks · Zustand (solo UI) · Recharts (lazy) · date-fns/es · lucide-react · motion · dnd-kit · vite-plugin-pwa · html-to-image · Vitest · ESLint + Prettier · Playwright.

## Comandos (PowerShell)

- `npm run dev` — servidor de desarrollo
- `npm run build` — build de producción (incluye `tsc -b`)
- `npm run preview` — sirve el build en http://localhost:4173/forja/
- `npm run lint` · `npm run format`
- `npm run test` — tests unitarios (Vitest)
- `npm run test:e2e` — pruebas en navegador a 390×844 (Playwright, arranca `preview`)
- `npm run check` — comprobación completa antes de publicar (formato, lint, tests, build, e2e); se detiene al primer fallo
- `npm run icons` — regenera los PNG desde `public/icon.svg`
- `node scripts/screens.mjs [rutas]` y `node scripts/screens-flow.mjs` — capturas en `screens/` (con `preview` en marcha)

## Estructura

- `src/domain/` — funciones puras con tests `*.test.ts` al lado (fechas, unidades, cronómetro, superseries, búsqueda, tipos de serie, técnicas, plan semanal, descarga, km semanales, emparejado de nombres…).
- `src/db/` — esquema (`schema.ts`), Dexie (`db.ts`) y repositorios con hooks `useLiveQuery` (`library.ts`, `routines.ts`, `workouts.ts`, `summary.ts`, `days.ts`, `runs.ts`, `stats.ts`, `sample.ts`, `settings.ts`, `plan.ts`, `planV2.ts`, `snapshot.ts`).
- Migraciones: `db.ts` tiene `V1_STORES` (no tocar) y `version(2)` con copia interna previa (`snapshots`). Tests: `src/db/migration.test.ts` y `src/db/planV2.test.ts` (fake-indexeddb, datos de `v1Fixture.ts`); e2e `e2e/migracion.spec.ts` crea una base v1 real (`e2e/v1db.ts`). `version(3)` añade `Workout.cardio` (test en `src/db/migrationV3.test.ts`). Cualquier versión nueva necesita su propio test de migración.
- Plan v2: `planV2.ts` (datos + `loadPlanV2()` idempotente, `settings.planV2LoadedAt`); se lanza al arrancar con `src/app/useAutoLoadPlanV2.ts` si `planV2Pending`.
- Iconos de rutina: `src/lib/routineStyle.ts` (lucide + anatómicos propios de `src/components/icons/AnatomyIcons.tsx`: pecho, espalda, pierna, torso, abdomen; trazo `currentColor`). Las rutinas del plan pasaron a ellos con `applyAnatomyIcons()` (`planV2.ts`, una vez, marcado en `settings.routineIconsV2At`, solo si conservaban el icono original).
- Técnicas: rutina → `RoutineExercise` (`target`, `restSec`, `extras`, `negative`, `pause`); al empezar se copian al `WorkoutExercise` y `domain/workoutPlan.ts` crea las series (bajadas/mini-series en `drops`, descarga = mitad de series normales). Leyenda en `domain/techniques.ts`.
- Estadísticas: `useTrainingData()` carga todo normalizado (`SessionData`) y las pestañas calculan con `src/domain/stats.ts`.
- Entreno: `src/features/entreno/` (ActiveWorkoutPage, WorkoutExercises → ExerciseBlock → SetRow). El mismo editor sirve para entrenos pasados (`mode="edit"`). Unilaterales: cada serie planificada = dos filas (`side` izq/der) con el mismo `order`.
- `src/components/ui/` — piezas reutilizables (BottomSheet, Overlays con confirmación y avisos con Deshacer, SortableList, Form, NavBar…).
- `src/features/<pantalla>/` — cada pantalla se carga con `React.lazy` desde `src/app/App.tsx`.
- `src/stores/ui.ts` — Zustand: `toast(text, undo?)` y `confirm({...})`.

## Gráficas

- Recharts solo en componentes cargados con `React.lazy` (p. ej. `RunCharts.tsx`); piezas comunes en `src/components/charts/`.
- Colores de gráfica: tokens `--chart-run` y `--chart-gym` (validados con la skill dataviz en oscuro). Un solo eje, sin leyenda si hay una serie, tooltip siempre y tabla `sr-only`.

## Convenciones

- Sin `any`. Componentes pequeños. Lógica de negocio en `src/domain/`.
- Todo `<button>` lleva `type` explícito (dentro de formularios, uno sin tipo envía el formulario).
- Formularios en hojas: el estado vive en un hijo de `BottomSheet` (se desmonta al cerrar y se reinicia solo); el botón de la cabecera usa `type="submit" form="<id>"`.
- Datos solo en IndexedDB. Migraciones Dexie versionadas: nunca borrar datos; añadir `version(n+1)` con `upgrade()`.
- Fechas locales `YYYY-MM-DD` (Europe/Madrid), semana lunes-domingo (`src/domain/dates.ts`).
- Reglas de "Sube peso" en un único archivo: `src/domain/progressionRules.ts` (v2: tope del rango; "Tope alcanzado" sin kg; ignora la descarga).
- Nada de `autoFocus` ni `.focus()` automáticos: el teclado solo se abre al tocar un campo (`src/lib/keyboard.ts`).
- Nada puede quitar el foco mientras se teclea: `hideKeyboard()` solo al cerrar una hoja o tocar fuera, nunca en un render. `e2e/teclado.spec.ts` lo comprueba tecla a tecla (`.fill()` no detecta este fallo).
- `NumberField` guarda con retardo: en un e2e, haz `blur()` antes de recargar la página.
- En scripts de comprobación, no encadenar `npm run check | tail` con `&&`: la tubería oculta el fallo. Publicar solo si `npm run check` sale con código 0.
- Al editar archivos con tildes desde PowerShell, usar las herramientas de edición (no `Get-Content`/`Set-Content`, que rompen el UTF-8).
- `base` de Vite = `/forja/`. La URL https://huetarro.github.io/forja/ no debe cambiar nunca.
- Despliegue: push a `main` → GitHub Actions → Pages. Antes de subir, build limpio (borrar `node_modules/.tmp`).

## Fase actual

- Fase 1 (Base): terminada.
- Fase 2 (Biblioteca, rutinas y programas): terminada.
- Fase 3 (Entreno en curso, cierre, resumen, compartir, historial): terminada.
- Fase 4 (Calendario, registro diario, racha, mapa de calor): terminada.
- Fase 5 (Running): terminada.
- Fase 6 (Estadísticas, figura muscular, récords, calculadora 1RM): terminada.
- Fase 7 (Ajustes, copias JSON/CSV, datos de ejemplo, borrar todo, pulido y pruebas finales): terminada.

- v2 (CAMBIOS-V2): terminada.
- v3 (CAMBIOS-V3): terminada. Versión 3.0.0: arreglo del teclado, sin RIR, cardio y rediseño «Cuaderno».
- v3.1.0 (13 dic 2026): fotos (galería con todas en Estadísticas › Cuerpo, visor a pantalla completa `components/ui/PhotoViewer.tsx` con pellizco, doble toque y deslizar; cada foto se guarda por separado y, si no se puede comprimir, se guarda la original); serie anterior y «Sube peso» de la misma rutina (`domain/sameRoutine.ts`, si no hay, de cualquiera); «Aductor en máquina» en libras (cambio de un solo uso `applyAdductorLb`, `settings.adductorLbAt`); CSP en el HTML publicado (plugin `forja-csp` de `vite.config.ts`: si se añade un script en línea o un recurso externo, revisarla).
- v3.2.0 (28 dic 2026): cabeceras fijas por debajo de la franja del reloj del iPhone (`env(safe-area-inset-top)`; toda barra `sticky`/`fixed` arriba debe contarla, lo comprueba `e2e/iphone.spec.ts`); `BottomSheet` se ajusta a la zona visible con el teclado abierto (`lib/useFitVisibleViewport.ts`) y admite `footer` con el botón principal siempre a la vista; `DayLog.sport` (opcional, sin índice, no cambia la versión de Dexie): deporte marcado a mano en la hoja del día, cuenta en calendario, mapa de calor y racha, excluye el descanso; «Curl predicador de Decathlon» separado del de entre semana (cambio de un solo uso `db/predicadorDecathlon.ts`, `settings.predicadorDecathlonAt`); repaso de DESIGN.md: listas con `.lista` (radio 14, filas de 56, separador tras el icono) y zonas táctiles de 44 px con `.toque`.
- v4.0.0 (28 dic 2026): rediseño «Noche». Inicio abre con los últimos 7 días en barras de color (`inicio/WeekHero.tsx`); en el entreno la serie que toca va en grande (`domain/currentSet.ts` decide cuál; `SetRow` con `current`: **mismo árbol de elementos en los dos tamaños, solo cambian clases y `order`**, para no remontar campos ni cerrar el teclado); el calendario rellena cada día con el color de lo hecho y añade el reparto del mes (`calendario/MonthSplit.tsx`). `settings.theme` se conserva en los datos sin uso, por las copias antiguas.

Formato de copia: `src/domain/backup.ts` (`BACKUP_VERSION` = 3, acepta 1 y 2); si cambia el esquema de Dexie, subir la versión de copia y aceptar las anteriores al importar.
