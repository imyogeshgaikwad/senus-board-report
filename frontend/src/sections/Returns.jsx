import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ReferenceLine, LabelList, Cell,
} from 'recharts'
import { NoteHeader, InsightPanel, ChartCard, KpiCard, C, tooltipStyle } from '../components/ui'
import { eurCompact, pct } from '../lib/format'

export default function Returns({ report, insights, onRefresh }) {
  const rows = report.returns.periods
  const latest = rows[rows.length - 1] || {}

  return (
    <section>
      <NoteHeader note="6" title="Returns" sub="Return on capital employed" />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
        <KpiCard label={'ROCE (' + latest.period + (latest.annualised ? ', annualised' : '') + ')'} value={pct(latest.roce_pct, false)} tone={latest.roce_pct < 0 ? 'text-brick' : 'text-moss'} />
        <KpiCard label="Capital employed" value={eurCompact(latest.capital_employed)} note="total assets − current liabilities" />
        <KpiCard label="Trajectory" value={rows.length > 1 && latest.roce_pct > rows[0].roce_pct ? 'Improving' : 'Flat'} note="loss per euro of capital is shrinking" />
      </div>

      <div className="mt-6">
        <ChartCard title="ROCE by period" footnote="Negative ROCE is expected pre-breakeven; the board metric is the improvement trend. H1 FY2026 is annualised.">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={rows} margin={{ top: 24 }}>
              <CartesianGrid stroke={C.hairline} vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => v + '%'} tick={{ fontSize: 11 }} width={46} />
              <Tooltip {...tooltipStyle} formatter={(v) => v + '%'} />
              <ReferenceLine y={0} stroke={C.inkgrey} />
              <Bar dataKey="roce_pct" name="ROCE" radius={[4, 4, 0, 0]}>
                <LabelList dataKey="roce_pct" position="top" formatter={(v) => v + '%'} style={{ fontSize: 11, fontFamily: '"IBM Plex Mono", monospace', fill: C.inkgrey }} />
                {rows.map((r, i) => (
                  <Cell key={i} fill={r.roce_pct < 0 ? C.brick : C.moss} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <InsightPanel section="returns" insights={insights} onRefresh={onRefresh} />
    </section>
  )
}
