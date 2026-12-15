import { es, type Messages } from './es'
import { en } from './en'
import { fr } from './fr'
import { de } from './de'
import { pt } from './pt'

export const LANGUAGES = { es, en, fr, de, pt } satisfies Record<string, Messages>
export type Lang = keyof typeof LANGUAGES
export type { Messages }

const STORAGE_KEY = 'lang'
let current: Messages = es

/** Messages for the active language. Read it during render; the app remounts on change. */
export function t(): Messages {
  return current
}

export function locale(): string {
  return current.meta.locale
}

export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && v in LANGUAGES
}

/** Pages /es/, /fr/, /de/ and /pt/ are copies of the site with their own link previews. */
const PATH_LANG = /\/(es|fr|de|pt)\/(index\.html)?$/

function pathLanguage(): Lang | null {
  const hit = PATH_LANG.exec(window.location.pathname)?.[1]
  return isLang(hit) ? hit : null
}

export function detectLanguage(): Lang {
  // A localized link says which language the reader wants.
  const fromPath = pathLanguage()
  if (fromPath) return fromPath
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLang(saved)) return saved
  } catch {
    // storage blocked: fall through to the browser languages
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLang(base)) return base
  }
  return 'en'
}

export function setLanguage(lang: Lang, persist = false) {
  current = LANGUAGES[lang]
  document.documentElement.lang = lang
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // ignore
    }
    // On a localized page, keep the address in step so a reload or a shared link stays in this language.
    // Those pages carry <base href="../">, so the new path resolves from the site root.
    if (pathLanguage()) {
      history.replaceState(history.state, '', `${lang === 'en' ? '' : `${lang}/`}${window.location.hash}`)
    }
  }
}

/** Translates enum values from the export, falling back to a readable form. */
export function label(key: string): string {
  if (!key) return '—'
  const hit = current.labels[key]
  if (hit) return hit
  if (/^[A-Z0-9_]+$/.test(key) || key.includes('_')) return humanize(key)
  return key
}

/** Human name for a field of the export. */
export function fieldLabel(key: string): string {
  return current.fields[key] ?? current.labels[key] ?? humanize(key)
}

/** `ASSISTING_ENEMY_TEAM` → `Assisting enemy team` */
export function humanize(key: string): string {
  const s = key.replace(/_/g, ' ').toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
}
