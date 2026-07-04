import {
  BarChart, Bar, ComposedChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine, LabelList, Cell,
} from 'recharts'
import { NoteHeader, InsightPanel, ChartCard, KpiCard, C, tooltipStyle, moneyTick } from '../components/ui'
import { eur, eurCompact, pct, monthLabel } from '../lib/format'

export default function Growth({ report, insights, onRefresh }) {
  const g = report.growth
  const yearly = g.yearly
  const latest = yearly[yearly.length - 1] || {}
  const monthly = g.monthly.map((m) => ({ ...m, label: monthLabel(m.month) }))
  const traj = g.senus_2030

  return (
    <section>
      <NoteHeader note="2" title="Growth & revenue" sub="YoY, MoM, customers and bookings" />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label={'Revenue growth (' + latest.period + ')'} value={pct(latest.revenue_growth_pct)} />
        {g.h1_comparison && (
          <KpiCard label="H1 FY2026 vs H1 FY2025" value={pct(g.h1_comparison.growth_pct)} note={eurCompact(g.h1_comparison.current) + ' vs ' + eurCompact(g.h1_comparison.prior)} />
        )}
        <KpiCard label={'Customer growth (' + latest.period + ')'} value={pct(latest.customer_growth_pct)} />
        <KpiCard label={'Revenue per account (' + latest.period + ')'} value={eur(latest.arpa)} note="ARPA" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <ChartCard title="Annual revenue" footnote="FY2025 revenue of €836,991 is the published anchor figure.">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={yearly}>
              <CartesianGrid stroke={C.hairline} vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={moneyTick} tick={{ fontSize: 11 }} width={58} />
              <Tooltip {...tooltipStyle} formatter={(v) => eur(v)} />
              <Bar dataKey="revenue" name="Revenue" fill={C.spruce} radius={[4, 4, 0, 0]}>
                <LabelList dataKey="revenue_growth_pct" position="top" formatter={(v) => (v == null ? '' : pct(v))} style={{ fontSize: 11, fill: C.moss, fontFamily: '"IBM Plex Mono", monospace' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Month-on-month revenue growth" footnote="Seasonality reflects agri reporting cycles; the dashed line marks 3.4% MoM (≈50% annualised).">
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={monthly}>
              <CartesianGrid stroke={C.hairline} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={3} />
              <YAxis tickFormatter={(v) => v + '%'} tick={{ fontSize: 11 }} width={44} />
              <Tooltip {...tooltipStyle} formatter={(v) => (v == null ? '—' : v + '%')} />
              <ReferenceLine y={3.4} stroke={C.harvest} strokeDasharray="4 4" />
              <Bar dataKey="mom_growth_pct" name="MoM growth" radius={[3, 3, 0, 0]}>
                {monthly.map((m, i) => (
                  <Cell key={i} fill={(m.mom_growth_pct ?? 0) >= 0 ? C.moss : C.brick} />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Bookings vs recognised revenue (monthly)" footnote="Bookings are new contracted value; the gap over revenue builds deferred revenue.">
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={monthly}>
              <CartesianGrid stroke={C.hairline} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={3} />
              <YAxis tickFormatter={moneyTick} tick={{ fontSize: 11 }} width={58} />
              <Tooltip {...tooltipStyle} formatter={(v) => eur(v)} />
              <Bar dataKey="bookings" name="Bookings" fill={C.mossFaint} stroke={C.moss} radius={[3, 3, 0, 0]} />
              <Line dataKey="revenue" name="Revenue" stroke={C.spruce} strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Senus 2030 trajectory" footnote="Required path at exactly 50% CAGR from FY2025 actual revenue; FY2026 point is the H1-annualised run rate.">
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={traj}>
              <CartesianGrid stroke={C.hairline} vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={moneyTick} tick={{ fontSize: 11 }} width={58} />
              <Tooltip {...tooltipStyle} formatter={(v) => eur(v)} />
              <Line dataKey="required" name="≥50% CAGR path" stroke={C.harvest} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
              <Line dataKey="actual_or_run_rate" name="Actual / run rate" stroke={C.spruce} strokeWidth={2} dot={{ r: 4 }} connectNulls />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <InsightPanel section="growth" insights={insights} onRefresh={onRefresh} />
    </section>
  )
}
