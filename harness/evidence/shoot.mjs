import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { VIEWPORT, clipFor, isBlocked } from './capture-lib.mjs'

export const MISSING_PLAYWRIGHT = 'evidence: Playwright is missing in the project. Install it with: pnpm add -D playwright && pnpm exec playwright install chromium'

const STILL = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'

export function loadPlaywright(project) {
  try {
    return createRequire(path.join(project, 'package.json'))('playwright')
  } catch {
    throw new Error(MISSING_PLAYWRIGHT)
  }
}

async function shootEntry(context, entry, base, file) {
  const page = await context.newPage()
  try {
    await page.goto(`${base}${entry.path}`, { waitUntil: 'load', timeout: 30000 })
    if (entry.waitFor) await page.waitForSelector(entry.waitFor, { timeout: 15000 })
    await page.addStyleTag({ content: STILL })
    if (entry.tap) {
      await page.click(entry.tap, { timeout: 15000 })
      await page.waitForTimeout(500)
    }
    const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight)
    await page.screenshot({ path: file, fullPage: true, clip: clipFor(pageHeight), animations: 'disabled' })
  } finally {
    await page.close()
  }
}

export async function shootAll({ playwright, url, entries, outDir, side, blockedLog }) {
  const browser = await playwright.chromium.launch()
  const results = {}
  try {
    const context = await browser.newContext({ viewport: VIEWPORT, locale: 'es', reducedMotion: 'reduce' })
    await context.route('**/*', (route) => {
      const requested = route.request().url()
      if (!isBlocked(requested)) return route.continue()
      fs.appendFileSync(blockedLog, `${side} ${requested}\n`)
      return route.abort()
    })
    for (const entry of entries) {
      const name = `${entry.id}-${side}.png`
      try {
        await shootEntry(context, entry, url, path.join(outDir, name))
        results[entry.id] = { file: name }
      } catch (error) {
        results[entry.id] = { error: String(error.message).split('\n')[0] }
      }
    }
  } finally {
    await browser.close()
  }
  return results
}
