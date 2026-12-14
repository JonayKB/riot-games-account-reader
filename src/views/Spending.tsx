import { useMemo } from 'react'
import type { Account } from '../lib/model'
import { GAME_NAMES } from '../lib/model'
import { label } from '../lib/labels'
import { yearlyBars } from '../lib/series'
import { formatDateTime, formatMoney, formatNumber, num, str, type Row } from '../lib/values'
import { ChartCard } from '../components/ChartCard'
import { DataTable, type Column } from '../components/DataTable'
import { Card, Empty, PageHead, RankList, Section, Stat } from '../components/ui'
import { totalsByCurrency } from './Overview'

export function Spending({ account }: { account: Account }) {
  const totals = totalsByCurrency(account)
  const main = totals[0]?.[0] ?? 'EUR'
  const paymentSources = [...new Set(account.payments.map((p) => p.source))]

  const bars = useMemo(
    () => yearlyBars(account.payments.filter((p) => p.currency === main).map((p) => ({ date: p.date, weight: p.amount }))),
    [account.payments, main],
  )

  const paymentRows = useMemo(
    () =>
      account.payments.map((p) => ({
        fecha: p.date?.toISOString() ?? null,
        juego: GAME_NAMES[p.game],
        importe: p.amount,
        moneda: p.currency,
        metodo: p.method,
        detalle: p.detail,
      })),
    [account.payments],
  )
  const paymentColumns: Column[] = [
    { key: 'fecha', label: 'Fecha', width: 180, render: (_v, r) => formatDateTime(r.fecha ? new Date(str(r.fecha)) : null) },
    { key: 'juego', label: 'Juego', width: 180 },
    { key: 'importe', label: 'Importe', align: 'right', width: 120, render: (_v, r) => formatMoney(num(r.importe) ?? 0, str(r.moneda)) },
    { key: 'moneda', label: 'Moneda', width: 96 },
    { key: 'metodo', label: 'Método', width: 140 },
    { key: 'detalle', label: 'Detalle', width: 220 },
  ]

  const store = account.datasets.filter((d) => d.rows && /store_transactions/.test(d.name))
  const storeRows: Row[] = store.flatMap((d) => d.rows ?? [])
  const storeTypes = useMemo(() => {
    const c = new Map<string, number>()
    for (const r of storeRows) c.set(str(r.type), (c.get(str(r.type)) ?? 0) + 1)
    return [...c].sort((a, b) => b[1] - a[1])
  }, [storeRows])
  const refunds = storeRows.filter((r) => str(r.type) === 'REFUND' || str(r.is_refunded) === '1').length
  const rpSpent = storeRows.reduce((s, r) => {
    const d = num(r.rp_delta)
    return d !== null && d < 0 ? s - d : s
  }, 0)

  const otherPurchases = account.datasets.filter((d) => /purchase/.test(d.name) && !/rp_purchase|payment/.test(d.name) && !d.empty)

  return (
    <div className="enter">
      <PageHead title="Compras y pagos" sub="Lo que pagaste con dinero real y en qué gastaste la moneda de cada juego" />

      <div className="grid stats">
        <Stat label="Pagado con dinero real" value={totals.length ? formatMoney(totals[0][1], totals[0][0]) : '—'} note={`${account.payments.length} pagos`} />
        <Stat label="RP gastados en la tienda" value={formatNumber(rpSpent)} note={`${formatNumber(storeRows.length)} transacciones`} />
        <Stat label="Reembolsos" value={formatNumber(refunds)} note="En la tienda de League of Legends" />
        <Stat label="Compras en otros juegos" value={formatNumber(otherPurchases.reduce((n, d) => n + (d.rows?.length ?? 0), 0))} note={otherPurchases.map((d) => GAME_NAMES[d.game]).join(', ') || 'Ninguna'} />
      </div>

      <div className="grid split" style={{ marginTop: 16 }}>
        {bars.length ? (
          <ChartCard title={`Pagos por año (${main})`} source={paymentSources} bars={bars} format={(n) => formatMoney(n, main)} height={280} />
        ) : (
          <Card title="Pagos por año"><Empty>Sin pagos con dinero real</Empty></Card>
        )}
        <Card title="Tipos de transacción en la tienda" source={store.map((d) => d.path)}>
          {storeTypes.length ? (
            <RankList items={storeTypes.slice(0, 8).map(([t, n]) => ({ key: t, name: label(t), value: n }))} format={formatNumber} />
          ) : (
            <Empty>Sin transacciones de tienda</Empty>
          )}
        </Card>
      </div>

      <Section title="Pagos con dinero real" source={paymentSources}>
        <DataTable rows={paymentRows} columns={paymentColumns} filename="pagos" filters={['juego', 'metodo']} empty="Sin pagos" />
      </Section>

      {store.length > 0 && (
        <Section title="Tienda de League of Legends" source={store.map((d) => d.path)}>
          <DataTable rows={storeRows} filename="tienda-lol" filters={['type', 'is_refunded']} />
        </Section>
      )}

      {otherPurchases.map((d) => (
        <Section key={d.key} title={`${d.title} · ${GAME_NAMES[d.game]}`} source={d.path}>
          <DataTable rows={d.rows ?? []} filename={d.name} />
        </Section>
      ))}
    </div>
  )
}
