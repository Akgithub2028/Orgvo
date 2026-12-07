"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { ChevronRight, ChevronsUpDown, Clock3, Menu, Plus, X } from "lucide-react"

import { newChat } from "@/components/orgvo/chat"
import { Brain } from "@/components/cast/cast"
import { Nav, workspaceSection } from "@/components/orgvo/nav"
import { AdminPill, PersonAvatar, PersonPicker } from "@/components/orgvo/person-picker"
import { onChatsChanged, useIdentity } from "@/lib/identity"
import { orgvo, type ConversationRow } from "@/lib/orgvo"
import { cn } from "@/lib/utils"

/** The benchmark's init script may have set dark mode; the app is light only in v1. */
export function LightOnly() {
  useEffect(() => {
    document.documentElement.classList.remove("dark")
  }, [])
  return null
}

function useChats(personId: string | undefined): ConversationRow[] {
  const [chats, setChats] = useState<{ for: string; rows: ConversationRow[] } | null>(null)
  const load = useCallback(() => {
    if (!personId) return
    orgvo
      .conversations(personId)
      .then((rows) => setChats({ for: personId, rows }))
      .catch(() => {})
  }, [personId])
  useEffect(() => {
    load()
    return onChatsChanged(load)
  }, [load])
  return chats && chats.for === personId ? chats.rows : []
}

function usePendingCount(enabled: boolean): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!enabled) return
    let live = true
    const load = () =>
      orgvo
        .memories("pending")
        .then((rows) => live && setCount(rows.length))
        .catch(() => {})
    load()
    const t = setInterval(load, 15000)
    window.addEventListener("orgvo:memories", load)
    return () => {
      live = false
      clearInterval(t)
      window.removeEventListener("orgvo:memories", load)
    }
  }, [enabled])
  return enabled ? count : 0
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [picking, setPicking] = useState(false)
  const { person, ready } = useIdentity()
  const chats = useChats(person?.id)
  const pending = usePendingCount(Boolean(person?.is_admin))
  const close = () => setOpen(false)
  const fresh = () => {
    close()
    newChat()
  }

  useEffect(() => {
    if (!open) return
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", escape)
    return () => window.removeEventListener("keydown", escape)
  }, [open])

  return (
    <>
      <aside
        id="workspace-navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex w-59 shrink-0 flex-col bg-[#151e35] p-3.5 text-white",
          "top-[var(--orgvo-bar)] transition-transform min-[900px]:visible min-[900px]:sticky min-[900px]:top-0 min-[900px]:h-dvh min-[900px]:translate-x-0",
          open ? "visible translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <Link href="/" onClick={fresh} className="flex h-11 items-center gap-2.5 rounded-lg px-2">
          <span className="grid size-8 place-items-center rounded-lg bg-white/8"><Brain size={23} /></span>
          <span className="text-xl font-semibold tracking-tight">Orgvo</span>
        </Link>
        <Link
          href="/"
          onClick={fresh}
          className="mt-5 mb-4 flex h-10 items-center gap-2 rounded-lg border border-[#6679ff] bg-[#4658ed] px-3 text-sm font-semibold text-white hover:bg-[#5668f7]"
        >
          <Plus className="size-4" aria-hidden />
          New chat
        </Link>
        <Nav onNavigate={close} badges={{ memory: pending }} />
        <div className="mt-6 min-h-0 flex-1 overflow-y-auto border-t border-white/10 pt-4">
          {person ? (
            <>
              <h2 className="flex items-center gap-2 px-3 pb-2 text-xs font-semibold text-[#b5c1db]">
                <Clock3 className="size-3.5" aria-hidden /> Recent chats
              </h2>
              {chats.length ? (
                <ul aria-label="chats" className="flex flex-col gap-0.5">
                  {chats.map((c) => {
                    const href = `/c/${c.id}`
                    return (
                      <li key={c.id}>
                        <Link
                          href={href}
                          onClick={close}
                          aria-current={pathname === href ? "page" : undefined}
                          className={cn(
                            "block truncate rounded-lg px-3 py-1.5 text-[13px]",
                            pathname === href ? "bg-[#263252] text-white" : "text-[#b5c1db] hover:bg-white/6 hover:text-white",
                          )}
                        >
                          {c.title || "Untitled"}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="px-3 text-xs text-[#b5c1db]">No chats yet</p>
              )}
            </>
          ) : null}
        </div>
        <div className="border-t border-white/10 pt-3">
          {person ? (
            <div className="flex items-center gap-2.5 px-1">
              <PersonAvatar person={person} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{person.name}</p>
                <p className="flex items-center gap-1.5 text-xs text-[#b5c1db]">
                  {person.is_admin ? <AdminPill className="shrink-0" /> : null}
                  <span className="truncate">{person.role || "Redwood"}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPicking(true)}
                aria-label="Switch profile"
                title="Switch profile"
                className="grid size-8 shrink-0 place-items-center rounded-md text-[#b5c1db] hover:bg-white/8 hover:text-white"
              >
                <ChevronsUpDown className="size-4" aria-hidden />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setPicking(true)} className="h-10 w-full rounded-lg bg-white/8 text-sm text-white hover:bg-white/15">
              Choose a profile
            </button>
          )}
        </div>
      </aside>
      {open ? <div className="fixed inset-0 z-20 bg-[#121a32]/40 min-[900px]:hidden" onClick={close} aria-hidden /> : null}
      <PersonPicker open={picking || (ready && person === null)} onOpenChange={setPicking} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-[var(--orgvo-bar)] items-center gap-3 border-b border-orgvo-line bg-orgvo-bg px-4 sm:px-7">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-controls="workspace-navigation"
            aria-expanded={open}
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-orgvo-line hover:bg-orgvo-panel min-[900px]:hidden"
          >
            {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
          </button>
          <span className="min-w-0 truncate text-sm text-orgvo-muted">Redwood Inference</span>
          <ChevronRight className="size-3.5 shrink-0 text-orgvo-muted" aria-hidden />
          <span className="text-sm font-semibold">{workspaceSection(pathname)}</span>
        </header>
        <main className="min-w-0">{children}</main>
      </div>
    </>
  )
}
