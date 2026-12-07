import type { NextConfig } from "next"

const ORGVO_API_URL = process.env.ORGVO_API_URL ?? "http://127.0.0.1:8000"

const nextConfig: NextConfig = {
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  devIndicators: false,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${ORGVO_API_URL}/api/:path*` }]
  },
}

export default nextConfig
