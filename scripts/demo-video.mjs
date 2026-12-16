/**
 * Vidéo de démo (Devpost) : enregistre un parcours scripté de l'appli avec le
 * screencast de Chromium (images JPEG horodatées), puis l'assemble en MP4 avec ffmpeg.
 * Sous-titres, curseur et cartes de titre sont injectés dans la page : rien à monter à la main.
 *
 *   npm run build && npx vite preview --port 4199
 *   node scripts/demo-video.mjs [sortie.mp4] [url]
 *
 * Nécessite playwright-core, un Chromium local (CHROME_PATH) et ffmpeg.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'

const OUT = path.resolve(process.argv[2] || 'q05-demo.mp4')
const URL = (process.argv[3] || 'http://localhost:4199/').replace(/\/?$/, '/')
const EXE = process.env.CHROME_PATH || '/usr/bin/brave-browser'
const KEY = 'supnum-planner:v2'
const W = 1600
const H = 900
const FRAMES = fs.mkdtempSync(path.join(os.tmpdir(), 'q05-frames-'))
const FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap'

/* ---------- Pages fabriquées (même origine que l'appli, pour partager localStorage) ---------- */

const card = (title, sub, extra = '') => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${FONTS}">
<style>
  html,body{margin:0;height:100%;background:#0B1220;color:#F1F5F9;font-family:Inter,system-ui,sans-serif;overflow:hidden}
  .wrap{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:28px}
  img{width:120px;height:120px;animation:pop .7s cubic-bezier(.2,.8,.2,1) both}
  h1{font:700 76px/1.05 "Space Grotesk",sans-serif;margin:0;letter-spacing:-.03em;animation:up .7s .15s both}
  p{font-size:30px;margin:0;color:#94A3B8;max-width:1100px;line-height:1.4;animation:up .7s .3s both}
  .extra{font-size:24px;color:#C7D2FE;animation:up .7s .45s both}
  .glow{position:fixed;inset:auto -20% -60% -20%;height:90%;background:radial-gradient(closest-side,rgba(99,102,241,.35),transparent);}
  @keyframes up{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
  @keyframes pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
</style></head><body><div class="glow"></div><div class="wrap">
<img src="${URL}logo-dark.svg" alt=""><h1>${title}</h1><p>${sub}</p>${extra ? `<div class="extra">${extra}</div>` : ''}
</div></body></html>`

const devices = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${FONTS}">
<style>
  html,body{margin:0;height:100%;background:#EEF2FF;font-family:Inter,system-ui,sans-serif;overflow:hidden}
  .row{height:100%;display:flex;align-items:flex-end;justify-content:center;gap:48px;padding-bottom:70px;box-sizing:border-box}
  .dev{position:relative;background:#0F172A;border-radius:34px;padding:12px;box-shadow:0 30px 60px -20px rgba(15,23,42,.45)}
  .screen{overflow:hidden;border-radius:24px;background:#fff;position:relative}
  iframe{border:0;transform-origin:0 0;position:absolute;inset:0}
  .lbl{position:absolute;left:0;right:0;bottom:-44px;text-align:center;font:600 20px Inter;color:#3730A3}
</style></head><body><div class="row">
  <div class="dev"><div class="screen" style="width:${Math.round(1440 * 0.52)}px;height:${Math.round(900 * 0.52)}px"><iframe src="${URL}" style="width:1440px;height:900px;transform:scale(.52)"></iframe></div><div class="lbl">Desktop · 1440 px</div></div>
  <div class="dev"><div class="screen" style="width:${Math.round(768 * 0.5)}px;height:${Math.round(1024 * 0.5)}px"><iframe src="${URL}" style="width:768px;height:1024px;transform:scale(.5)"></iframe></div><div class="lbl">Tablet · 768 px</div></div>
  <div class="dev"><div class="screen" style="width:${Math.round(390 * 0.62)}px;height:${Math.round(844 * 0.62)}px"><iframe src="${URL}" style="width:390px;height:844px;transform:scale(.62)"></iframe></div><div class="lbl">Phone · 390 px</div></div>
</div></body></html>`

/* ---------- Sous-titres + curseur visibles dans l'enregistrement ---------- */

const overlay = () => {
  const install = () => {
    if (document.getElementById('__demo')) return
    const root = document.createElement('div')
    root.id = '__demo'
    root.innerHTML = `
      <style>
        #__cur{position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;
          background:rgba(79,70,229,.25);border:2px solid #4F46E5;z-index:2147483647;pointer-events:none;
          transition:transform .12s ease-out;box-shadow:0 2px 8px rgba(15,23,42,.3)}
        #__cur.down{transform:scale(.7);background:rgba(79,70,229,.55)}
        #__cap{position:fixed;left:50%;bottom:34px;transform:translateX(-50%) translateY(16px);opacity:0;
          max-width:78%;padding:14px 26px;border-radius:18px;background:rgba(15,23,42,.88);color:#fff;
          font:600 26px/1.35 Inter,system-ui,sans-serif;text-align:center;z-index:2147483646;pointer-events:none;
          transition:opacity .35s, transform .35s cubic-bezier(.2,.8,.2,1);box-shadow:0 12px 32px -12px rgba(0,0,0,.5)}
        #__cap.on{opacity:1;transform:translateX(-50%)}
        #__cap b{color:#A5B4FC}
      </style>
      <div id="__cur" style="display:none"></div><div id="__cap" dir="ltr"></div>`
    document.documentElement.appendChild(root)
    const cur = root.querySelector('#__cur')
    addEventListener('mousemove', (e) => { cur.style.display = 'block'; cur.style.left = `${e.clientX}px`; cur.style.top = `${e.clientY}px` }, true)
    addEventListener('mousedown', () => cur.classList.add('down'), true)
    addEventListener('mouseup', () => cur.classList.remove('down'), true)
  }
  window.__cap = (html) => {
    install()
    const el = document.getElementById('__cap')
    if (!html) return el.classList.remove('on')
    el.classList.remove('on')
    setTimeout(() => { el.innerHTML = html; el.classList.add('on') }, html && el.textContent ? 250 : 0)
  }
  if (window === window.top) document.readyState === 'loading' ? addEventListener('DOMContentLoaded', install) : install()
}

/* ---------- Enregistrement ---------- */

const browser = await chromium.launch({
  executablePath: EXE,
  headless: true,
  // Vraie carte graphique (Vulkan) : avec le WebGL logiciel (SwiftShader), la scène 3D de
  // célébration bloque la page plusieurs secondes. GL=soft pour revenir au logiciel.
  args: [
    ...(process.env.GL === 'soft'
      ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
      : ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist']),
    '--force-color-profile=srgb',
  ],
})
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, colorScheme: 'light', locale: 'en-GB', serviceWorkers: 'block' }) // sinon le SW renvoie l'appli pour les pages fabriquées
await ctx.route(/\/__card\?d=/, (r) => {
  const [title, sub, extra] = JSON.parse(new globalThis.URL(r.request().url()).searchParams.get('d'))
  r.fulfill({ contentType: 'text/html', body: card(title, sub, extra) })
})
await ctx.route(`${URL}__devices`, (r) => r.fulfill({ contentType: 'text/html', body: devices }))
await ctx.addInitScript(overlay)
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

// Préparation : appli en anglais, données vierges (hors enregistrement)
await page.goto(URL)
await page.evaluate((k) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify({ lang: 'en' })) }, KEY)

const cdp = await ctx.newCDPSession(page)
const frames = []
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  const file = path.join(FRAMES, `${String(frames.length).padStart(6, '0')}.jpg`)
  fs.writeFileSync(file, Buffer.from(data, 'base64'))
  frames.push({ file, t: metadata.timestamp })
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
})
const startRec = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 })

