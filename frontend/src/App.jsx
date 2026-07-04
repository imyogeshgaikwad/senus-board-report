import { useEffect, useState, useCallback } from 'react'
import {
  LayoutDashboard, TrendingUp, PieChart, Droplets, Scale,
  Percent, FileUp, Leaf,
} from 'lucide-react'
import { getReport, getInsights } from './api'
import { DataBadge } from './components/ui'
import Overview from './sections/Overview'
import Growth from './sections/Growth'
import Profitability from './sections/Profitability'
import Liquidity from './sections/Liquidity'
import Solvency from './sections/Solvency'
import Returns from './sections/Returns'
import Documents from './sections/Documents'

const NAV = [
  { id: 'overview', label: 'Executive overview', note: '1', icon: LayoutDashboard },
  { id: 'growth', label: 'Growth & revenue', note: '2', icon: TrendingUp },
  { id: 'profitability', label: 'Profitability', note: '3', icon: PieChart },
  { id: 'liquidity', label: 'Cash & liquidity', note: '4', icon: Droplets },
  { id: 'solvency', label: 'Solvency & leverage', note: '5', icon: Scale },
  { id: 'returns', label: 'Returns', note: '6', icon: Percent },
  { id: 'documents', label: 'Source documents', note: 'A', icon: FileUp },
]

export default function App() {
  const [report, setReport] = useState(null)
  const [insights, setInsights] = useState({})
  const [active, setActive] = useState('overview')
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    try {
      const [r, i] = await Promise.all([getReport(), getInsights()])
      setReport(r)
      setInsights(i)
      setError(null)
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8">
        <div className="card max-w-md p-6 text-center">
          <p className="font-display text-xl">The report can't reach the API</p>
          <p className="mt-2 text-sm text-inkgrey">
            Start the backend with <code className="font-ledger">uvicorn app.main:app --reload</code> in
            the backend folder, then reload this page. ({error})
          </p>
        </div>
      </div>
    )
  }

  if (!report) {
    return (
      <div className="flex min-h-screen items-center justify-center text-inkgrey">
        Preparing the board report…
      </div>
    )
  }

  const sectionProps = { report, insights, onRefresh: refresh }
  const sections = {
    overview: <Overview {...sectionProps} />,
    growth: <Growth {...sectionProps} />,
    profitability: <Profitability {...sectionProps} />,
    liquidity: <Liquidity {...sectionProps} />,
    solvency: <Solvency {...sectionProps} />,
    returns: <Returns {...sectionProps} />,
    documents: <Documents onRefresh={refresh} />,
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px]">
      {/* Contents sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-hairline bg-spruce px-5 py-7 text-paper md:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-moss/30">
            <Leaf size={18} className="text-paper" />
          </span>
          <div>
            <p className="font-display text-lg leading-tight">Senus PLC</p>
            <p className="text-[11px] uppercase tracking-[0.18em] text-paper/60">
              Board report
            </p>
          </div>
        </div>

        <p className="mt-8 font-ledger text-[10px] uppercase tracking-[0.25em] text-paper/50">
          Contents
        </p>
        <nav className="mt-3 flex flex-col gap-1">
          {NAV.map(({ id, label, note, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActive(id)}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                active === id
                  ? 'bg-paper text-spruce'
                  : 'text-paper/75 hover:bg-white/10 hover:text-paper'
              }`}
            >
              <span className="font-ledger text-[11px] opacity-70">{note}</span>
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-auto space-y-3 text-[11px] text-paper/60">
          <p>{report.overview.listing}</p>
          <p>Fiscal year ends 30 June · figures in EUR</p>
        </div>
      </aside>

      {/* Mobile nav */}
      <div className="fixed bottom-0 left-0 right-0 z-10 flex gap-1 overflow-x-auto border-t border-hairline bg-panel p-2 md:hidden">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActive(id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-xs ${
              active === id ? 'bg-spruce text-paper' : 'text-inkgrey'
            }`}
          >
            <Icon size={14} /> {label.split(' ')[0]}
          </button>
        ))}
      </div>

      <main className="min-w-0 flex-1 px-5 pb-24 pt-7 md:px-10 md:pb-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-inkgrey">
            Performance report · prepared for management, the board, equity
            investors and credit providers
          </p>
          <DataBadge status={report.overview.data_status} />
        </div>
        {sections[active]}
      </main>
    </div>
  )
}
