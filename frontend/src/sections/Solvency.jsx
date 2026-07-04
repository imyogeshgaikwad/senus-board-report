import { NoteHeader, InsightPanel, KpiCard } from '../components/ui'
import { eurCompact } from '../lib/format'

export default function Solvency({ report, insights, onRefresh }) {
  const S = report.solvency

  return (
    <section>
      <NoteHeader note="5" title="Solvency & leverage" sub={'As at ' + S.as_at} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Gross debt" value={eurCompact(S.gross_debt)} />
        <KpiCard label="Net debt / (net cash)" value={eurCompact(S.net_debt)} tone={S.net_debt < 0 ? 'text-moss' : 'text-spruce'} note={S.net_debt < 0 ? 'net cash position' : ''} />
        <KpiCard label="Debt / equity" value={S.debt_to_equity + 'x'} />
        <KpiCard label="Debt service (period)" value={eurCompact(S.debt_service)} note="interest + scheduled principal" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <h3 className="text-sm font-semibold">Debt service coverage ratio</h3>
          <p className="ledger-num mt-3 text-5xl text-brick">{S.dscr}x</p>
          <p className="mt-2 text-xs text-inkgrey">EBITDA ÷ (interest paid + principal repaid), {S.period}</p>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-hairline">
            <div
              className={'h-full ' + (S.dscr >= 1 ? 'bg-moss' : 'bg-brick')}
              style={{ width: Math.max(4, Math.min(100, ((S.dscr + 1) / 2.5) * 100)) + '%' }}
            />
          </div>
          <p className="mt-1 flex justify-between font-ledger text-[10px] text-inkgrey">
            <span>−1.0x</span><span>1.0x covenant-style threshold</span><span>1.5x</span>
          </p>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-semibold">Interest cover</h3>
          <p className="ledger-num mt-3 text-5xl text-spruce">{S.interest_cover}x</p>
          <p className="mt-2 text-xs text-inkgrey">EBITDA ÷ interest paid, {S.period}</p>
          {S.note && (
            <p className="mt-4 rounded-md border border-harvest/30 bg-harvest/10 p-3 text-sm text-spruce-soft">
              {S.note}
            </p>
          )}
        </div>
      </div>

      <InsightPanel section="solvency" insights={insights} onRefresh={onRefresh} />
    </section>
  )
}
