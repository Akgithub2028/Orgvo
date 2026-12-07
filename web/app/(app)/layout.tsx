import type { Metadata } from "next"

import { LightOnly, Shell } from "@/components/orgvo/shell"
import "./orgvo.css"

export const metadata: Metadata = {
  title: "Orgvo",
  description: "your company's brain, cited",
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="orgvo orgvo-workspace flex min-h-dvh">
      <LightOnly />
      <Shell>{children}</Shell>
    </div>
  )
}
