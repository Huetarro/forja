import { expect, test } from '@playwright/test'
import { onboard } from './helpers'

/** El título del calendario es el mes: «Diciembre». */
const MES = new RegExp(`^${new Date().toLocaleDateString('es', { month: 'long' })}$`, 'i')

test('primer uso: instalación, bienvenida y pestañas', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Instala Forja en tu iPhone' })).toBeVisible()
  await onboard(page, 'Lucía')

  const nav = page.getByRole('navigation', { name: 'Navegación principal' })
  for (const [tab, title] of [
    ['Calendario', MES],
    ['Estadísticas', 'Estadísticas'],
    ['Running', 'Running'],
    ['Ajustes', 'Ajustes'],
    ['Inicio', 'Hola, Lucía'],
  ] as const) {
    await nav.getByRole('link', { name: tab }).click()
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  }
})

test('siempre en oscuro, también con el móvil en claro', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await onboard(page)
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  // El nombre sigue guardado
  await page.getByRole('link', { name: 'Inicio' }).click()
  await expect(page.getByRole('heading', { name: 'Hola, Dani' })).toBeVisible()
})

test('manifest y service worker', async ({ page, request }) => {
  const res = await request.get('manifest.webmanifest')
  expect(res.ok()).toBeTruthy()
  const manifest = (await res.json()) as { name: string; display: string; icons: unknown[] }
  expect(manifest.name).toBe('Forja')
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3)
  await page.goto('./')
  const hasSW = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    return Boolean(reg.active)
  })
  expect(hasSW).toBe(true)
})
