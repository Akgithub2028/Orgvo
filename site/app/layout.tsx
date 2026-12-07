import type { Metadata } from "next"
import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"

import { TooltipProvider } from "@web/components/ui/tooltip"
import { generalSans, pixelify } from "@web/lib/fonts"
import "./globals.css"

export const metadata: Metadata = {
  title: "Orgvo: your company's brain, open source",
  description:
    "Orgvo reads your team's chat, email, tickets and docs, answers with sources, and remembers what the team approves. it runs on your machine.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} ${generalSans.variable} ${pixelify.variable} antialiased`}>
      <body className="orgvo min-h-dvh">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  )
}
