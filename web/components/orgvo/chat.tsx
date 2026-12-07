"use client"

import { ArrowDownRight, ArrowUp, ArrowUpRight, BookOpen, CircleAlert, Network, Square, Users } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import type { OpenDoc } from "@/components/orgvo/answer"
import { DocViewer } from "@/components/orgvo/doc-viewer"
import { Brain, Critter, Scene } from "@/components/cast/cast"
import { Turn } from "@/components/orgvo/turn"
import { ChatContainerContent, ChatContainerRoot } from "@/components/ui/chat-container"
import { PromptInput, PromptInputTextarea } from "@/components/ui/prompt-input"
import { chatsChanged, useIdentity } from "@/lib/identity"
import { orgvo, OrgvoError, type Citation, type Conversation } from "@/lib/orgvo"
import { startTurn, turnReducer, type TurnAction, type TurnState } from "@/lib/turn"

const SUGGESTIONS = [
  { label: "Ownership", question: "who owns the billing service?", icon: Network },
  { label: "Decisions", question: "what did we decide about the canary rollout?", icon: BookOpen },
  { label: "Incidents", question: "summarize the last incident with the us-east pool", icon: CircleAlert },
  { label: "People", question: "who should i ask about hubspot data quality?", icon: Users },
]

const NEW_CHAT = "orgvo:new-chat"

const LINEUP = ["slack", "gmail", "linear", "fireflies", "google_drive", "hubspot", "github"]

/** The empty chat: the brain on a meadow with the sources it reads standing beside it. */
function Meadow() {
  return (
    <div className="relative min-h-33 w-full overflow-hidden md:min-h-52" aria-hidden>
      <Scene kind="meadow" width={720} height={180} cell={10} fade={false} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-0 bottom-7 flex items-end justify-center gap-2.5">
        {LINEUP.slice(0, 3).map((s) => (
          <Critter key={s} source={s} size={23} className="md:max-xl:hidden" />
        ))}
        <Brain size={58} className="mx-1" />
        {LINEUP.slice(3).map((s) => (
          <Critter key={s} source={s} size={23} className="max-[420px]:hidden md:max-xl:hidden" />
        ))}
      </div>
    </div>
  )
}

/** The shell's "new chat" button: resets the chat even when the URL was only replaced, not navigated. */
export function newChat() {
  window.dispatchEvent(new Event(NEW_CHAT))
}

function fromHistory(c: Conversation): TurnState[] {
  const out: TurnState[] = []
  for (let i = 0; i < c.messages.length; i++) {
    const m = c.messages[i]
    if (m.role !== "user") continue
    const a = c.messages[i + 1]?.role === "assistant" ? c.messages[i + 1] : null
    out.push({
      ...startTurn(m.text, 0),
      status: "done",
      answer: a ? { text: a.text, citations: a.citations, conversation_id: c.id } : null,
    })
  }
  return out
}

