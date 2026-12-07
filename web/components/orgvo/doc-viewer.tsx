"use client"

import { X } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { PROSE } from "@/components/orgvo/answer"
import { Markdown } from "@/components/ui/markdown"
import { Brain, critterFor, SourceChip } from "@/components/cast/cast"
import { orgvo, OrgvoError, type Citation, type Doc } from "@/lib/orgvo"
import { sourceName } from "@/lib/sources"

type Loaded = { docId: string; doc: Doc | null; error: string | null }

/** A right-side sheet with one document. Escape or the close button closes it; focus goes back to the trigger. */
export function DocViewer({
  citation,
  trigger,
  onClose,
  load = orgvo.document,
}: {
  citation: Citation | null
  trigger: HTMLElement | null
  onClose: () => void
  load?: (docId: string) => Promise<Doc>
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const docId = citation?.doc_id

  useEffect(() => {
    if (!docId) return
    let live = true
    load(docId)
      .then((doc) => live && setLoaded({ docId, doc, error: null }))
      .catch((e) => {
        if (!live) return
        const missing = e instanceof OrgvoError && e.status === 404
        setLoaded({ docId, doc: null, error: missing ? "this document isn't in the index anymore" : "couldn't load this document" })
      })
    return () => {
      live = false
    }
  }, [docId, load])

  useEffect(() => {
    if (!docId) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        onClose()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      trigger?.focus()
    }
  }, [docId, onClose, trigger])

  if (!citation) return null
  const current = loaded?.docId === citation.doc_id ? loaded : null
  const title = current?.doc?.title || citation.title
  const source = current?.doc?.source ?? citation.source
  const who = critterFor(source)

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/15" onClick={onClose} aria-hidden />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="orgvo-doc-title"
        data-source={source}
        className="orgvo-lift fixed inset-y-0 right-0 z-50 flex w-[min(560px,100vw)] flex-col bg-orgvo-bg shadow-[var(--orgvo-shadow)] min-[561px]:inset-y-3 min-[561px]:right-3 min-[561px]:rounded-[28px]"
      >
        <header className="flex items-start gap-3 px-6 pt-6 pb-4" style={{ borderBottom: `1px solid ${who.wash}` }}>
          <div className="min-w-0 flex-1">
            <SourceChip source={source} label={sourceName(source)} />
            <h2 id="orgvo-doc-title" className="mt-3 text-[22px] leading-tight font-medium tracking-[-0.03em]">
              {title}
            </h2>
            <p className="orgvo-mono mt-1.5 break-all text-orgvo-muted">{citation.doc_id}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="close document"
            className="orgvo-pill flex size-9 shrink-0 items-center justify-center bg-orgvo-panel hover:bg-orgvo-line"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {!current ? (
            <p className="flex items-center gap-2 text-[14px] text-orgvo-muted">
              <Brain size={20} eyes="up" />
              opening
            </p>
          ) : current.error ? (
            <p className="flex items-center gap-2 text-[14px] text-orgvo-muted">
              <Brain size={20} eyes="closed" />
              {current.error}
            </p>
          ) : (
            <div className={PROSE} data-role="document">
              <Markdown>{current.doc!.content}</Markdown>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
