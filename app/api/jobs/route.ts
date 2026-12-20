import { NextRequest, NextResponse } from "next/server";
import { collectJobs } from "@/lib/sources";
import { assess } from "@/lib/match";
import { computeStats } from "@/lib/analytics";
import type { ApiResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Best-effort per-instance rate limit (30 req/min/IP). Swap for Upstash/Redis in multi-region production.
const hits = new Map<string, { n: number; t: number }>();
function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > 60_000) { hits.set(ip, { n: 1, t: now }); return false; }
  return ++h.n > 30;
}

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429, headers: { "Retry-After": "60" } });
  try {
    const { jobs: raw, sources } = await collectJobs();
    const jobs = raw.map(assess).sort((a, b) => b.score - a.score || Date.parse(b.postedAt) - Date.parse(a.postedAt)).slice(0, 400);
    const body: ApiResponse = { jobs, stats: computeStats(jobs), sources, fetchedAt: new Date().toISOString() };
    return NextResponse.json(body, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
  } catch {
    return NextResponse.json({ error: "Could not collect jobs right now." }, { status: 502 });
  }
}
