import { expect, test } from '@playwright/test'
import { onboard } from './helpers'

import sharp from 'sharp'

const makePng = () =>
  sharp({ create: { width: 30, height: 40, channels: 3, background: '#ff6a1a' } })
    .png()
    .toBuffer()

test('rellenar un día del calendario y verlo en Inicio', async ({ page }) => {
  await onboard(page)
  await page.getByRole('link', { name: 'Calendario' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    new RegExp(`^${new Date().toLocaleDateString('es', { month: 'long' })}$`, 'i'),
  )

  // Abrir el día de hoy (el número resaltado)
  const today = new Date()
  const todayCell = page.getByRole('gridcell', {
    name: new RegExp(`^\\p{L}+ ${today.getDate()}(,|$)`, 'u'),
  })
  await todayCell
    .filter({ hasNot: page.locator('.opacity-35') })
    .first()
    .click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()

  await sheet.getByRole('button', { name: 'Marcar todos' }).click()
  await expect(sheet.getByRole('button', { name: 'Desmarcar todos' })).toBeVisible()
  await sheet.getByRole('radio', { name: 'Bien' }).click()
  await sheet.getByLabel('Horas de sueño').fill('7,5')
  await sheet.getByRole('switch', { name: 'Estiramientos' }).click()
  await sheet.getByLabel('Peso corporal').fill('78,2')
  await sheet.getByLabel('Notas del día').fill('Día tranquilo')
  await sheet
    .getByLabel('Elegir fotos')
    .setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: await makePng() })
  await expect(sheet.getByRole('img', { name: /Foto del/ })).toBeVisible()
  await sheet.getByLabel('Notas del día').blur()
  await sheet.getByRole('button', { name: 'Hecho' }).click()

  // La celda refleja suplementos completos y alimentación bien
  await expect(
    page.getByRole('gridcell', { name: /suplementos completos, alimentación bien/ }).first(),
  ).toBeVisible()

  // Reabrir: los datos siguen ahí
  await page
    .getByRole('gridcell', { name: /suplementos completos/ })
    .first()
    .click()
  await expect(sheet.getByLabel('Horas de sueño')).toHaveValue('7,5')
  await expect(sheet.getByLabel('Peso corporal')).toHaveValue('78,2')
  await expect(sheet.getByLabel('Notas del día')).toHaveValue('Día tranquilo')
  await expect(sheet.getByRole('switch', { name: 'Estiramientos' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  await sheet.getByRole('button', { name: 'Hecho' }).click()

  // Inicio: checks de hoy marcados
  await page.getByRole('link', { name: 'Inicio' }).click()
  await expect(page.getByRole('button', { name: /Peso de hoy: 78,2 kg/ })).toBeVisible()
  const hoy = page.getByRole('region', { name: 'Hoy' })
  await expect(hoy.getByRole('button', { name: 'Creatina' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(hoy.getByRole('radio', { name: 'Bien' })).toHaveAttribute('aria-checked', 'true')
})

test('día de descanso y mapa de calor', async ({ page }) => {
  await onboard(page)
  await page.getByRole('link', { name: 'Calendario' }).click()
  await expect(page.getByText('Último año')).toBeVisible()
  await expect(page.getByText('0 días activos')).toBeVisible()
  await page.getByRole('gridcell').nth(10).click()
  await page.getByRole('dialog').getByRole('radio', { name: 'Descanso' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Hecho' }).click()
  await expect(page.getByRole('gridcell', { name: /descanso/ })).toHaveCount(1)
})

test('fotos: se guardan todas, se ven en Cuerpo y se amplían', async ({ page }) => {
  await onboard(page)
  // Estadísticas solo enseña sus pestañas cuando hay algún entreno
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Cargar datos de ejemplo' }).click()
  await expect(page.getByRole('button', { name: 'Borrar datos de ejemplo' })).toBeVisible()
  await page.getByRole('link', { name: 'Calendario' }).click()
  const today = new Date()
  await page
    .getByRole('gridcell', { name: new RegExp(`^\\p{L}+ ${today.getDate()}(,|$)`, 'u') })
    .filter({ hasNot: page.locator('.opacity-35') })
    .first()
    .click()
  const sheet = page.getByRole('dialog')
  const png = await makePng()
  await sheet.getByLabel('Elegir fotos').setInputFiles([
    { name: 'a.png', mimeType: 'image/png', buffer: png },
    { name: 'b.png', mimeType: 'image/png', buffer: png },
    { name: 'c.png', mimeType: 'image/png', buffer: png },
  ])
  await expect(page.getByText('3 fotos añadidas')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Ampliar foto' })).toHaveCount(3)

  // Desde el día: tocar una foto la abre en grande; cerrar vuelve a la hoja
  await sheet.getByRole('button', { name: 'Ampliar foto' }).nth(1).click()
  const viewer = page.getByRole('dialog', { name: /^Foto del/ })
  await expect(viewer.getByText('2 de 3')).toBeVisible()
  await viewer.getByRole('button', { name: 'Cerrar foto' }).click()
  await expect(viewer).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Hecho' }).click()

  // Estadísticas → Cuerpo: galería con todas y visor con paso de foto
  await page.getByRole('link', { name: 'Estadísticas' }).click()
  await page.getByRole('tab', { name: 'Cuerpo' }).click()
  await expect(page.getByText('Todas las fotos (3)')).toBeVisible()
  const gallery = page.getByRole('button', { name: /^Ampliar la foto del/ })
  await expect(gallery).toHaveCount(5) // 2 del comparador + 3 de la galería
  await gallery.nth(2).click()
  await expect(viewer.getByText('1 de 3')).toBeVisible()
  await viewer.getByRole('button', { name: 'Foto siguiente' }).click()
  await expect(viewer.getByText('2 de 3')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
})

test('marcar deporte en un día sin entreno apuntado', async ({ page }) => {
  await onboard(page)
  await page.getByRole('link', { name: 'Calendario' }).click()
  await expect(page.getByText('0 días activos')).toBeVisible()
  // Un día del mes pasado: siempre es anterior a hoy
  await page.getByRole('button', { name: 'Mes anterior' }).click()
  await page.getByRole('gridcell').nth(10).click()
  const sheet = page.getByRole('dialog')
  const sport = sheet.getByRole('switch', { name: 'He hecho deporte' })
  await sport.click()
  await expect(sport).toHaveAttribute('aria-checked', 'true')
  await sheet.getByRole('button', { name: 'Hecho' }).click()

  const marked = page.getByRole('gridcell', { name: /deporte/ })
  await expect(marked).toHaveCount(1)
  await expect(page.getByText('1 día activo')).toBeVisible()

  // Se conserva al volver a abrir la app; descanso y deporte se excluyen
  await page.reload()
  await page.getByRole('button', { name: 'Mes anterior' }).click()
  await marked.click()
  await expect(sport).toHaveAttribute('aria-checked', 'true')
  await sheet.getByRole('radio', { name: 'Descanso' }).click()
  await expect(sport).toHaveAttribute('aria-checked', 'false')
  await sheet.getByRole('button', { name: 'Hecho' }).click()
  await expect(marked).toHaveCount(0)
})
