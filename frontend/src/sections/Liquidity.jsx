import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Cell, ReferenceLine, LabelList,
} from 'recharts'
import { NoteHeader, InsightPanel, ChartCard, KpiCard, C, tooltipStyle, moneyTick } from '../components/ui'
import { eur, eurCompact } from '../lib/format'

export default function Liquidity({ report, insights, onRefresh }) {
  const L = report.liquidity
  // Waterfall: floating bars via [base, height]
  const bridge = L.bridge.map((s) => {
    const lo = s.is_total ? Math.min(0, s.value) : Math.min(s.start, s.start + s.value)
    const hi = s.is_total ? Math.max(0, s.value) : Math.max(s.start, s.start + s.value)
    return { ...s, base: lo, height: hi - lo }
  })

  return (
    <section>
      <NoteHeader note="4" title="Cash & liquidity" sub={'EBITDA to free cash flow · ' + (L.bridge_period || '')} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label={'Cash (as at ' + L.cash_as_at + ')'} value={eurCompact(L.cash)} note="post Euronext admission" />
        <KpiCard label={'Free cash flow (' + L.bridge_period + ')'} value={eurCompact(L.free_cash_flow)} tone={L.free_cash_flow < 0 ? 'text-brick' : 'text-moss'} />
        <KpiCard label="Cash runway" value={L.runway_months ? L.runway_months + ' mo' : '—'} note={L.runway_note || 'at latest-period burn rate'} tone={L.runway_months && L.runway_months < 12 ? 'text-brick' : 'text-moss'} />
        <KpiCard label="Working capital" value={eurCompact(L.working_capital)} note={'current ratio ' + (L.current_ratio ?? '—')} />
      </div>

      <div className="mt-6">
        <ChartCard
          title={'EBITDA → free cash flow bridge (' + L.bridge_period + ')'}
          footnote="Each bar floats from the running subtotal; the final bar is total free cash flow. Capitalised development is the largest cash investment and sits below EBITDA."
        >
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={bridge} margin={{ top: 24 }}>
              <CartesianGrid stroke={C.hairline} vertical={false} />
              <XAxis dataKey="step" tick={{ fontSize: 11 }} interval={0} angle={-14} textAnchor="end" height={54} />
              <YAxis tickFormatter={moneyTick} tick={{ fontSize: 11 }} width={64} />
              <Tooltip
                {...tooltipStyle}
                formatter={(v, name, entry) => [eur(entry.payload.value), entry.payload.step]}
              />
              <ReferenceLine y={0} stroke={C.inkgrey} />
              {/* invisible base */}
              <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
              <Bar dataKey="height" stackId="w" radius={[3, 3, 3, 3]}>
                <LabelList dataKey="value" position="top" formatter={(v) => eurCompact(v)} style={{ fontSize: 10, fontFamily: '"IBM Plex Mono", monospace', fill: C.inkgrey }} />
                {bridge.map((s, i) => (
                  <Cell
                    key={i}
                    fill={s.is_total ? C.spruce : s.value >= 0 ? C.moss : C.brick}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <InsightPanel section="liquidity" insights={insights} onRefresh={onRefresh} />
    </section>
  )
}
