import { Languages } from 'lucide-react'
import { LANGUAGES, t, type Lang } from '../i18n'

export function LanguageSelect({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <label className="lang-select">
      <Languages size={16} strokeWidth={1.5} aria-hidden />
      <select className="select" value={lang} onChange={(e) => onChange(e.target.value as Lang)} aria-label={t().common.language}>
        {(Object.keys(LANGUAGES) as Lang[]).map((l) => (
          <option key={l} value={l}>{LANGUAGES[l].meta.name}</option>
        ))}
      </select>
    </label>
  )
}
