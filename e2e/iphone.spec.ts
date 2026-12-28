import { expect, test, type Locator, type Page } from '@playwright/test'
import { createSampleRoutine, onboard } from './helpers'

test.use({ viewport: { width: 390, height: 844 } })

/** Franja del reloj y la isla (59 px) e indicador de inicio (34 px) de un iPhone. */
const TOP = 59
const BOTTOM = 34

async function iphoneInsets(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top: TOP, topMax: TOP, bottom: BOTTOM, bottomMax: BOTTOM },
  })
}

/** En esa franja los toques son de iOS (sube al principio): ningún botón puede quedar debajo. */
async function expectTappable(page: Page, button: Locator): Promise<void> {
  const box = await button.boundingBox()
  expect(box).not.toBeNull()
  if (!box) return
  expect(box.y).toBeGreaterThanOrEqual(TOP)
  expect(box.y + box.height).toBeLessThanOrEqual(844 - BOTTOM)
}

const toBottom = (page: Page) =>
  page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

test('terminar y guardar un entreno sin volver arriba', async ({ page }) => {
  await onboard(page)
  await iphoneInsets(page)
  await createSampleRoutine(page)
  await page.getByRole('button', { name: 'Empezar entreno' }).click()
  await expect(page.getByRole('timer').first()).toBeVisible()

  await toBottom(page)
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200)
  const finish = page.getByRole('button', { name: 'Terminar' })
  await expectTappable(page, finish)
  await finish.click()
  await page.getByRole('button', { name: 'Descartar y terminar' }).click()

  const save = page.getByRole('button', { name: 'Guardar entreno' })
  await expect(save).toBeVisible()
  await page.waitForTimeout(400)
  await expectTappable(page, save)

  // Teclado abierto: iOS reduce y desplaza la zona visible sin cambiar la página
  await page.getByLabel('Notas del entreno').click()
  await page.evaluate(() => {
    const vv = window.visualViewport
    if (!vv) return
    Object.defineProperty(vv, 'height', { value: 480, configurable: true })
    Object.defineProperty(vv, 'offsetTop', { value: 120, configurable: true })
    vv.dispatchEvent(new Event('resize'))
  })
  await page.waitForTimeout(100)
  const box = await save.boundingBox()
  expect(box && box.y >= 120 && box.y + box.height <= 600).toBe(true)
  const title = await page.getByRole('heading', { name: 'Terminar entreno' }).boundingBox()
  expect(title && title.y >= 120).toBe(true)
  await expect(page.getByLabel('Notas del entreno')).toBeFocused()

  await save.click()
  await expect(page.getByRole('heading', { name: 'Entreno terminado' })).toBeVisible()
})

test('las barras fijas no quedan bajo el reloj al bajar', async ({ page }) => {
  await onboard(page)
  await iphoneInsets(page)
  await createSampleRoutine(page)
  await page.getByRole('button', { name: 'Editar' }).click()
  await toBottom(page)
  await expectTappable(page, page.getByRole('button', { name: 'OK' }))

  await page.goto('./#/ajustes')
  await page.getByRole('button', { name: 'Cargar datos de ejemplo' }).click()
  await expect(page.getByRole('button', { name: 'Borrar datos de ejemplo' })).toBeVisible()
  await page.goto('./#/estadisticas')
  await expect(page.getByText('Volumen total')).toBeVisible()
  await toBottom(page)
  await expectTappable(page, page.getByRole('tab', { name: 'Resumen' }))
})
