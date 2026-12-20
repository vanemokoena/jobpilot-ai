import type { RawJob, SourceStatus } from "./types";

const strip = (h = "") => h.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#?\w+;/g, " ").replace(/\s+/g, " ").trim();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** GET JSON with timeout, exponential backoff and Next's data cache. Errors never include the URL (it may hold a key). */
async function getJson(url: string, revalidate = 3600, tries = 3): Promise<any> {
  let last = "failed";
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(8000), headers: { Accept: "application/json", "User-Agent": "JobPilotAI/0.1 (portfolio project)" } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) { last = e instanceof Error ? e.message : "failed"; await sleep(400 * 2 ** i); }
  }
  throw new Error(last);
}

async function adzuna(): Promise<RawJob[]> {
  const id = process.env.ADZUNA_APP_ID, key = process.env.ADZUNA_APP_KEY;
  if (!id || !key) throw new Error("Not configured: add ADZUNA_APP_ID and ADZUNA_APP_KEY");
  const queries = ["graduate developer", "junior software developer", "IT internship", "data analyst graduate", "IT support trainee"];
  const pages = await Promise.all(queries.map((q) =>
    getJson(`https://api.adzuna.com/v1/api/jobs/za/search/1?app_id=${id}&app_key=${key}&results_per_page=40&max_days_old=30&sort_by=date&what=${encodeURIComponent(q)}&content-type=application/json`, 3600)));
  return pages.flatMap((p) => (p.results ?? []).map((j: any): RawJob => ({
    id: `adzuna-${j.id}`, source: "Adzuna ZA", title: strip(j.title), company: j.company?.display_name ?? "Unknown employer",
    location: j.location?.display_name ?? "South Africa", remote: /\bremote\b/i.test(j.title ?? ""), url: j.redirect_url,
    postedAt: new Date(j.created).toISOString(), type: j.contract_time?.replace("_", " "), category: j.category?.label,
    salary: j.salary_min && j.salary_max ? `R${Math.round(j.salary_min).toLocaleString("en-ZA")} – R${Math.round(j.salary_max).toLocaleString("en-ZA")}` : undefined,
    description: strip(j.description).slice(0, 4000),
  })));
}

async function remotive(): Promise<RawJob[]> {
  const d = await getJson("https://remotive.com/api/remote-jobs?category=software-dev&limit=100", 21600); // API asks for few calls/day
  return (d.jobs ?? []).map((j: any): RawJob => ({
    id: `remotive-${j.id}`, source: "Remotive", title: strip(j.title), company: j.company_name, location: j.candidate_required_location || "Remote",
    remote: true, url: j.url, postedAt: new Date(j.publication_date).toISOString(), type: j.job_type?.replace("_", " "),
    salary: j.salary || undefined, category: "Software Development", description: strip(j.description).slice(0, 4000),
  }));
}

async function arbeitnow(): Promise<RawJob[]> {
  const d = await getJson("https://www.arbeitnow.com/api/job-board-api", 3600);
  return (d.data ?? []).filter((j: any) => j.remote).map((j: any): RawJob => ({
    id: `arbeitnow-${j.slug}`, source: "Arbeitnow", title: strip(j.title), company: j.company_name, location: j.location || "Remote",
    remote: true, url: j.url, postedAt: new Date(j.created_at * 1000).toISOString(), type: j.job_types?.[0],
    category: j.tags?.[0] ?? "General", description: strip(j.description).slice(0, 4000),
  }));
}

const connectors = [{ name: "Adzuna ZA", run: adzuna }, { name: "Remotive", run: remotive }, { name: "Arbeitnow", run: arbeitnow }];

/** Each source is isolated: one failing never stops the others. */
export async function collectJobs() {
  const results = await Promise.allSettled(connectors.map((c) => c.run()));
  const sources: SourceStatus[] = [];
  const all: RawJob[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") { all.push(...r.value); sources.push({ name: connectors[i].name, ok: true, count: r.value.length }); }
    else sources.push({ name: connectors[i].name, ok: false, count: 0, error: r.reason instanceof Error ? r.reason.message : "failed" });
  });
  const seen = new Set<string>();
  const jobs = all.filter((j) => {
    if (!j.title || !/^https?:\/\//.test(j.url ?? "") || isNaN(Date.parse(j.postedAt))) return false;
    const k = `${j.title}|${j.company}`.toLowerCase().replace(/[^a-z0-9|]/g, "");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return { jobs, sources };
}
