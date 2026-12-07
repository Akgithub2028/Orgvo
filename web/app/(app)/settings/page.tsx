"use client"

import { useCallback, useEffect, useState } from "react"

import { Activity, KeyRound, Settings2, Terminal } from "lucide-react"

import { PageHeading } from "@/components/orgvo/page-heading"
import { orgvo, type Health, type RuntimeConfig } from "@/lib/orgvo"
import { cn } from "@/lib/utils"

const EFFORTS = ["minimal", "low", "medium", "high"]
const MODELS = ["gpt-6-luna", "gpt-6.2-sol"]

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[14px] font-medium">
        {label}
      </label>
      {children}
    </div>
  )
}

const INPUT =
  "h-10 min-w-0 rounded-lg border border-orgvo-line bg-orgvo-canvas px-3 text-sm placeholder:text-orgvo-muted"

export default function SettingsPage() {
  const [cfg, setCfg] = useState<RuntimeConfig | null>(null)
  const [stored, setStored] = useState<RuntimeConfig | null>(null)
  const [envPresent, setEnvPresent] = useState<boolean | null>(null)
  const [health, setHealth] = useState<Health | null>(null)
  const [healthChecked, setHealthChecked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const refreshHealth = useCallback(
    () =>
      orgvo
        .health()
        .then(setHealth)
        .catch(() => setHealth(null)),
    [],
  )

  useEffect(() => {
    let live = true
    orgvo
      .settings()
      .then((s) => {
        if (!live) return
        setCfg(s.runtime)
        setStored(s.runtime)
        setEnvPresent(s.env_present)
      })
      .catch(() => live && setError("couldn't load settings. is the api running?"))
    orgvo
      .health()
      .then((h) => live && setHealth(h))
      .catch(() => {})
      .finally(() => live && setHealthChecked(true))
    return () => {
      live = false
    }
  }, [])

  const edit = (patch: Partial<RuntimeConfig>) => {
    setCfg((c) => c && { ...c, ...patch })
    setSaved(false)
  }

  const save = async () => {
    if (!cfg) return
    setSaving(true)
    setError(null)
    try {
      const next = await orgvo.saveSettings(cfg)
      setCfg(next)
      setStored(next)
      setSaved(true)
      await orgvo.settings().then((s) => setEnvPresent(s.env_present)).catch(() => setEnvPresent(null))
      await refreshHealth()
    } catch (e) {
      setError(e instanceof Error ? e.message : "couldn't save")
    } finally {
      setSaving(false)
    }
  }

  const dirty = cfg !== null && JSON.stringify(cfg) !== JSON.stringify(stored)
  const healthy = health?.status === "ok"

  return (
    <div className="orgvo-page">
      <PageHeading icon={Settings2} title="Settings" description="Choose the model that answers questions and check the API connection." />

      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(255px,0.5fr)]">
        {cfg ? (
          <form className="orgvo-surface min-w-0" aria-label="Model configuration" onSubmit={(event) => { event.preventDefault(); void save() }}>
            <div className="border-b border-orgvo-line px-5 py-4 sm:px-6">
              <h2 className="text-base font-semibold">Answer model</h2>
              <p className="mt-1 text-sm text-orgvo-muted">Saved changes apply to the next question.</p>
            </div>
            <div className="flex flex-col gap-5 p-5 sm:p-6">
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Provider</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    { value: "codex", label: "Codex CLI", desc: "Use a ChatGPT plan", icon: Terminal },
                    { value: "api", label: "API key", desc: "Use an OpenAI-compatible API", icon: KeyRound },
                  ].map(({ value, label, desc, icon: Icon }) => (
                    <label key={value} className="relative cursor-pointer">
                      <input
                        type="radio"
                        name="runtime"
                        value={value}
                        checked={cfg.runtime === value}
                        onChange={() => edit({ runtime: value as RuntimeConfig["runtime"] })}
                        className="peer sr-only"
                      />
                      <span className="flex h-full items-center gap-2.5 rounded-lg border border-orgvo-line px-3 py-3 peer-checked:border-orgvo-accent peer-checked:bg-orgvo-accent-wash peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-orgvo-accent">
                        <Icon className="size-4 shrink-0 text-orgvo-accent" aria-hidden />
                        <span>
                          <span className="block text-sm font-semibold">{label}</span>
                          <span className="block text-xs leading-5 text-orgvo-muted">{desc}</span>
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {cfg.runtime === "codex" ? (
                <p className="-mt-2 text-xs leading-5 text-orgvo-muted">Using a personal ChatGPT plan for a team bot is between you and OpenAI’s terms.</p>
              ) : null}

              {cfg.runtime === "api" ? (
                <Field label="Base URL" id="base-url">
                  <input
                    id="base-url"
                    className={INPUT}
                    value={cfg.base_url ?? ""}
                    placeholder="https://openrouter.ai/api/v1"
                    onChange={(event) => edit({ base_url: event.target.value })}
                  />
                </Field>
              ) : null}

              <Field label="Model" id="model">
                <input id="model" list="model-suggestions" className={INPUT} value={cfg.model} onChange={(event) => edit({ model: event.target.value })} />
                <datalist id="model-suggestions">{MODELS.map((model) => <option key={model} value={model} />)}</datalist>
              </Field>

              {cfg.runtime === "codex" ? (
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Reasoning effort</legend>
                  <div className="flex flex-wrap gap-1 rounded-lg bg-orgvo-panel p-1 sm:w-fit">
                    {EFFORTS.map((effort) => (
                      <label key={effort} className="cursor-pointer">
                        <input type="radio" name="effort" value={effort} checked={cfg.effort === effort} onChange={() => edit({ effort })} className="peer sr-only" />
                        <span className="block rounded-md px-3 py-1.5 text-sm text-orgvo-muted capitalize peer-checked:bg-orgvo-bg peer-checked:font-semibold peer-checked:text-orgvo-accent peer-focus-visible:outline-2 peer-focus-visible:outline-orgvo-accent">
                          {effort}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <Field label="API key environment variable" id="key-env">
                  <input id="key-env" className={cn(INPUT, "font-mono")} value={cfg.api_key_env} onChange={(event) => edit({ api_key_env: event.target.value })} />
                  <p className="text-xs leading-5 text-orgvo-muted">
                    Enter the variable name, such as OPENAI_API_KEY.
                    {!dirty && envPresent === false ? " The current variable is missing on the server." : null}
                  </p>
                </Field>
              )}
              {error ? <p className="text-sm text-orgvo-error-ink" role="alert">{error}</p> : null}
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-orgvo-line px-5 py-3 sm:px-6">
              <p className="text-sm text-orgvo-muted" role="status">{saving ? "Saving…" : dirty ? "Unsaved changes" : saved ? "Settings saved" : "Up to date"}</p>
              <button type="submit" disabled={saving || !dirty} className="h-9 rounded-lg bg-orgvo-accent px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-45">
                Save changes
              </button>
            </footer>
          </form>
        ) : (
          <p className="orgvo-surface p-5 text-sm text-orgvo-muted" role={error ? "alert" : "status"}>{error || "Loading settings…"}</p>
        )}

        <section className="orgvo-surface min-w-0 p-5" aria-label="Service health" data-role="health">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-orgvo-accent-wash text-orgvo-accent"><Activity className="size-4" aria-hidden /></span>
            <h2 className="flex-1 text-base font-semibold">Service health</h2>
            <span className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold",
              healthy ? "bg-[#e8f7ee] text-orgvo-ok-ink" : "bg-orgvo-panel text-orgvo-muted",
            )}>
              <span aria-hidden className={cn("size-1.5 rounded-full", healthy ? "bg-orgvo-ok" : "bg-orgvo-off")} />
              {healthy ? "Ready" : !healthChecked ? "Checking" : health ? health.status : "Unavailable"}
            </span>
          </div>
          {health ? (
            <>
              <p className="mt-4 text-xs text-orgvo-muted">Currently answering with {health.runtime === "codex" ? "Codex CLI" : health.runtime === "api" ? "an API key" : health.runtime}</p>
              <p className="mt-1 break-words font-mono text-sm">{health.model ?? health.runtime}</p>
            </>
          ) : <p className="mt-4 text-sm text-orgvo-muted">{healthChecked ? "Couldn’t reach the API." : "Checking the API connection…"}</p>}
        </section>
      </div>
    </div>
  )
}
