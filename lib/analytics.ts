import type { Job, Row, Stats } from "./types";

function tally(jobs: Job[], f: (j: Job) => string, top = 6): Row[] {
  const m = new Map<string, number>();
  jobs.forEach((j) => { const k = f(j) || "Other"; m.set(k, (m.get(k) ?? 0) + 1); });
  return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, top);
}

export function computeStats(jobs: Job[]): Stats {
  const now = Date.now();
  const days = Array.from({ length: 14 }, (_, i) => new Date(now - (13 - i) * 864e5));
  const timeline = days.map((d) => ({
    label: d.toLocaleDateString("en-ZA", { day: "numeric", month: "short" }),
    value: jobs.filter((j) => j.postedAt.slice(0, 10) === d.toISOString().slice(0, 10)).length,
  }));
  const eligible = jobs.filter((j) => j.match !== "Not eligible");
  const order = ["Excellent match", "Strong match", "Potential match", "Stretch opportunity", "Not eligible"];
  const bucket = (lo: number, hi: number) => jobs.filter((j) => j.score >= lo && j.score <= hi).length;
  return {
    total: jobs.length,
    newToday: jobs.filter((j) => now - Date.parse(j.postedAt) < 864e5).length,
    highMatch: eligible.filter((j) => j.score >= 65).length,
    remote: jobs.filter((j) => j.remote).length,
    eligible: eligible.length,
    avgScore: jobs.length ? Math.round(jobs.reduce((s, j) => s + j.score, 0) / jobs.length) : 0,
    timeline,
    byMatch: order.map((label) => ({ label, value: jobs.filter((j) => j.match === label).length })),
    byCategory: tally(jobs, (j) => j.category ?? ""),
    bySource: tally(jobs, (j) => j.source),
    buckets: [{ label: "0–39", value: bucket(0, 39) }, { label: "40–59", value: bucket(40, 59) }, { label: "60–79", value: bucket(60, 79) }, { label: "80–100", value: bucket(80, 100) }],
  };
}
