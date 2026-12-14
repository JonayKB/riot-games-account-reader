import { useMemo } from 'react'
import type { Account } from '../lib/model'
import { monthlyBars } from '../lib/series'
import { formatDateTime, formatNumber, parseDate, str, type Row } from '../lib/values'
import { ChartCard } from '../components/ChartCard'
import { DataTable, type Column } from '../components/DataTable'
import { RecordView } from '../components/Record'
import { Card, Empty, PageHead, RankList, Section } from '../components/ui'
import { t } from '../i18n'

const loginDate = (r: Row) => parseDate(r.event_time_utc ?? r.timestamp ?? r.date)

export function Activity({ account }: { account: Account }) {
  const a = t().activity
  const sources = (re: RegExp) => account.datasets.filter((d) => d.game === 'account' && re.test(d.name)).map((d) => d.path)
  const profileSources = account.datasets.filter((d) => /^(account_info|summoner|clash)$/.test(d.name)).map((d) => d.path)

  const bars = useMemo(() => monthlyBars(account.logins.map((r) => ({ date: loginDate(r) }))), [account.logins])

  const products = useMemo(() => {
    const c = new Map<string, number>()
    for (const r of account.logins) {
      const p = str(r.product) || a.noProduct
      c.set(p, (c.get(p) ?? 0) + 1)
    }
    return [...c].sort((a, b) => b[1] - a[1])
  }, [account.logins])

  const ips = useMemo(() => {
    const map = new Map<string, { ip: string; events: number; first: Date | null; last: Date | null; products: Set<string> }>()
    for (const r of account.logins) {
      const ip = str(r.ip_address ?? r.ip)
      if (!ip) continue
      const d = loginDate(r)
      const e = map.get(ip) ?? { ip, events: 0, first: d, last: d, products: new Set<string>() }
      e.events++
      if (d && (!e.first || d < e.first)) e.first = d
      if (d && (!e.last || d > e.last)) e.last = d
      if (r.product) e.products.add(str(r.product))
      map.set(ip, e)
    }
    return [...map.values()]
      .sort((a, b) => b.events - a.events)
      .map((e) => ({ ip: e.ip, events: e.events, first: e.first?.toISOString() ?? null, last: e.last?.toISOString() ?? null, products: [...e.products].join(', ') }))
  }, [account.logins])

  const ipColumns: Column[] = [
    { key: 'ip', label: a.ip, width: 160 },
    { key: 'events', label: a.events, align: 'right', width: 112 },
    { key: 'first', label: a.firstSeen, width: 180, render: (v) => formatDateTime(parseDate(v)) },
    { key: 'last', label: a.lastSeen, width: 180, render: (v) => formatDateTime(parseDate(v)) },
    { key: 'products', label: a.products, width: 360 },
  ]

  return (
    <div className="enter">
      <PageHead title={a.title} sub={a.sub} />

      <div className="grid split">
        <Card title={a.profile} source={profileSources}>
          {Object.keys(account.profile).length ? <RecordView record={account.profile} /> : <Empty>{a.noProfile}</Empty>}
        </Card>
        <Card title={a.byProduct} source={sources(/login/)}>
          {products.length ? <RankList items={products.slice(0, 10).map(([p, n]) => ({ key: p, name: p, value: n }))} format={formatNumber} /> : <Empty>{a.noLogins}</Empty>}
        </Card>
      </div>

      {bars.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <ChartCard title={t().overview.sessionsByMonth} source={sources(/login/)} bars={bars} height={280} />
        </div>
      )}

      <Section title={a.ips} source={sources(/login/)}>
        <DataTable rows={ips} columns={ipColumns} filename="ips" filters={[]} empty={a.noIps} />
      </Section>

      <Section title={a.logins} source={sources(/login/)}>
        <DataTable rows={account.logins} filename="logins" filters={['event_type', 'product']} empty={a.noLogins} />
      </Section>

      <Section title={a.audit} source={sources(/audit/)}>
        <DataTable rows={account.audit} filename="account-changes" filters={['event_type', 'action']} empty={a.noAudit} />
      </Section>
    </div>
  )
}
