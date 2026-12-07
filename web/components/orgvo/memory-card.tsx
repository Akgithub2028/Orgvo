"use client"

import { Popover } from "@base-ui/react/popover"
import Link from "next/link"

import { Avatar } from "@/components/cast/cast"

import { isNew, relativeTime } from "@/lib/format"
import type { Memory } from "@/lib/orgvo"
import { cn } from "@/lib/utils"

export type Decide = (m: Memory, action: "approve" | "reject" | "forget") => void

/** The provenance line: who it came from, where, and who signed off. */
function Meta({ m }: { m: Memory }) {
  const when = (iso: string | null) => (iso ? ` ${relativeTime(iso)}` : "")
  const from = (
    <>
      from {m.proposed_by_name ?? "someone"}{" "}
      {m.conversation_id ? (
        <Link href={`/c/${m.conversation_id}`} className="underline underline-offset-2 hover:text-orgvo-ink">
          in a chat
        </Link>
      ) : (
        "on the memory page"
      )}
    </>
  )
  if (m.status === "pending") {
    return (
      <p className="orgvo-mono text-orgvo-muted">
        {from}
        {when(m.created_at)}, <span className="text-orgvo-pending-ink">waiting for an admin</span>
      </p>
    )
  }
  return (
    <p className="orgvo-mono text-orgvo-muted">
      {from}, {m.status} by {m.decided_by_name ?? "an admin"}
      {when(m.decided_at)}
    </p>
  )
}

function ForgetButton({ onForget }: { onForget: () => void }) {
  return (
    <Popover.Root>
      <Popover.Trigger className="orgvo-pill orgvo-mono bg-orgvo-panel px-3 leading-7 text-orgvo-ink-2 opacity-0 group-hover:opacity-100 hover:bg-orgvo-line focus-visible:opacity-100 data-[popup-open]:opacity-100">
        forget
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={6} className="z-50">
          <Popover.Popup className="orgvo w-[260px] rounded-[14px] bg-orgvo-bg p-4 shadow-[var(--orgvo-shadow)]">
            <Popover.Description className="text-[14px] leading-snug">
              forget this? i&apos;ll stop using it and drop it from the index.
            </Popover.Description>
            <div className="mt-3 flex justify-end gap-2">
              <Popover.Close className="orgvo-pill bg-orgvo-panel px-3 text-[13px] leading-7 hover:bg-orgvo-line">
                keep
              </Popover.Close>
              <Popover.Close
                onClick={onForget}
                className="orgvo-pill bg-orgvo-ink px-3 text-[13px] leading-7 font-medium text-white hover:bg-black/80"
              >
                forget
              </Popover.Close>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

export function MemoryCard({
  memory,
  admin,
  error,
  onDecide,
}: {
  memory: Memory
  admin: boolean
  error?: string
  onDecide: Decide
}) {
  const pending = memory.status === "pending"
  const gone = memory.status === "rejected" || memory.status === "forgotten"
  return (
    <li
      className="orgvo-lift group flex gap-3.5 border-t border-orgvo-line py-4 first:border-t-0"
      data-memory={memory.id}
      data-status={memory.status}
    >
      <Avatar
        id={pending ? "brain" : "memory"}
        status={pending ? "waiting" : undefined}
        eyes={gone ? "closed" : undefined}
        size={36}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className={cn("text-[16px] leading-snug font-medium", gone && "font-normal text-orgvo-muted")}>
          {memory.text}
          {isNew(memory.created_at) && !gone ? (
            <span className="orgvo-mono ml-2 inline-block rounded-[7px] bg-orgvo-new px-1.5 align-[2px] text-[11px] leading-[18px] font-normal text-orgvo-new-ink">
              new
            </span>
          ) : null}
        </p>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <Meta m={memory} />
          </div>
          {admin && memory.status === "approved" ? <ForgetButton onForget={() => onDecide(memory, "forget")} /> : null}
        </div>
        {admin && pending ? (
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => onDecide(memory, "approve")}
              className="orgvo-pill bg-orgvo-ink px-4 text-[13.5px] leading-8 font-medium text-white hover:bg-black/80"
            >
              approve
            </button>
            <button
              type="button"
              onClick={() => onDecide(memory, "reject")}
              className="orgvo-pill bg-orgvo-panel px-4 text-[13.5px] leading-8 hover:bg-orgvo-line"
            >
              reject
            </button>
          </div>
        ) : null}
        {error ? <p className="text-[13px] text-orgvo-error-ink">{error}</p> : null}
      </div>
    </li>
  )
}
