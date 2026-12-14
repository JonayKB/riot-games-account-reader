import { LEGAL, OWNER, RIOT_DISCLAIMER, YEAR, type LegalDoc } from '../legal/content'
import type { Lang } from '../i18n'

export function LegalFooter({ lang, onOpen, compact = false }: { lang: Lang; onOpen: (d: LegalDoc) => void; compact?: boolean }) {
  const nav = LEGAL[lang].nav
  return (
    <footer className={`legal-footer ${compact ? 'compact' : ''}`}>
      <div className="legal-links">
        {(Object.keys(nav) as LegalDoc[]).map((d) => (
          <button key={d} type="button" className="text-button" onClick={() => onOpen(d)}>{nav[d]}</button>
        ))}
      </div>
      <p>© {YEAR} {OWNER}. All rights reserved.</p>
      {!compact && <p>{RIOT_DISCLAIMER}</p>}
    </footer>
  )
}
