import type { ReactNode } from 'react'
import { FileJson, Inbox } from 'lucide-react'
import { t } from '../i18n'

/** The product's signature: every block cites the zip file it comes from. */
export function Source({ paths }: { paths: string | string[] }) {
  const list = (Array.isArray(paths) ? paths : [paths]).filter(Boolean)
  if (!list.length) return null
  const shown = list.slice(0, 3)
  return (
    <div className="sources">
      {shown.map((p) => (
        <span className="source" key={p} title={p}>
          <FileJson size={12} strokeWidth={1.5} aria-hidden />
          <span>{p}</span>
        </span>
      ))}
      {list.length > shown.length && <span className="source">{t().common.andMore(list.length - shown.length)}</span>}
    </div>
  )
}

export function PageHead({ title, sub, source, actions }: { title: ReactNode; sub?: ReactNode; source?: string | string[]; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
        {source && <div style={{ marginTop: 12 }}><Source paths={source} /></div>}
      </div>
      {actions}
    </header>
  )
}

export function Section({ title, source, actions, children }: { title: ReactNode; source?: string | string[]; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      <div className="section-head">
        <div style={{ minWidth: 0 }}>
          <h2 className="section-title">{title}</h2>
          {source && <Source paths={source} />}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

export function Card({ title, source, actions, children, className = '' }: { title?: ReactNode; source?: string | string[]; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-head">
          <div style={{ minWidth: 0 }}>
            {title && <h3 className="card-title">{title}</h3>}
            {source && <Source paths={source} />}
          </div>
          {actions}
        </div>
      )}
      {children}
    </div>
  )
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="card stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {note && <span className="stat-note">{note}</span>}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={16} strokeWidth={1.5} aria-hidden />
      <span>{children}</span>
    </div>
  )
}

export function RankList({ items, format = String }: { items: { name: ReactNode; value: number; key: string }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <div className="rank">
      {items.map((item, i) => (
        <div className={`rank-row ${i === 0 ? 'lead' : ''}`} key={item.key}>
          <span className="rank-name">{item.name}</span>
          <span className="rank-value">{format(item.value)}</span>
          <div className="rank-track">
            <div className="rank-fill" style={{ width: `${(item.value / max) * 100}%`, animationDelay: `${i * 70}ms` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Renders `**bold**` from support tickets without injecting HTML. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? <strong key={i} style={{ fontWeight: 500 }}>{p.slice(2, -2)}</strong> : p,
      )}
    </>
  )
}

export function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>
  const lower = text.toLowerCase()
  const q = query.toLowerCase()
  const out: ReactNode[] = []
  let i = 0
  for (let at = lower.indexOf(q); at !== -1; at = lower.indexOf(q, i)) {
    out.push(text.slice(i, at), <mark key={at}>{text.slice(at, at + q.length)}</mark>)
    i = at + q.length
  }
  out.push(text.slice(i))
  return <>{out}</>
}
