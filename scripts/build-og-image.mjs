// Renders the Open Graph images (one per language) and the PNG app icons from the HTML
// in scripts/og with headless Firefox, then sizes and compresses them with ImageMagick.
// Usage: pnpm og
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const og = join(root, 'scripts/og')
const pub = join(root, 'public')
const locales = JSON.parse(readFileSync(join(og, 'locales.json'), 'utf8'))
const template = readFileSync(join(og, 'og-image.html'), 'utf8')
const profile = mkdtempSync(join(tmpdir(), 'og-firefox-'))

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function shot(html, out, w, h) {
  execFileSync('firefox', ['--headless', '--no-remote', '--profile', profile, `--window-size=${w},${h}`, '--screenshot', out, `file://${html}`], { stdio: 'ignore' })
}

export const ogImageName = (lang) => (lang === 'en' ? 'og-image.png' : `og-image-${lang}.png`)

try {
  for (const [lang, l] of Object.entries(locales)) {
    const length = l.headline.join('').length
    const page = template
      .replace('{{lang}}', lang)
      .replace('{{h1size}}', String(length > 52 ? 58 : 64))
      .replace('{{h1a}}', esc(l.headline[0]))
      .replace('{{h1b}}', esc(l.headline[1]))
      .replace('{{sub}}', esc(l.sub))
      .replace(/\{\{row(\d)\}\}/g, (_, i) => esc(l.rows[Number(i)]))
    const html = join(og, `.og-${lang}.html`)
    writeFileSync(html, page)
    const out = join(pub, ogImageName(lang))
    try {
      shot(html, out, 1200, 630)
    } finally {
      rmSync(html, { force: true })
    }
    execFileSync('magick', [out, '-strip', '-define', 'png:compression-level=9', out])
    console.log(`built ${ogImageName(lang)}`)
  }

  const icon = join(profile, 'icon.png')
  shot(join(og, 'icon.html'), icon, 512, 512)
  execFileSync('magick', [icon, '-strip', join(pub, 'icon-512.png')])
  execFileSync('magick', [icon, '-resize', '192x192', '-strip', join(pub, 'icon-192.png')])
  execFileSync('magick', [icon, '-resize', '180x180', '-strip', join(pub, 'apple-touch-icon.png')])
  console.log('built icon-512.png, icon-192.png, apple-touch-icon.png')
} finally {
  rmSync(profile, { recursive: true, force: true })
}
