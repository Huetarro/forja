import { Fragment, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, ChevronRight, Dumbbell, Footprints, HeartPulse, X } from 'lucide-react'
import { BlobImage } from '@/components/ui/BlobImage'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { PhotoViewer } from '@/components/ui/PhotoViewer'
import { Group, Row, Switch, TextArea } from '@/components/ui/Form'
import {
  addPhoto,
  deletePhoto,
  setSport,
  updateDayLog,
  useDayLog,
  usePhotos,
  useRangeData,
  useSupplements,
} from '@/db/days'
import { formatCardio } from '@/domain/cardio'
import { capitalize, longDate, todayLocal, type LocalDate } from '@/domain/dates'
import { formatDuration } from '@/domain/timer'
import { formatNumber } from '@/domain/units'
import { routineColor } from '@/lib/routineStyle'
import { toast } from '@/stores/ui'
import { DecimalField, NutritionToggle, RestSegment, SupplementChips } from './DayFields'

/** Hoja de un día: actividad y registro diario. */
export function DaySheet({ date, onClose }: { date: LocalDate | null; onClose: () => void }) {
  return (
    <BottomSheet
      open={date !== null}
      onClose={onClose}
      title={date ? capitalize(longDate(date)) : ''}
      tall
    >
      {date && <DayContent date={date} />}
    </BottomSheet>
  )
}

