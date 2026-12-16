/**
 * Captures « web responsive » : chaque écran à 390 (mobile), 768 (tablette)
 * et 1440 px (ordinateur), après « Voir un exemple ».
 * Nécessite `npm run dev` ; utilise playwright-core et un Chromium local.
 *
 *   node scripts/screenshots-web.mjs [dossier] [url]
 *   LANGS=fr,ar SCHEMES=light,dark node scripts/screenshots-web.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const OUT = process.argv[2] || 'docs/screenshots/web'
const URL = process.argv[3] || 'http://localhost:5173/'
const EXE = process.env.CHROME_PATH || '/usr/bin/brave-browser'
const LANGS = (process.env.LANGS || 'fr').split(',')
const SCHEMES = (process.env.SCHEMES || 'light').split(',')
const KEY = 'supnum-planner:v2'
const SIZES = [
  { name: 'mobile', width: 390, height: 844, mobile: true },
  { name: 'tablet', width: 768, height: 1024, mobile: true },
  { name: 'desktop', width: 1440, height: 900, mobile: false },
]
// Écran → bouton à cliquer (texte de navigation) ; « Plus » mène aux sous-pages sur mobile.
const VIEWS = ['today', 'planning', 'focus', 'exams', 'stats', 'settings']

fs.mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const errors = []
for (const scheme of SCHEMES)
  for (const lang of LANGS)
    for (const size of SIZES) {
      const tag = `${size.name}-${lang}-${scheme}`
      const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1, isMobile: size.mobile, hasTouch: size.mobile, colorScheme: scheme })
      const page = await ctx.newPage()
      page.on('pageerror', (e) => errors.push(`${tag}: ${e.message}`))
      await page.goto(URL)
      await page.evaluate(([k, l]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify({ lang: l })) }, [KEY, lang])
      await page.reload()
      await page.waitForTimeout(1500)
      await page.screenshot({ path: path.join(OUT, `welcome-${tag}.png`) })
      await page.locator('button:has(svg.lucide-sparkles)').first().click()
      await page.waitForTimeout(800)
      for (const v of VIEWS) {
        const nav = page.locator('nav:visible').first()
        const direct = size.width >= 1024 || ['today', 'planning', 'focus'].includes(v)
        if (direct) {
          const i = size.width >= 1024 ? VIEWS.indexOf(v) : { today: 0, planning: 1, focus: 3 }[v]
          await nav.locator('li button').nth(i).click()
        } else {
          await nav.locator('li button').nth(4).click() // « Plus »
          await page.waitForTimeout(800)
          await page.locator('main button:has(svg.lucide-chevron-right)').nth({ exams: 0, stats: 1, settings: 2 }[v]).click()
        }
        await page.waitForTimeout(v === 'stats' ? 2000 : 600)
        // Débordement horizontal = défaut de mise en page
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        if (overflow > 0) errors.push(`${tag} ${v}: débordement horizontal de ${overflow}px`)
        await page.screenshot({ path: path.join(OUT, `${v}-${tag}.png`), fullPage: true })
      }
      await ctx.close()
      console.log(`✓ ${tag}`)
    }
await browser.close()
console.log(errors.length ? `Problèmes :\n${errors.join('\n')}` : 'Aucune erreur, aucun débordement.')
