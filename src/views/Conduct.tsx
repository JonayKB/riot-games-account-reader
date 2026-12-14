import type { Account, ReportGroup } from '../lib/model'
import { gameName } from '../lib/model'
import { label, t } from '../i18n'
import { formatDate, formatNumber, parseDate, str } from '../lib/values'
import { DataTable } from '../components/DataTable'
import { Card, Empty, PageHead, Section } from '../components/ui'

function Mirror({ group }: { group: ReportGroup }) {
  const c = t().conduct
  const cats = [...new Set([...Object.keys(group.made), ...Object.keys(group.received)])]
  const max = Math.max(1, ...cats.flatMap((c) => [group.made[c] ?? 0, group.received[c] ?? 0]))
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)
  cats.sort((a, b) => (group.made[b] ?? 0) + (group.received[b] ?? 0) - (group.made[a] ?? 0) - (group.received[a] ?? 0))

  return (
    <Card title={gameName(group.game)} source={group.source}>
      {cats.length === 0 ? (
        <Empty>{c.noneEither}</Empty>
      ) : (
        <div className="mirror">
          <div className="mirror-head">
            <span>{c.made(formatNumber(sum(group.made)))}</span>
            <span />
            <span>{c.received(formatNumber(sum(group.received)))}</span>
          </div>
          {cats.map((c) => (
            <div className="mirror-row" key={c}>
              <div className="mirror-side left">
                <div className="mirror-bar" style={{ width: `${((group.made[c] ?? 0) / max) * 100}%`, opacity: group.made[c] ? 1 : 0 }} />
                <span className="num">{group.made[c] ?? 0}</span>
              </div>
              <span className="mirror-name">{label(c)}</span>
              <div className="mirror-side">
                <div className="mirror-bar" style={{ width: `${((group.received[c] ?? 0) / max) * 100}%`, opacity: group.received[c] ? 1 : 0 }} />
                <span className="num">{group.received[c] ?? 0}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

export function Conduct({ account }: { account: Account }) {
  const c = t().conduct
  const penaltySources = account.datasets.filter((d) => d.game === 'conduct').map((d) => d.path)
  const penalties = [...account.penalties].sort(
    (a, b) => (parseDate(b.date_issued)?.getTime() ?? 0) - (parseDate(a.date_issued)?.getTime() ?? 0),
  )

  return (
    <div className="enter">
      <PageHead title={c.title} sub={c.sub} />

      <Section title={c.penalties} source={penaltySources}>
        {penalties.length ? (
          <Card>
            <div className="timeline">
              {penalties.map((p, i) => {
                const active = str(p.status) === 'ACTIVE'
                return (
                  <div className={`tl-row ${active ? 'active' : ''}`} key={i}>
                    <div className="tl-date">{formatDate(parseDate(p.date_issued))}</div>
                    <div className="tl-rail"><span className="dot" /></div>
                    <div className="tl-body">
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 500 }}>{label(str(p.restriction_type || p.restriction_reason)) || c.penalty}</span>
                        <span className={`tag ${active ? 'accent' : ''}`}>{label(str(p.status))}</span>
                      </div>
                      <span className="secondary">
                        {[p.restriction_type ? p.restriction_reason : null, p.sentence, p.scope].map(str).filter(Boolean).map(label).join(' · ')}
                        {p.is_manual === true && c.manual}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        ) : (
          <Empty>{c.noPenalties}</Empty>
        )}
      </Section>

      <Section title={c.reports}>
        {account.reports.length ? (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(520px, 1fr))' }}>
            {account.reports.map((g) => <Mirror key={g.source} group={g} />)}
          </div>
        ) : (
          <Empty>{c.noReports}</Empty>
        )}
      </Section>

      {penalties.length > 0 && (
        <Section title={c.allPenalties} source={penaltySources}>
          <DataTable rows={penalties} filename="penalties" />
        </Section>
      )}
    </div>
  )
}
