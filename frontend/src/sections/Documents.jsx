import { useEffect, useRef, useState } from 'react'
import { FileUp, FileCheck2, FileX2, Loader2, RotateCcw } from 'lucide-react'
import { NoteHeader } from '../components/ui'
import { getDocuments, uploadDocument, resetDemoData } from '../api'

export default function Documents({ onRefresh }) {
  const [docs, setDocs] = useState([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const inputRef = useRef(null)

  const load = async () => setDocs(await getDocuments())
  useEffect(() => { load() }, [])

  const handleFile = async (file) => {
    if (!file) return
    setBusy(true)
    setMessage(null)
    try {
      const result = await uploadDocument(file)
      setMessage({
        ok: true,
        text: `Extraction complete — periods updated: ${result.periods_updated.join(', ') || 'none found'}. The report now reflects this document.`,
      })
      await Promise.all([load(), onRefresh()])
    } catch (e) {
      setMessage({ ok: false, text: e.message })
      await load()
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const restore = async () => {
    await resetDemoData()
    setMessage({ ok: true, text: 'Demo dataset restored.' })
    await Promise.all([load(), onRefresh()])
  }

  return (
    <section>
      <NoteHeader
        note="A"
        title="Source documents"
        sub="AI extraction pipeline — PDF in, board report out"
      />

      <div
        className="card flex flex-col items-center justify-center gap-3 border-dashed p-10 text-center"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files[0]) }}
      >
        {busy ? (
          <>
            <Loader2 size={28} className="animate-spin text-moss" />
            <p className="text-sm text-inkgrey">
              Claude is reading the document and mapping its statements to the
              report's data model…
            </p>
          </>
        ) : (
          <>
            <FileUp size={28} className="text-moss" />
            <p className="font-display text-lg">Upload a Senus investor document</p>
            <p className="max-w-md text-sm text-inkgrey">
              Annual report, half-year results or admission document (PDF, up to
              25&nbsp;MB). Claude extracts the financial statements into the
              database and every chart recalculates.
            </p>
            <button
              onClick={() => inputRef.current?.click()}
              className="mt-1 rounded-md bg-spruce px-4 py-2 text-sm font-medium text-paper hover:bg-spruce-soft"
            >
              Choose PDF
            </button>
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => handleFile(e.target.files[0])}
            />
          </>
        )}
      </div>

      {message && (
        <p
          className={`mt-4 rounded-md border p-3 text-sm ${
            message.ok
              ? 'border-moss/40 bg-moss/10 text-spruce'
              : 'border-brick/40 bg-brick/10 text-brick'
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="card mt-6 p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Extraction history</h3>
          <button
            onClick={restore}
            className="flex items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1 text-xs text-inkgrey hover:border-moss hover:text-moss"
          >
            <RotateCcw size={12} /> Restore demo data
          </button>
        </div>
        {docs.length === 0 ? (
          <p className="mt-3 text-sm text-inkgrey">
            No documents yet. The report is currently running on the reconciled
            demo dataset.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-hairline/60">
            {docs.map((d) => (
              <li key={d.id} className="flex items-start gap-3 py-3 text-sm">
                {d.status === 'extracted' ? (
                  <FileCheck2 size={16} className="mt-0.5 shrink-0 text-moss" />
                ) : (
                  <FileX2 size={16} className="mt-0.5 shrink-0 text-brick" />
                )}
                <div>
                  <p className="font-medium">{d.filename}</p>
                  <p className="text-xs text-inkgrey">
                    {new Date(d.uploaded_at).toLocaleString()} · {d.status}
                    {d.detail ? ` · ${d.detail}` : ''}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
