"use client"

import { useCallback, useEffect, useState } from "react"
import { Archive, Check, Clock3, NotebookPen } from "lucide-react"

import { Brain } from "@/components/cast/cast"
import { MemoryCard, type Decide } from "@/components/orgvo/memory-card"
import { PageHeading } from "@/components/orgvo/page-heading"
import { memoriesChanged } from "@/components/orgvo/turn"
import { useIdentity } from "@/lib/identity"
import { orgvo, OrgvoError, type Memory } from "@/lib/orgvo"
import { cn } from "@/lib/utils"

const TABS = [
  { id: "waiting", label: "Waiting", icon: Clock3, statuses: ["pending"] },
  { id: "remembered", label: "Remembered", icon: Check, statuses: ["approved"] },
  { id: "history", label: "History", icon: Archive, statuses: ["rejected", "forgotten"] },
] as const

type TabId = (typeof TABS)[number]["id"]

const NEXT = { approve: "approved", reject: "rejected", forget: "forgotten" } as const

const EMPTY: Record<TabId, string> = {
  waiting: "Propose a note or ask Orgvo to remember a decision in chat.",
  remembered: "Approved notes appear here.",
  history: "Rejected and forgotten notes appear here.",
}

export default function MemoryPage() {
  const { person } = useIdentity()
  const [memories, setMemories] = useState<Memory[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [tab, setTab] = useState<TabId>("waiting")
  const [errors, setErrors] = useState<Record<number, string>>({})
  const [draft, setDraft] = useState("")
  const [proposing, setProposing] = useState(false)
  const [proposeError, setProposeError] = useState<string | null>(null)
  const admin = Boolean(person?.is_admin)

  const load = useCallback(
    () =>
      orgvo
        .memories()
        .then((rows) => (setMemories(rows), setLoadError(null)))
        .catch(() => setLoadError("couldn't load memory. is the api running?")),
    [],
  )
  useEffect(() => {
    void load()
  }, [load])

  const decide: Decide = async (m, action) => {
    if (!person) return
    const moved: Memory = {
      ...m,
      status: NEXT[action],
      decided_by: person.id,
      decided_by_name: person.name,
      decided_at: new Date().toISOString(),
    }
    setErrors((es) => {
      const rest = { ...es }
      delete rest[m.id]
      return rest
    })
    setMemories((ms) => ms && ms.map((x) => (x.id === m.id ? moved : x)))
    try {
      const saved = await orgvo.decide(m.id, action, person.id)
      setMemories((ms) => ms && ms.map((x) => (x.id === m.id ? saved : x)))
      memoriesChanged()
    } catch (e) {
      setMemories((ms) => ms && ms.map((x) => (x.id === m.id ? m : x)))
      const msg = e instanceof OrgvoError && e.status === 403 ? "you need to be an admin for that" : "that didn't go through, try again"
      setErrors((es) => ({ ...es, [m.id]: msg }))
    }
  }

  const propose = async () => {
    if (!person || !draft.trim()) return
    setProposing(true)
    setProposeError(null)
    try {
      await orgvo.propose(draft, person.id)
      setDraft("")
      setTab("waiting")
      await load()
      memoriesChanged()
    } catch (e) {
      setProposeError(e instanceof Error ? e.message : "that didn't go through, try again")
    } finally {
      setProposing(false)
    }
  }

  const count = (id: TabId) => memories?.filter((m) => (TABS.find((t) => t.id === id)!.statuses as readonly string[]).includes(m.status)).length ?? 0
  const current = TABS.find((t) => t.id === tab)!
  const shown = memories?.filter((m) => (current.statuses as readonly string[]).includes(m.status)) ?? []

  return (
    <div className="orgvo-page">
      <PageHeading icon={NotebookPen} title="Memory" description="Review decisions and notes your team wants Orgvo to remember." />

      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.48fr)]">
        <section className="orgvo-surface min-w-0" aria-label="Memory review">
          <div role="tablist" aria-label="Memory" className="flex flex-wrap gap-1 border-b border-orgvo-line px-3 pt-2 sm:px-4">
            {TABS.map(({ id, label, icon: Icon }, index) => (
              <button
                key={id}
                id={`memory-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={tab === id}
                aria-controls="memory-panel"
                tabIndex={tab === id ? 0 : -1}
                onClick={() => setTab(id)}
                onKeyDown={(event) => {
                  const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
                  if (!direction) return
                  event.preventDefault()
                  const next = TABS[(index + direction + TABS.length) % TABS.length].id
                  setTab(next)
                  document.getElementById(`memory-tab-${next}`)?.focus()
                }}
                className={cn(
                  "flex items-center gap-1.5 border-b-2 px-2 py-2.5 text-sm font-medium sm:px-3",
                  tab === id
                    ? "border-orgvo-accent text-orgvo-accent"
                    : "border-transparent text-orgvo-muted hover:text-orgvo-ink",
                )}
              >
                <Icon className="size-3.5 max-[380px]:hidden" aria-hidden />
                {label}
                {memories ? (
                  <span className="rounded-md bg-orgvo-panel px-1.5 text-xs tabular-nums text-orgvo-muted" aria-hidden>{count(id)}</span>
                ) : null}
              </button>
            ))}
          </div>

          <div id="memory-panel" role="tabpanel" aria-labelledby={`memory-tab-${current.id}`} className="p-4 sm:p-5">
            {!admin && tab === "waiting" && count("waiting") ? <p className="mb-3 text-sm text-orgvo-muted">Only admins can approve notes.</p> : null}
            {loadError ? <p role="alert" className="text-sm text-orgvo-error-ink">{loadError}</p> : null}
            {!loadError && !memories ? <p role="status" className="px-2 py-6 text-sm text-orgvo-muted">Loading notes…</p> : null}
            {memories && !shown.length ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-orgvo-line bg-orgvo-canvas p-6 text-center sm:py-10">
                <span className="grid size-14 place-items-center rounded-2xl border border-orgvo-line bg-orgvo-bg">
                  <Brain size={36} eyes={tab === "history" ? "closed" : "open"} />
                </span>
                <p className="font-semibold">{tab === "waiting" ? "Nothing waiting for review" : tab === "remembered" ? "No approved notes yet" : "No decisions in history"}</p>
                <p className="max-w-75 text-sm text-orgvo-muted">{EMPTY[tab]}</p>
              </div>
            ) : null}
            {shown.length ? (
              <ul className="divide-y divide-orgvo-line">
                {shown.map((m) => (
                  <MemoryCard key={m.id} memory={m} admin={admin} error={errors[m.id]} onDecide={decide} />
                ))}
              </ul>
            ) : null}
          </div>
        </section>

        <form
          className="orgvo-surface p-4 sm:p-5"
          aria-label="Teach Orgvo"
          onSubmit={(event) => { event.preventDefault(); void propose() }}
        >
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-orgvo-accent-wash text-orgvo-accent"><NotebookPen className="size-4" aria-hidden /></span>
            <h2 className="text-base font-semibold">Teach Orgvo</h2>
          </div>
          <p id="memory-review-note" className="mt-3 text-sm leading-6 text-orgvo-muted">An admin reviews each proposal before it becomes searchable.</p>
          <label htmlFor="teach" className="sr-only">Note to remember</label>
          <textarea
            id="teach"
            aria-describedby="memory-review-note"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={4}
            disabled={!person || proposing}
            placeholder="A decision, convention, or renamed system…"
            className="mt-3 w-full resize-y rounded-lg border border-orgvo-line bg-orgvo-canvas px-3 py-2.5 text-sm placeholder:text-orgvo-muted"
          />
          {proposeError ? <p role="alert" className="mt-1 text-sm text-orgvo-error-ink">{proposeError}</p> : null}
          <button
            type="submit"
            disabled={!person || !draft.trim() || proposing}
            className="mt-2 h-9 w-full rounded-lg bg-orgvo-accent px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {proposing ? "Proposing…" : "Propose"}
          </button>
        </form>
      </div>
    </div>
  )
}
