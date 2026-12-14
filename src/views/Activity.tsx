import { useMemo } from 'react'
import type { Account } from '../lib/model'
import { monthlyBars } from '../lib/series'
import { formatDateTime, formatNumber, parseDate, str, type Row } from '../lib/values'
import { ChartCard } from '../components/ChartCard'
import { DataTable, type Column } from '../components/DataTable'
import { RecordView } from '../components/Record'
import { Card, Empty, PageHead, RankList, Section } from '../components/ui'

const loginDate = (r: Row) => parseDate(r.event_time_utc ?? r.timestamp ?? r.date)

export function Activity({ account }: { account: Account }) {
  const sources = (re: RegExp) => account.datasets.filter((d) => d.game === 'account' && re.test(d.name)).map((d) => d.path)
  const profileSources = account.datasets.filter((d) => /^(account_info|summoner|clash)$/.test(d.name)).map((d) => d.path)

  const bars = useMemo(() => monthlyBars(account.logins.map((r) => ({ date: loginDate(r) }))), [account.logins])

  const products = useMemo(() => {
    const c = new Map<string, number>()
    for (const r of account.logins) {
      const p = str(r.product) || 'Sin producto'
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
    { key: 'ip', label: 'IP', width: 160 },
    { key: 'events', label: 'Eventos', align: 'right', width: 112 },
    { key: 'first', label: 'Primera vez', width: 180, render: (v) => formatDateTime(parseDate(v)) },
    { key: 'last', label: 'Última vez', width: 180, render: (v) => formatDateTime(parseDate(v)) },
    { key: 'products', label: 'Productos', width: 360 },
  ]

  return (
    <div className="enter">
      <PageHead title="Cuenta y actividad" sub="Tus datos de perfil, cada inicio y cierre de sesión que Riot registró y los cambios hechos en la cuenta" />

      <div className="grid split">
        <Card title="Perfil" source={profileSources}>
          {Object.keys(account.profile).length ? <RecordView record={account.profile} /> : <Empty>Sin datos de perfil</Empty>}
        </Card>
        <Card title="Por producto" source={sources(/login/)}>
          {products.length ? <RankList items={products.slice(0, 10).map(([p, n]) => ({ key: p, name: p, value: n }))} format={formatNumber} /> : <Empty>Sin inicios de sesión</Empty>}
        </Card>
      </div>

      {bars.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <ChartCard title="Eventos de sesión por mes" source={sources(/login/)} bars={bars} height={280} />
        </div>
      )}

      <Section title="Direcciones IP" source={sources(/login/)}>
        <DataTable rows={ips} columns={ipColumns} filename="ips" filters={[]} empty="Sin direcciones IP" />
      </Section>

      <Section title="Inicios de sesión" source={sources(/login/)}>
        <DataTable rows={account.logins} filename="inicios-de-sesion" filters={['event_type', 'product']} empty="Sin inicios de sesión" />
      </Section>

      <Section title="Cambios en la cuenta" source={sources(/audit/)}>
        <DataTable rows={account.audit} filename="cambios-cuenta" filters={['event_type', 'action']} empty="Sin cambios registrados" />
      </Section>
    </div>
  )
}
