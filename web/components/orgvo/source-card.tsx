"use client"

import { useState } from "react"

import { Avatar, Critter, critterFor } from "@/components/cast/cast"
import { relativeTime } from "@/lib/format"
import { orgvo, type SourcesOverview, type SyncReport } from "@/lib/orgvo"
import { SOURCE_HELP, sourceName } from "@/lib/sources"

const NUMBER = new Intl.NumberFormat("en-US")

export function SourceCard({ source, count, total }: { source: string; count: number; total?: number }) {
  const who = critterFor(source)
  return (
    <li className="orgvo-surface flex min-w-0 flex-col gap-1 p-4" data-source={source}>
      <div className="flex items-center gap-2.5">
        <span className="inline-grid size-9 place-items-center rounded-[28%]" style={{ backgroundColor: who.wash }}>
          <Critter source={source} size={22} />
        </span>
        <p className="text-sm font-semibold capitalize text-orgvo-ink">
          {sourceName(source)}
        </p>
      </div>
      <p className="mt-2 text-[26px] leading-tight font-semibold tracking-tight tabular-nums">{NUMBER.format(count)}</p>
      <p className="flex-1 text-xs leading-5 text-orgvo-muted">{SOURCE_HELP[source] ?? "documents"}</p>
      {total ? (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-orgvo-panel" aria-hidden>
          <div className="h-full rounded-full" style={{ width: `${(count / total) * 100}%`, backgroundColor: who.ink }} />
        </div>
      ) : null}
    </li>
  )
}

type Connector = SourcesOverview["connectors"][number]

export function ConnectorRow({ connector, onSynced }: { connector: Connector; onSynced: () => void }) {
  const [report, setReport] = useState<SyncReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const sync = async () => {
    setBusy(true)
    setError(null)
    try {
      setReport(await orgvo.sync(connector.id))
      setTimeout(() => setReport(null), 4000)
      onSynced()
    } catch (e) {
      setError(e instanceof Error ? e.message : "sync failed")
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-orgvo-line py-3.5 first:border-t-0" data-connector={connector.id}>
      <Avatar
        source={connector.kind}
        status={busy ? "live" : connector.indexed < connector.files ? "waiting" : "idle"}
        size={36}
      />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{connector.id === "uploads" ? "uploads" : connector.id}</p>
        {connector.path ? <p className="orgvo-mono truncate text-orgvo-muted">{connector.path}</p> : <p className="orgvo-mono text-orgvo-muted">{connector.kind}</p>}
      </div>
      <p className="orgvo-mono text-orgvo-muted">
        {connector.last_synced_at ? `last synced ${relativeTime(connector.last_synced_at)}` : "never synced"}
      </p>
      <p className="orgvo-mono text-orgvo-muted tabular-nums">
        {connector.indexed} of {connector.files} indexed
      </p>
      {connector.kind === "folder" ? (
        <div className="flex w-[150px] justify-end">
          {report ? (
            <span className="orgvo-mono text-orgvo-muted tabular-nums" role="status">
              +{report.added} updated {report.updated} removed {report.deleted}
            </span>
          ) : (
            <button
              type="button"
              onClick={sync}
              disabled={busy}
              className="orgvo-pill bg-orgvo-panel px-4 text-[13.5px] leading-8 hover:bg-orgvo-line disabled:opacity-50"
            >
              {busy ? "syncing" : "sync now"}
            </button>
          )}
        </div>
      ) : null}
      {error ? <p className="w-full text-[13px] text-orgvo-error-ink">{error}</p> : null}
    </li>
  )
}
