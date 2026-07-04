import {
  ComposedChart, Area, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { KpiCard, NoteHeader, InsightPanel, ChartCard, C, tooltipStyle, moneyTick } from '../components/ui'
import { eur, eurCompact, monthLabel } from '../lib/format'

export default function Overview({ report, insights, onRefresh }) {
  const k = report.overview.kpis
  const monthly = report.growth.monthly.map((m) => ({
    ...m, label: monthLabel(m.month),
  }))

  return (
    <section>
      <NoteHeader
        note="1"
        title="Executive overview"
        sub="Natural Capital management software · Ireland, UK and mainland Europe"
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard label={k.latest_revenue.label} value={eurCompact(k.latest_revenue.value)} delta={k.latest_revenue.delta_pct} />
        {k.h1_revenue && (
          <KpiCard label={k.h1_revenue.label} value={eurCompact(k.h1_revenue.value)} delta={k.h1_revenue.delta_pct} />
        )}
        <KpiCard label={k.customers.label} value={k.customers.value} delta={k.customers.delta_pct} />
        <KpiCard label={k.gross_margin.label} value={k.gross_margin.value_pct + '%'} />
        <KpiCard label={k.cash.label} value={eurCompact(k.cash.value)} note={'as at ' + k.cash.as_at} />
        <KpiCard
          label={k.runway.label}
          value={k.runway.months ? k.runway.months + ' mo' : '—'}
          note={k.runway.note || 'at current burn'}
          tone={k.runway.months && k.runway.months < 12 ? 'text-brick' : 'text-moss'}
        />
      </div>

      <div className="mt-6">
        <ChartCard
          title="Monthly revenue and customer accounts"
          footnote="Revenue (area, left axis) against customer accounts (line, right axis). Fiscal years end 30 June."
        >
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={monthly}>
              <CartesianGrid stroke={C.hairline} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={2} />
              <YAxis yAxisId="rev" tickFormatter={moneyTick} tick={{ fontSize: 11 }} width={58} />
              <YAxis yAxisId="cust" orientation="right" tick={{ fontSize: 11 }} width={36} />
              <Tooltip {...tooltipStyle} formatter={(v, name) => (name === 'Revenue' ? eur(v) : v)} />
              <Area yAxisId="rev" name="Revenue" dataKey="revenue" stroke={C.spruce} fill={C.mossFaint} strokeWidth={2} />
              <Line yAxisId="cust" name="Customers" dataKey="customers" stroke={C.harvest} strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <InsightPanel section="overview" insights={insights} onRefresh={onRefresh} />
    </section>
  )
}