function DayContent({ date }: { date: LocalDate }) {
  const log = useDayLog(date)
  const supplements = useSupplements()
  const range = useRangeData(date, date)
  const photos = usePhotos(date)
  const fileRef = useRef<HTMLInputElement>(null)
  const [viewing, setViewing] = useState<number | null>(null)
  if (!log || !supplements || !range || !photos) return null

  /** Guarda cada foto por separado: si una falla, las demás se guardan igual. */
  const onFiles = async (files: File[]) => {
    if (files.length === 0) return
    let failed = 0
    for (const f of files) {
      try {
        await addPhoto(date, f)
      } catch {
        failed++
      }
    }
    const ok = files.length - failed
    if (failed === 0) toast(ok === 1 ? 'Foto añadida' : `${ok} fotos añadidas`)
    else if (ok === 0)
      toast(failed === 1 ? 'No se pudo guardar la foto' : 'No se pudo guardar ninguna foto')
    else toast(`${ok} fotos añadidas; ${failed} no se pudieron guardar`)
  }

  const logged = range.workouts.length > 0 || range.runs.length > 0

  return (
    <div className="space-y-6 pt-2" key={date}>
      {/* Deporte sin entreno ni carrera apuntados: basta con marcarlo */}
      {!logged && date <= todayLocal() && (
        <Group footer="Para días sin entreno ni carrera apuntados. Cuenta en el calendario y en la racha.">
          <Row label="He hecho deporte">
            <Switch
              label="He hecho deporte"
              checked={log.sport === true}
              onChange={(sport) => void setSport(date, sport)}
            />
          </Row>
        </Group>
      )}

      {logged && (
        <Group title="Actividad">
          {range.workouts.map((w) => (
            <Fragment key={w.id}>
              <Link
                to={`/historial/${w.id}`}
                className="flex min-h-14 items-center gap-3 px-4 active:bg-fill"
              >
                <span
                  className="grid size-7 place-items-center rounded-md text-on-color"
                  style={{ background: routineColor(range.routineColors.get(w.routineId) ?? 10) }}
                >
                  <Dumbbell size={15} aria-hidden />
                </span>
                <span className="flex-1 truncate text-body">{w.routineName}</span>
                <span className="tnum text-footnote text-ink-2">
                  {formatDuration(w.activeSeconds)}
                </span>
                <ChevronRight size={18} className="text-ink-2" aria-hidden />
              </Link>
              {w.cardio && (
                <div className="flex min-h-14 items-center gap-3 px-4">
                  <span className="grid size-7 place-items-center rounded-md bg-fill text-cardio">
                    <HeartPulse size={15} aria-hidden />
                  </span>
                  <span className="flex-1 truncate text-body">Cardio</span>
                  <span className="tnum text-footnote text-ink-2">{formatCardio(w.cardio)}</span>
                </div>
              )}
            </Fragment>
          ))}
          {range.runs.map((r) => (
            <Link
              key={r.id}
              to={`/running/${r.id}`}
              className="flex min-h-14 items-center gap-3 px-4 active:bg-fill"
            >
              <span className="grid size-7 place-items-center rounded-md bg-run text-on-color">
                <Footprints size={15} aria-hidden />
              </span>
              <span className="flex-1 truncate text-body">Carrera</span>
              <span className="tnum text-footnote text-ink-2">
                {formatNumber(r.distanceKm, 2)} km
              </span>
              <ChevronRight size={18} className="text-ink-2" aria-hidden />
            </Link>
          ))}
        </Group>
      )}

      <RestSegment date={date} log={log} />

      <section>
        <h3 className="mb-2 text-footnote font-normal text-ink-2">Suplementos</h3>
        {supplements.length === 0 ? (
          <p className="px-4 text-subhead text-ink-2">
            No tienes suplementos activos. Añádelos en Ajustes.
          </p>
        ) : (
          <SupplementChips date={date} log={log} supplements={supplements} showAll />
        )}
      </section>

      <section>
        <h3 className="mb-2 text-footnote font-normal text-ink-2">Alimentación</h3>
        <NutritionToggle date={date} log={log} />
      </section>

      <Group>
        <Row label="Horas de sueño" htmlFor="day-sleep">
          <DecimalField
            key={`sleep-${date}`}
            id="day-sleep"
            label="Horas de sueño"
            unit="h"
            value={log.sleepHours}
            onSave={(sleepHours) => void updateDayLog(date, { sleepHours })}
          />
        </Row>
        <Row label="Estiramientos">
          <Switch
            label="Estiramientos"
            checked={log.stretching}
            onChange={(stretching) => void updateDayLog(date, { stretching })}
          />
        </Row>
        <Row label="Peso corporal" htmlFor="day-weight">
          <DecimalField
            key={`bw-${date}`}
            id="day-weight"
            label="Peso corporal"
            unit="kg"
            value={log.bodyWeight}
            onSave={(bodyWeight) => void updateDayLog(date, { bodyWeight })}
          />
        </Row>
      </Group>

      <section>
        <h3 className="mb-2 text-footnote font-normal text-ink-2">Fotos de progreso</h3>
        <div className="grid grid-cols-3 gap-2">
          {photos.map((p) => (
            <div key={p.id} className="relative aspect-[3/4] overflow-hidden rounded-md bg-fill">
              <button
                type="button"
                onClick={() => setViewing(photos.indexOf(p))}
                aria-label="Ampliar foto"
                className="block size-full"
              >
                <BlobImage
                  blob={p.image}
                  alt={`Foto del ${longDate(date)}`}
                  className="size-full object-cover"
                />
              </button>
              <button
                type="button"
                onClick={async () => {
                  const undo = await deletePhoto(p.id)
                  toast('Foto eliminada', undo)
                }}
                aria-label="Eliminar foto"
                className="absolute top-1 right-1 toque grid size-8 place-items-center rounded-full bg-black/55 text-white"
              >
                <X size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-md bg-fill text-footnote font-semibold text-accent-ink"
          >
            <Camera size={24} aria-hidden />
            Añadir foto
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="Elegir fotos"
          onChange={(e) => {
            // Copia la lista antes de vaciar el campo (vaciarlo también vacía la lista)
            const files = Array.from(e.target.files ?? [])
            e.target.value = ''
            void onFiles(files)
          }}
        />
        <PhotoViewer
          photos={photos}
          index={viewing}
          onIndexChange={setViewing}
          onClose={() => setViewing(null)}
        />
      </section>

      <Group title="Notas">
        <TextArea
          key={`notes-${date}`}
          aria-label="Notas del día"
          placeholder="Cómo te has sentido, molestias…"
          defaultValue={log.notes}
          onBlur={(e) =>
            e.target.value !== log.notes &&
            void updateDayLog(date, { notes: e.target.value.trim() })
          }
          maxLength={1000}
        />
      </Group>
    </div>
  )
}
