"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Database, MessageCircle, Notebook, SlidersHorizontal, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Chat", icon: MessageCircle },
  { href: "/memory", label: "Memory", icon: Notebook },
  { href: "/sources", label: "Sources", icon: Database },
  { href: "/settings", label: "Settings", icon: SlidersHorizontal },
]

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" || pathname.startsWith("/c/") : pathname.startsWith(href)
}

export function workspaceSection(pathname: string): string {
  return ITEMS.find(({ href }) => isActive(pathname, href))?.label ?? "Workspace"
}

export function Nav({ badges = {}, onNavigate }: { badges?: Record<string, number>; onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href)
        const badge = badges[label.toLowerCase()]
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors",
              active ? "bg-[#263252] font-semibold text-white" : "text-[#b5c1db] hover:bg-white/6 hover:text-white",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="flex-1">{label}</span>
            {badge ? (
              <span className="rounded-md bg-[#40334a] px-1.5 text-xs font-semibold text-[#ffd39a]" aria-label={`${badge} waiting`}>
                {badge}
              </span>
            ) : null}
          </Link>
        )
      })}
    </nav>
  )
}
