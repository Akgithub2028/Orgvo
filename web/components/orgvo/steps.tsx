"use client"

import { Activity, BookOpen, Check, ChevronDown, CircleAlert, Clock3, FileText, LoaderCircle, NotebookPen, Search, Users } from "lucide-react"
import { useId, useState } from "react"

import type { OpenDoc } from "@/components/orgvo/answer"
import { Critter } from "@/components/cast/cast"
import { sourceName } from "@/lib/sources"
import { stepSummary, type StepLine } from "@/lib/steps"
import { cn } from "@/lib/utils"

const TOOLS = {
  search: { label: "Search sources", live: "Searching sources", icon: Search },
  lookup: { label: "Exact phrase lookup", live: "Looking up a phrase", icon: Search },
  read_doc: { label: "Read document", live: "Reading a document", icon: BookOpen },
  find_people: { label: "Search people", live: "Looking up people", icon: Users },
  propose_memory: { label: "Propose a memory", live: "Preparing a memory", icon: NotebookPen },
}

function toolInfo(step: StepLine) {
  return TOOLS[step.tool as keyof typeof TOOLS] ?? { label: step.text, live: "Working", icon: Activity }
}

function ActivityStep({ step, running, onOpen }: { step: StepLine; running: boolean; onOpen: OpenDoc }) {
  const { label, icon: Icon } = toolInfo(step)
  const live = step.state === "running" && running
  const failed = step.state === "failed"
  return (
    <li className="relative flex min-w-0 gap-3 pb-4 last:pb-0">
      <div className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg border border-orgvo-line bg-orgvo-bg text-orgvo-muted">
        <Icon className="size-3.5" aria-hidden />
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-semibold text-orgvo-ink">{label}</span>
          {step.detail && !step.detail.startsWith("in ") ? (
            <span className="text-xs text-orgvo-muted">{step.detail}</span>
          ) : null}
          <span className={cn("ml-auto inline-flex items-center gap-1 text-xs", failed ? "text-orgvo-error-ink" : "text-orgvo-muted")}>
            {failed ? <CircleAlert className="size-3" aria-hidden /> : live ? (
              <LoaderCircle className="size-3 motion-safe:animate-spin" aria-hidden />
            ) : step.state === "done" ? <Check className="size-3 text-orgvo-ok-ink" aria-hidden /> : null}
            {failed ? "Error" : live ? "In progress" : step.state === "done" ? "Done" : "Interrupted"}
          </span>
        </div>
        {step.query && !(step.tool === "read_doc" && step.documents?.length) ? (
          <p className="mt-1 whitespace-pre-wrap break-words font-mono text-xs leading-5 text-orgvo-ink-2">{step.query}</p>
        ) : null}
        {step.sources?.length ? (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Source filters">
            {[...new Set(step.sources)].map((source) => (
              <li key={source} className="flex items-center gap-1 rounded-md border border-orgvo-line bg-orgvo-bg px-1.5 py-0.5 text-xs text-orgvo-ink-2">
                <Critter source={source} size={12} /> {sourceName(source)}
              </li>
            ))}
          </ul>
        ) : null}
        {step.documents?.length ? (
          <ul className="mt-2 flex flex-col gap-1" aria-label={step.tool === "read_doc" ? "Document read" : "Returned documents"}>
            {step.documents.map((doc) => (
              <li key={doc.ref}>
                <button
                  type="button"
                  onClick={(event) => onOpen(doc, event.currentTarget)}
                  className="flex w-full min-w-0 items-center gap-2 rounded-md border border-orgvo-line bg-orgvo-bg px-2 py-1 text-left text-xs text-orgvo-ink-2 hover:bg-orgvo-panel"
                >
                  <FileText className="size-3 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1 truncate" title={doc.title}>{doc.title || doc.doc_id}</span>
                  <span className="shrink-0 text-orgvo-muted">{sourceName(doc.source)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {step.error ? <p className="mt-1 break-words text-xs text-orgvo-error-ink">{step.error}</p> : null}
      </div>
    </li>
  )
}

export function Steps({
  steps,
  running,
  seconds,
  onOpen,
}: {
  steps: StepLine[]
  running: boolean
  seconds?: number
  onOpen: OpenDoc
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  if (!running && !steps.length) return null

  const active = steps.findLast((step) => step.state === "running")
  const summary = running ? active ? toolInfo(active).live : "Preparing the response" : stepSummary(steps)
  return (
    <section className="overflow-hidden rounded-xl border border-orgvo-line bg-orgvo-panel/60" aria-label="Answer activity" data-role="activity">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={id}
        aria-label="Answer activity"
        className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-orgvo-panel sm:px-4"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-orgvo-line bg-orgvo-bg text-orgvo-ink-2">
          {running ? <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden /> : <Activity className="size-4" aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Answer activity</span>
          <span className="block truncate text-xs text-orgvo-muted" role="status">{summary}</span>
        </span>
        {seconds !== undefined && !running ? (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-orgvo-muted">
            <Clock3 className="size-3" aria-hidden /> {seconds < 1 ? "<1s" : `${Math.round(seconds)}s`}
          </span>
        ) : null}
        <ChevronDown className={cn("size-4 shrink-0 text-orgvo-muted transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      <div id={id} hidden={!open} className="border-t border-orgvo-line px-4 py-3.5">
        {steps.length ? (
          <ol className="relative before:absolute before:top-4 before:bottom-4 before:left-4 before:border-l before:border-orgvo-line">
            {steps.map((step) => <ActivityStep key={step.id} step={step} running={running} onOpen={onOpen} />)}
          </ol>
        ) : <p className="text-sm text-orgvo-muted">Tool activity will appear as Orgvo works.</p>}
      </div>
    </section>
  )
}