const wait = (ms) => page.waitForTimeout(ms)
const cap = async (html, ms = 0) => { await page.evaluate((h) => window.__cap?.(h), html); if (ms) await wait(ms) }
let mouse = { x: W / 2, y: H / 2 }
async function moveTo(x, y, steps = 28) {
  await page.mouse.move(x, y, { steps })
  mouse = { x, y }
}
async function click(locator, { pause = 350 } = {}) {
  const el = locator.first()
  await el.scrollIntoViewIfNeeded()
  const b = await el.boundingBox()
  await moveTo(b.x + b.width / 2, b.y + b.height / 2)
  await wait(pause)
  await page.mouse.down()
  await wait(90)
  await page.mouse.up()
  await wait(150)
}
async function smoothScroll(y, ms = 1200) {
  await page.evaluate(([to, d]) => new Promise((res) => {
    const from = scrollY, t0 = performance.now()
    const step = (now) => { const k = Math.min(1, (now - t0) / d), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      scrollTo(0, from + (to - from) * e); k < 1 ? requestAnimationFrame(step) : res() }
    requestAnimationFrame(step)
  }), [y, ms])
}
const titleCard = async (title, sub, extra = '', ms = 3800) => {
  await page.goto(`${URL}__card?d=${encodeURIComponent(JSON.stringify([title, sub, extra]))}`)
  await wait(ms)
}
const nav = (i) => page.locator('nav[aria-label] li button').nth(i) // barre latérale : today, planning, focus, exams, stats, settings

await startRec()

// 1. Titre
await titleCard('Q05', 'Exam season, planned for you — hour by hour.', 'Ryze Hacks 2026 · Wellbeing & Productivity', 4200)

// 2. Accueil
await page.goto(URL)
await wait(2200)
await cap('Students enter their <b>exams, assignments, labs and classes</b>…', 2600)
await moveTo(W / 2 + 80, 420)
await cap('…or load a real L3 exam week in one tap.', 1600)
await click(page.locator('button:has(svg.lucide-sparkles)'))
await wait(1200)