export function Chat({ conversationId, initialInput = "" }: { conversationId?: string; initialInput?: string }) {
  const { person, ready } = useIdentity()
  const [cid, setCid] = useState<string | null>(conversationId ?? null)
  const [turns, setTurns] = useState<TurnState[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [input, setInput] = useState(initialInput)
  const [viewing, setViewing] = useState<{ citation: Citation; trigger: HTMLElement | null } | null>(null)
  const abort = useRef<AbortController | null>(null)
  const cidRef = useRef(cid)
  const running = turns.some((t) => t.status === "running")

  useEffect(() => {
    if (!conversationId) return
    let live = true
    orgvo
      .conversation(conversationId)
      .then((c) => live && setTurns(fromHistory(c)))
      .catch((e) =>
        live && setLoadError(e instanceof OrgvoError && e.status === 404 ? "this chat doesn't exist" : "couldn't load this chat"),
      )
    return () => {
      live = false
    }
  }, [conversationId])

  useEffect(() => {
    if (conversationId) return
    const reset = () => {
      abort.current?.abort()
      cidRef.current = null
      setCid(null)
      setTurns([])
      setInput("")
    }
    window.addEventListener(NEW_CHAT, reset)
    return () => window.removeEventListener(NEW_CHAT, reset)
  }, [conversationId])

  const send = useCallback(
    async (message: string, opts: { rerun?: boolean; replace?: number } = {}) => {
      const text = message.trim()
      if (!text || !person) return
      abort.current?.abort()
      const controller = new AbortController()
      abort.current = controller
      let index = 0
      setTurns((ts) => {
        const next = ts.slice()
        if (opts.replace !== undefined) next.splice(opts.replace, 1)
        index = next.length
        return [...next, startTurn(text, Date.now())]
      })
      const update = (a: TurnAction) => setTurns((ts) => ts.map((t, i) => (i === index ? turnReducer(t, a) : t)))
      try {
        const outcome = await orgvo.ask(
          { message: text, conversation_id: cidRef.current, user_id: person.id, rerun: opts.rerun },
          (event) => {
            if (event.event === "answer" && cidRef.current !== event.data.conversation_id) {
              cidRef.current = event.data.conversation_id
              window.history.replaceState(null, "", `/c/${event.data.conversation_id}`)
              setCid(event.data.conversation_id)
              chatsChanged()
            }
            update({ type: "event", event })
          },
          controller.signal,
        )
        if (outcome === "aborted" || outcome === "dropped") update({ type: "fail", status: outcome })
        if (outcome === "done") chatsChanged()
      } catch (e) {
        if (e instanceof OrgvoError && e.status === 409) update({ type: "fail", status: "busy" })
        else update({ type: "fail", status: "error", error: e instanceof Error ? e.message : String(e) })
      }
    },
    [person],
  )

  const submit = () => {
    if (running || !input.trim()) return
    const text = input
    setInput("")
    void send(text)
  }

  const rerun = (i: number) => {
    // A cached answer only ever comes back on a conversation's first question, so the re-run starts a fresh one.
    cidRef.current = null
    setCid(null)
    setTurns([])
    void send(turns[i].question, { rerun: true })
  }

  const openDoc: OpenDoc = useCallback((citation, trigger) => setViewing({ citation, trigger }), [])
  const closeDoc = useCallback(() => setViewing(null), [])
  const empty = !turns.length && !conversationId

  return (
    <div className="flex h-[calc(100dvh-var(--orgvo-bar))] flex-col">
      <ChatContainerRoot className="min-h-0 flex-1">
        <ChatContainerContent className="mx-auto w-full max-w-[920px] px-4 pt-6 pb-6 sm:px-8 sm:pt-9">
          {empty ? (
            <div className="orgvo-lift flex flex-col gap-6 sm:gap-8">
              <section className="orgvo-surface grid overflow-hidden border-[#dce2fc] bg-linear-to-br from-white to-orgvo-accent-wash md:grid-cols-[1.2fr_1fr]">
                <div className="flex flex-col justify-center p-5 sm:p-8">
                  <h1 className="max-w-110">Ask anything about Redwood</h1>
                  <p className="mt-3 max-w-95 text-sm leading-6 text-orgvo-ink-2">
                    Search team conversations, tickets, and documents. Open citations to see the original source.
                  </p>
                </div>
                <Meadow />
              </section>
              <section aria-labelledby="suggested-questions">
                <h2 id="suggested-questions" className="mb-3 text-sm font-semibold">Suggested questions</h2>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {SUGGESTIONS.map(({ question, label, icon: Icon }) => (
                    <button
                      key={question}
                      type="button"
                      aria-label={question}
                      disabled={!person}
                      onClick={() => void send(question)}
                      className="orgvo-surface group flex items-center gap-3 px-3.5 py-3 text-left transition-colors hover:border-orgvo-accent/40 hover:bg-orgvo-accent-wash/55 disabled:opacity-50"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-orgvo-accent-wash text-orgvo-accent">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium text-orgvo-muted">{label}</span>
                        <span className="block text-sm font-semibold leading-5">{question.charAt(0).toUpperCase() + question.slice(1)}</span>
                      </span>
                      <ArrowUpRight className="size-3.5 shrink-0 text-orgvo-muted group-hover:text-orgvo-accent" aria-hidden />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          ) : (
            <div className="flex flex-col gap-10">
              {loadError ? <p className="text-orgvo-muted">{loadError}</p> : null}
              {turns.map((t, i) => (
                <Turn
                  key={`${i}-${t.startedAt}`}
                  turn={t}
                  onOpen={openDoc}
                  onRetry={() => void send(t.question, { replace: i })}
                  onRerun={t.fromCache && i === 0 && !running ? () => rerun(i) : undefined}
                />
              ))}
            </div>
          )}
        </ChatContainerContent>
      </ChatContainerRoot>
      <div className="mx-auto w-full max-w-[920px] px-4 pt-2 pb-4 sm:px-8 sm:pb-5">
        <PromptInput
          value={input}
          onValueChange={setInput}
          onSubmit={submit}
          isLoading={running}
          disabled={ready && !person}
          className="rounded-2xl border-orgvo-line bg-orgvo-bg p-2 pl-3 shadow-[var(--orgvo-shadow)] focus-within:border-orgvo-accent/60"
        >
          <div className="flex items-end gap-2">
            <PromptInputTextarea
              aria-label="ask Orgvo"
              placeholder={ready && !person ? "Choose a profile to start" : "Ask Orgvo or propose a memory…"}
              className="text-[15px] text-orgvo-ink placeholder:text-orgvo-muted"
            />
            {running ? (
              <button
                type="button"
                onClick={() => abort.current?.abort()}
                aria-label="stop"
                className="mb-1 flex size-9 shrink-0 items-center justify-center rounded-lg bg-orgvo-ink text-white"
              >
                <Square className="size-3.5 fill-current" aria-hidden />
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={!person || !input.trim()}
                aria-label="send"
                className="mb-1 flex size-9 shrink-0 items-center justify-center rounded-lg bg-orgvo-accent text-white hover:bg-blue-700 disabled:opacity-30"
              >
                <ArrowUp className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </PromptInput>
        <p className="mt-2 hidden items-center justify-end gap-1 text-xs text-orgvo-muted sm:flex">
          <ArrowDownRight className="size-3" aria-hidden /> Enter to send
        </p>
      </div>
      <DocViewer citation={viewing?.citation ?? null} trigger={viewing?.trigger ?? null} onClose={closeDoc} />
    </div>
  )
}
