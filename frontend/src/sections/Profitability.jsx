import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, PieChart, Pie, Cell, Legend, ReferenceLine,
} from 'recharts'
import { NoteHeader, InsightPanel, ChartCard, KpiCard, C, tooltipStyle, moneyTick } from '../components/ui'
import { eur, eurCompact, pct } from '../lib/format'

const COST_COLORS = {
  cost_of_sales: C.spruce,
  sales_marketing: C.harvest,
  rd_expenses: C.moss,
  admin_expenses: C.inkgrey,
}
const COST_LABELS = {
  cost_of_sales: 'Cost of sales',
  sales_marketing: 'Sales & marketing',
  rd_expenses: 'R&D (expensed)',
  admin_expenses: 'Administration',
}

export default function Profitability({ report, insights, onRefresh }) {
  const rows = report.profitability.periods.filter((p) => p.period_type !== 'half' || p.period === 'H1 FY2026')
  const latest = rows[rows.length - 1] || {}
  const donut = Object.entries(latest.cost_breakdown || {}).map(([k, v]) => ({
    name: COST_LABELS[k] || k, value: v, key: k,
  }))

  return (
    <section>
      <NoteHeader note="3" title="Profitability" sub="Margins and cost structure" />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label={'Gross margin (' + latest.period + ')'} value={latest.gross_margin_pct + '%'} />
        <KpiCard label={'EBITDA (' + latest.period + ')'} value={eurCompact(latest.ebitda)} note={pct(latest.ebitda_margin_pct, false) + ' margin'} tone={latest.ebitda < 0 ? 'text-brick' : 'text-moss'} />
        <KpiCard label={'Operating margin (' + latest.period + ')'} value={pct(latest.operating_margin_pct, false)} />
        <KpiCard label="Path to breakeven" value={latest.ebitda_margin_pct > -10 ? 'Near' : 'Investing'} note="EBITDA loss narrowing period on period" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <ChartCard title="Margin progression" footnote="Gross margin expands with software mix; EBITDA margin improves as revenue outgrows the cost base.">
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={rows}>
              <CartesianGrid stroke={C.hairline} vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => v + '%'} tick={{ fontSize: 11 }} width={46} />
              <Tooltip {...tooltipStyle} formatter={(v) => v + '%'} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine y={0} stroke={C.inkgrey} />
              <Line dataKey="gross_margin_pct" name="Gross margin" stroke={C.moss} strokeWidth={2} dot={{ r: 3 }} />
              <Line dataKey="ebitda_margin_pct" name="EBITDA margin" stroke={C.harvest} strokeWidth={2} dot={{ r: 3 }} />
              <Line dataKey="operating_margin_pct" name="Operating margin" stroke={C.brick} strokeWidth={2} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title={'Cost breakdown — ' + latest.period} footnote="Excludes depreciation & amortisation; capitalised development sits in the cash flow, not operating costs.">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={donut} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={2}>
                {donut.map((d) => (
                  <Cell key={d.key} fill={COST_COLORS[d.key]} />
                ))}
              </Pie>
              <Tooltip {...tooltipStyle} formatter={(v) => eur(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="card mt-6 overflow-x-auto p-5">
        <h3 className="mb-3 text-sm font-semibold">Income statement summary (EUR)</h3>
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-hairline text-left text-xs uppercase tracking-wide text-inkgrey">
              <th className="py-2">Period</th>
              <th className="py-2 text-right">Revenue</th>
              <th className="py-2 text-right">Gross profit</th>
              <th className="py-2 text-right">EBITDA</th>
              <th className="py-2 text-right">Operating result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.period} className="border-b border-hairline/60 last:border-0">
                <td className="py-2">{r.period}</td>
                <td className="ledger-num py-2 text-right">{eur(r.revenue)}</td>
                <td className="ledger-num py-2 text-right">{eur(r.gross_profit)}</td>
                <td className={'ledger-num py-2 text-right ' + (r.ebitda < 0 ? 'text-brick' : 'text-moss')}>{eur(r.ebitda)}</td>
                <td className={'ledger-num py-2 text-right ' + (r.operating_profit < 0 ? 'text-brick' : 'text-moss')}>{eur(r.operating_profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <InsightPanel section="profitability" insights={insights} onRefresh={onRefresh} />
    </section>
  )
}