// 3. Aujourd'hui
await cap('<b>Today</b>: the next task, day progress and the timeline around classes and lunch.', 3800)
await moveTo(640, 330)
await wait(900)
await moveTo(640, 760)
await cap('Every task gets a time slot and a learning method — practice papers, active recall, spaced repetition.', 3800)
await moveTo(1300, 400)
await cap('Countdowns to every deadline, plus a wellbeing tip — no more cramming the night before.', 3400)

// 4. Planning
await click(nav(1))
await wait(700)
await cap('<b>Planning</b> spreads revision across the week: never more than your daily maximum.', 1500)
const days = page.locator('[role="group"] button')
for (const i of [5, 6, 7]) { await click(days.nth(i), { pause: 200 }); await wait(900) }
await cap('Exam days stay light: a general review the evening before, nothing new on the day.', 2600)
await click(days.nth(2), { pause: 200 })
await wait(1400)

// 5. Focus depuis la prochaine tâche
await click(nav(0))
await wait(600)
await cap('One tap on <b>Start</b> opens the focus timer on that task.', 900)
await click(page.locator('main section button:has(svg.lucide-play)'))
await wait(900)
await click(page.locator('main button.h-20'))
await cap('A Pomodoro timer that logs the real time spent, to compare with the plan.', 3800)
await click(page.getByText('Methods', { exact: true }))
await cap('Each method comes with a short how-to.', 1200)
await click(page.locator('main details summary').nth(1))
await wait(2200)

// 6. Cocher les tâches du jour → célébration 3D
await click(nav(0))
await wait(700)
await smoothScroll(420, 900)
await cap('Ticking tasks updates progress instantly…', 600)
const box = page.locator('main li label span.border-2')
await click(box.nth(0))
await wait(1500)
await cap('…and finishing the day earns a small celebration.', 400)
await click(box.nth(0))
await wait(3200)
await smoothScroll(0, 600)

// 7. Statistiques
await click(nav(4))
await wait(2500)
await cap('<b>Stats</b>: study streak, hours per subject as 3D towers, planned vs. actual time.', 3000)
await moveTo(900, 470, 20)
await page.mouse.down(); await moveTo(1100, 470, 30); await page.mouse.up()
await wait(800)
await smoothScroll(700, 1400)
await wait(1800)
await smoothScroll(0, 500)

// 8. Échéances + Réglages
await click(nav(3))
await wait(600)
await cap('<b>Deadlines</b>: filter exams, assignments, labs and the weekly timetable.', 1200)
await click(page.getByRole('button', { name: 'Exams', exact: true }))
await wait(1200)
await click(page.getByRole('button', { name: 'All', exact: true }))
await wait(1200)
await click(nav(5))
await wait(600)
await cap('Reminders, lunch break, per-day limits — and an <b>.ics export</b> so the phone rings even when the app is closed.', 4600)

// 9. Arabe (RTL)
await cap('Available in French, English and <b>Arabic</b> — with a full right-to-left layout.', 600)
await click(page.locator('nav button[aria-haspopup]'))
await wait(500)
await click(page.locator('nav [lang="ar"]'))
await wait(600)
await click(page.locator('nav[aria-label] li button').nth(0))
await wait(3800)
await click(page.locator('nav button[aria-haspopup]'))
await wait(400)
await click(page.locator('nav [lang="en"]'))
await wait(400)
await cap('')

// 10. Responsive
await page.goto(`${URL}__devices`)
await wait(1500)
await cap('One web app for <b>desktop, tablet and phone</b> — installable, works offline, no account.', 5200)
await cap('')

// 11. Fin
await titleCard('Try Q05', 'midos005.github.io/supnum-planner', 'React · Vite · Tailwind · Three.js · PWA — all data stays on the device', 5000)

await cdp.send('Page.stopScreencast')
await browser.close()

/* ---------- Assemblage ---------- */

if (frames.length < 2) throw new Error('Aucune image enregistrée')
const list = frames.map((f, i) => {
  const d = i < frames.length - 1 ? Math.max(0.001, frames[i + 1].t - f.t) : 1
  return `file '${f.file}'\nduration ${d.toFixed(4)}`
})
list.push(`file '${frames.at(-1).file}'`)
const listFile = path.join(FRAMES, 'list.txt')
fs.writeFileSync(listFile, list.join('\n'))
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile,
  '-vf', 'scale=1920:1080:flags=lanczos,fps=30,format=yuv420p',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', OUT,
], { stdio: 'inherit' })
fs.rmSync(FRAMES, { recursive: true, force: true })
const dur = (frames.at(-1).t - frames[0].t).toFixed(1)
console.log(`✓ ${OUT} (${frames.length} images, ~${dur} s)`)
console.log(errors.length ? `Erreurs dans la page :\n${errors.join('\n')}` : 'Aucune erreur dans la page.')
