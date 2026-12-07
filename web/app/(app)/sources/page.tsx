"use client"

import { useCallback, useEffect, useState } from "react"
import { Database, FileStack, Folder, Layers3, ListChecks, Upload } from "lucide-react"

import { PageHeading } from "@/components/orgvo/page-heading"
import { ConnectorRow, SourceCard } from "@/components/orgvo/source-card"
import { UploadDrop } from "@/components/orgvo/upload-drop"
import { orgvo, type SourcesOverview } from "@/lib/orgvo"

const NUMBER = new Intl.NumberFormat("en-US")

export default function SourcesPage() {
  const [overview, setOverview] = useState<SourcesOverview | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const o = await orgvo.sources()
      setOverview(o)
      setError(null)
      return o
    } catch {
      setError("couldn't load sources. is the api running?")
      return null
    }
  }, [])

  useEffect(() => {
    let live = true
    orgvo
      .sources()
      .then((o) => live && setOverview(o))
      .catch(() => live && setError("couldn't load sources. is the api running?"))
    return () => {
      live = false
    }
  }, [])

  const waitIndexed = useCallback(async () => {
    for (let i = 0; i < 90; i++) {
      await new Promise((r) => setTimeout(r, 2000))
      const o = await load()
      const up = o?.connectors.find((c) => c.id === "uploads")
      if (o && o.pending === 0 && up && up.indexed === up.files) return true
    }
    return false
  }, [load])

  const corpus = Object.entries(overview?.corpus ?? {}).sort((a, b) => b[1] - a[1])

  const total = corpus.reduce((sum, [, count]) => sum + count, 0)
  const metrics = [
    { label: "Indexed documents", value: overview ? NUMBER.format(total) : "—", icon: FileStack },
    { label: "Source types", value: overview ? NUMBER.format(corpus.length) : "—", icon: Layers3 },
    { label: "Waiting to index", value: overview ? NUMBER.format(overview.pending) : "—", icon: ListChecks },
  ]

  return (
    <div className="orgvo-page">
      <PageHeading
        icon={Database}
        title="Sources"
        description="See what Orgvo can search, manage connected folders, or add files."
        action={
          <a href="#upload" className="inline-flex h-10 items-center gap-2 rounded-lg bg-orgvo-accent px-4 text-sm font-semibold text-white hover:bg-blue-700">
            <Upload className="size-4" aria-hidden /> Upload files
          </a>
        }
      />

      <dl className="orgvo-surface mt-7 grid grid-cols-1 divide-y divide-orgvo-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div key={label} className="relative px-4 py-3.5 pl-16 sm:max-xl:pl-4">
            <dt className="text-xs font-medium text-orgvo-muted">
              <span className="absolute top-1/2 left-4 grid size-9 -translate-y-1/2 place-items-center rounded-lg bg-orgvo-accent-wash text-orgvo-accent sm:max-xl:static sm:max-xl:mb-2 sm:max-xl:translate-y-0">
                <Icon className="size-4" aria-hidden />
              </span>
              {label}
            </dt>
            <dd className="text-xl leading-tight font-semibold tracking-tight tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {error ? <p className="mt-4 text-sm text-orgvo-error-ink" role="alert">{error}</p> : null}

      <section className="mt-7" aria-labelledby="record">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="record" className="text-base font-semibold">Indexed sources</h2>
          {overview ? (
            <p className="flex items-center gap-1.5 rounded-md border border-orgvo-line bg-orgvo-bg px-2 py-0.5 text-xs text-orgvo-ink-2" role="status">
              <span aria-hidden className={`size-1.5 rounded-full ${overview.pending ? "bg-orgvo-pending" : "bg-orgvo-ok"}`} />
              {overview.pending ? "Indexing queued files" : "All caught up"}
            </p>
          ) : null}
        </div>
        {corpus.length ? (
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Sources in the index">
            {corpus.map(([source, count]) => (
              <SourceCard key={source} source={source} count={count} total={total} />
            ))}
          </ul>
        ) : (
          <p className="orgvo-surface px-4 py-5 text-sm text-orgvo-muted" role="status">
            {overview ? "No indexed documents yet." : error ? "Source counts are unavailable." : "Loading indexed sources…"}
          </p>
        )}
      </section>

      <div className="mt-7 grid items-start gap-4 lg:grid-cols-2">
        <section className="orgvo-surface p-4 sm:p-5" aria-labelledby="folders">
          <h2 id="folders" className="flex items-center gap-2 text-base font-semibold">
            <Folder className="size-4 text-orgvo-accent" aria-hidden /> Connected folders
          </h2>
          {overview?.connectors.length ? (
            <ul className="mt-2">
              {overview.connectors.map((c) => <ConnectorRow key={c.id} connector={c} onSynced={() => void load()} />)}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-orgvo-muted">{overview ? "No folders connected yet." : "Folder status will appear when the sources load."}</p>
          )}
        </section>

        <section id="upload" className="orgvo-surface scroll-mt-20 p-4 sm:p-5" aria-labelledby="upload-heading">
          <h2 id="upload-heading" className="mb-3 flex items-center gap-2 text-base font-semibold">
            <Upload className="size-4 text-orgvo-accent" aria-hidden /> Upload files
          </h2>
          <UploadDrop onUploaded={() => void load()} waitIndexed={waitIndexed} />
        </section>
      </div>
    </div>
  )
}
