import type { LucideIcon } from "lucide-react"

export function PageHeading({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-orgvo-accent-wash text-orgvo-accent">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h1>{title}</h1>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-orgvo-muted">{description}</p>
        </div>
      </div>
      {action}
    </header>
  )
}
