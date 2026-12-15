import { useMemo } from 'react'
import type { Account } from '../lib/model'
import { datasetTitle, gameName } from '../lib/model'
import { label, t } from '../i18n'
import { yearlyBars } from '../lib/series'
import { formatDateTime, formatMoney, formatNumber, num, str, type Row } from '../lib/values'
import { ChartCard } from '../components/ChartCard'
import { DataTable, type Column } from '../components/DataTable'
import { Card, Empty, PageHead, RankList, Section, Stat } from '../components/ui'
import { CountUp } from '../components/CountUp'
import { totalsByCurrency } from './Overview'

export function Spending({ account }: { account: Account }) {
  const s = t().spending
  const o = t().overview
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
        date: p.date?.toISOString() ?? null,
        game: gameName(p.game),
        amount: p.amount,
        currency: p.currency,
        method: p.method,
        detail: p.detail,
      })),
    [account.payments],
  )
  const paymentColumns: Column[] = [
    { key: 'date', label: s.date, width: 180, render: (_v, r) => formatDateTime(r.date ? new Date(str(r.date)) : null) },
    { key: 'game', label: s.game, width: 180 },
    { key: 'amount', label: s.amount, align: 'right', width: 120, render: (_v, r) => formatMoney(num(r.amount) ?? 0, str(r.currency)) },
    { key: 'currency', label: s.currency, width: 96 },
    { key: 'method', label: s.method, width: 140 },
    { key: 'detail', label: s.detail, width: 220 },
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
      <PageHead title={s.title} sub={s.sub} />

      <div className="grid stats">
        <Stat label={o.paid} value={totals.length ? <CountUp value={totals[0][1]} format={(n) => formatMoney(n, totals[0][0])} /> : '—'} note={o.payments(account.payments.length)} />
        <Stat label={s.rpSpent} value={<CountUp value={rpSpent} format={(n) => formatNumber(Math.round(n))} />} note={s.transactions(formatNumber(storeRows.length))} />
        <Stat label={s.refunds} value={<CountUp value={refunds} format={(n) => formatNumber(Math.round(n))} />} note={s.refundsNote} />
        <Stat label={s.otherPurchases} value={formatNumber(otherPurchases.reduce((n, d) => n + (d.rows?.length ?? 0), 0))} note={otherPurchases.map((d) => gameName(d.game)).join(', ') || s.none} />
      </div>

      <div className="grid split" style={{ marginTop: 16 }}>
        {bars.length ? (
          <ChartCard title={s.byYear(main)} source={paymentSources} bars={bars} format={(n) => formatMoney(n, main)} height={280} />
        ) : (
          <Card title={s.byYearPlain}><Empty>{o.noRealPayments}</Empty></Card>
        )}
        <Card title={s.storeTypes} source={store.map((d) => d.path)}>
          {storeTypes.length ? (
            <RankList items={storeTypes.slice(0, 8).map(([t, n]) => ({ key: t, name: label(t), value: n }))} format={formatNumber} />
          ) : (
            <Empty>{s.noStore}</Empty>
          )}
        </Card>
      </div>

      <Section title={s.paymentsTable} source={paymentSources}>
        <DataTable rows={paymentRows} columns={paymentColumns} filename="payments" filters={['game', 'method']} empty={s.noPayments} />
      </Section>

      {store.length > 0 && (
        <Section title={s.lolStore} source={store.map((d) => d.path)}>
          <DataTable rows={storeRows} filename="lol-store" filters={['type', 'is_refunded']} />
        </Section>
      )}

      {otherPurchases.map((d) => (
        <Section key={d.key} title={`${datasetTitle(d)} · ${gameName(d.game)}`} source={d.path}>
          <DataTable rows={d.rows ?? []} filename={d.name} />
        </Section>
      ))}
    </div>
  )
}
