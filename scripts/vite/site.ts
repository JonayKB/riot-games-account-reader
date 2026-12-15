import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { Plugin, ResolvedConfig } from 'vite'
import locales from '../og/locales.json' with { type: 'json' }

type Locale = (typeof locales)['en']

const SITE = 'https://riot.jonaykb.com/'
const ogImage = (lang: string) => `${SITE}${lang === 'en' ? 'og-image.png' : `og-image-${lang}.png`}`
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Never precached: only crawlers and link previews ask for these. */
const SKIP = [/^og-image/, /^robots\.txt$/, /^sitemap\.xml$/, /^sw\.js$/, /^\.vite\//]

/**
 * After the build:
 * - writes a copy of index.html for each language (es/, fr/, de/, pt/) with its own title,
 *   description, Open Graph image and locale, so shared links preview in the reader's language;
 * - writes sw.js with the list of built files to precache for offline use.
 */
export function site(): Plugin {
  let config: ResolvedConfig
  return {
    name: 'account-reader-site',
    apply: 'build',
    configResolved(c) {
      config = c
    },
    closeBundle() {
      const out = config.build.outDir
      const index = readFileSync(join(out, 'index.html'), 'utf8')
      for (const [lang, l] of Object.entries(locales) as [string, Locale][]) {
        if (lang === 'en') continue
        mkdirSync(join(out, l.path), { recursive: true })
        writeFileSync(join(out, l.path, 'index.html'), localize(index, lang, l))
      }
      writeFileSync(join(out, 'sw.js'), serviceWorker(out))
    },
  }
}

function localize(html: string, lang: string, l: Locale): string {
  const url = SITE + l.path
  const alt = `Account Reader: ${l.headline.join('')}`
  const set = (re: RegExp, value: string) => {
    if (!re.test(html)) throw new Error(`localize ${lang}: no match for ${re}`)
    html = html.replace(re, (_m, before: string, after: string) => `${before}${attr(value)}${after}`)
  }
  set(/(<html lang=")[^"]*(")/, lang)
  // Relative URLs (assets, games, manifest, sw.js) keep resolving from the site root.
  html = html.replace(/(<meta charset="UTF-8" \/>)/, '$1\n    <base href="../" />')
  set(/(<title>)[^<]*(<\/title>)/, l.title)
  set(/(<meta name="description" content=")[^"]*(")/, l.description)
  set(/(<link rel="canonical" href=")[^"]*(")/, url)
  set(/(<meta property="og:title" content=")[^"]*(")/, l.title)
  set(/(<meta property="og:description" content=")[^"]*(")/, l.ogDescription)
  set(/(<meta property="og:url" content=")[^"]*(")/, url)
  set(/(<meta property="og:image" content=")[^"]*(")/, ogImage(lang))
  set(/(<meta property="og:image:secure_url" content=")[^"]*(")/, ogImage(lang))
  set(/(<meta property="og:image:alt" content=")[^"]*(")/, alt)
  set(/(<meta name="twitter:title" content=")[^"]*(")/, l.title)
  set(/(<meta name="twitter:description" content=")[^"]*(")/, l.ogDescription)
  set(/(<meta name="twitter:image" content=")[^"]*(")/, ogImage(lang))
  set(/(<meta name="twitter:image:alt" content=")[^"]*(")/, alt)
  // This page's locale becomes og:locale and English joins the alternates.
  html = html
    .replace(`<meta property="og:locale:alternate" content="${l.ogLocale}" />`, `<meta property="og:locale:alternate" content="en_US" />`)
    .replace('<meta property="og:locale" content="en_US" />', `<meta property="og:locale" content="${l.ogLocale}" />`)
  return html
}

function files(dir: string, base = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path, base) : [relative(base, path).split(sep).join('/')]
  })
}

function serviceWorker(out: string): string {
  const list = files(out).filter((f) => !SKIP.some((re) => re.test(f))).sort()
  const hash = createHash('sha256')
  for (const f of list) hash.update(f).update(readFileSync(join(out, f)))
  const version = hash.digest('hex').slice(0, 12)
  return `// Generated at build time by scripts/vite/site.ts. Caches the site's own files, never the user's zip.
const VERSION = 'account-reader-${version}'
const FILES = ${JSON.stringify(list)}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES.map((f) => new URL(f, self.registration.scope)))))
})

// The new version takes over once every tab of the old one is closed, so an open tab never
// asks for a lazy chunk that is no longer cached.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('account-reader-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    // Network first so a deploy shows up straight away; the cached page when offline.
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(VERSION)
        const page = url.pathname.endsWith('/') ? new URL('index.html', url) : url
        return (await cache.match(page)) ?? (await cache.match(new URL('index.html', self.registration.scope))) ?? Response.error()
      }),
    )
    return
  }

  // Hashed assets and images never change under the same name: cache first.
  event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)))
})
`
}
