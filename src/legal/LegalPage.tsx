import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { LEGAL, UPDATED, type LegalDoc } from './content'
import { dateFormat } from '../lib/values'
import type { Lang } from '../i18n'

/** Turns bare URLs in legal text into links. */
function Linkify({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+?)(?=[.,;:)]?(?:\s|$))/g)
  return (
    <>
      {parts.map((p, i): ReactNode => (/^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noreferrer">{p}</a> : p))}
    </>
  )
}

export function LegalPage({ doc, lang, onBack, onNavigate }: { doc: LegalDoc; lang: Lang; onBack: () => void; onNavigate: (d: LegalDoc) => void }) {
  const texts = LEGAL[lang]
  const page = texts.docs[doc]
  return (
    <main className="legal enter">
      <button className="text-button" type="button" onClick={onBack}>
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
        {texts.back}
      </button>
      <nav className="legal-tabs" aria-label="Legal">
        {(Object.keys(texts.nav) as LegalDoc[]).map((d) => (
          <button key={d} type="button" className="button" aria-pressed={d === doc} onClick={() => onNavigate(d)}>
            {texts.nav[d]}
          </button>
        ))}
      </nav>
      <h1 className="page-title">{page.title}</h1>
      <p className="muted" style={{ marginTop: 8 }}>
        {texts.updated}: {dateFormat({ dateStyle: 'long' }).format(new Date(UPDATED))}
      </p>
      {texts.fallbackNote && <p className="legal-note">{texts.fallbackNote}</p>}
      {page.sections.map((s) => (
        <section key={s.title} className="legal-section">
          <h2 className="section-title">{s.title}</h2>
          {s.body.map((p, i) => <p key={i}><Linkify text={p} /></p>)}
        </section>
      ))}
    </main>
  )
}
