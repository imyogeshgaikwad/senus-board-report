import { useState } from 'react'
import { Sparkles, RefreshCw } from 'lucide-react'
import { eurCompact, pct } from '../lib/format'
import { generateInsight } from '../api'

/* Design tokens shared with charts */
export const C = {
  spruce: '#1C3A2E',
  moss: '#4A7A5C',
  harvest: '#B8742C',
  brick: '#A6432D',
  inkgrey: '#5C645C',
  hairline: '#DDDAD0',
  mossFaint: '#4A7A5C22',
}

/* Section headers styled like statutory notes to the accounts —
   the report's signature device. */
export function NoteHeader({ note, title, sub }) {
  return (
    <header className="mb-6">
      <p className="font-ledger text-[11px] uppercase tracking-[0.2em] text-harvest">
        Note {note}
      </p>
      <div className="flex items-baseline justify-between gap-4 flex-wrap">
        <h2 className="font-display text-3xl text-spruce">{title}</h2>
        {sub && <p className="text-sm text-inkgrey">{sub}</p>}
      </div>
      <div className="note-rule mt-3" />
    </header>
  )
}

export function KpiCard({ label, value, delta, note, tone }) {
  const deltaColor =
    delta == null ? '' : delta >= 0 ? 'text-moss' : 'text-brick'
  return (
    <div className="card p-4">
      <p className="text-xs uppercase tracking-wide text-inkgrey">{label}</p>
      <p className={`ledger-num mt-2 text-2xl ${tone || 'text-spruce'}`}>{value}</p>
      <div className="mt-1 h-5 text-xs">
        {delta != null && (
          <span className={`ledger-num ${deltaColor}`}>{pct(delta)} YoY</span>
        )}
        {note && <span className="text-inkgrey">{note}</span>}
      </div>
    </div>
  )
}

export function DataBadge({ status }) {
  const demo = status !== 'extracted'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
        demo
          ? 'border-harvest/40 bg-harvest/10 text-harvest'
          : 'border-moss/40 bg-moss/10 text-moss'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${demo ? 'bg-harvest' : 'bg-moss'}`} />
      {demo ? 'Demo data — upload documents to replace' : 'AI-extracted data'}
    </span>
  )
}

/* AI commentary block, one per section. */
export function InsightPanel({ section, insights, onRefresh }) {
  const [busy, setBusy] = useState(false)
  const ins = insights?.[section]

  const regenerate = async () => {
    setBusy(true)
    try {
      await generateInsight(section)
      await onRefresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card mt-6 border-l-4 border-l-moss p-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-moss">
          <Sparkles size={14} /> Board commentary
        </p>
        <button
          onClick={regenerate}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1 text-xs text-inkgrey hover:border-moss hover:text-moss disabled:opacity-50"
        >
          <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
          {ins ? 'Regenerate' : 'Generate'}
        </button>
      </div>
      {ins ? (
        <>
          <p className="mt-3 text-[15px] leading-relaxed text-spruce-soft">{ins.content}</p>
          <p className="mt-2 text-[11px] text-inkgrey">Source: {ins.model}</p>
        </>
      ) : (
        <p className="mt-3 text-sm text-inkgrey">
          No commentary yet for this section. Generate it to add AI analysis of the
          figures above.
        </p>
      )}
    </div>
  )
}

export function ChartCard({ title, children, footnote }) {
  return (
    <div className="card p-5">
      <h3 className="mb-4 text-sm font-semibold text-spruce">{title}</h3>
      {children}
      {footnote && <p className="mt-3 text-[11px] text-inkgrey">{footnote}</p>}
    </div>
  )
}

export const tooltipStyle = {
  contentStyle: {
    background: '#fff',
    border: `1px solid ${C.hairline}`,
    borderRadius: 8,
    fontSize: 12,
    fontFamily: '"IBM Plex Mono", monospace',
  },
}

export const moneyTick = (v) => eurCompact(v)
