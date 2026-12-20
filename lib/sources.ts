import type { RawJob, SourceStatus } from "./types";

const strip = (h = "") => h.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#?\w+;/g, " ").replace(/\s+/g, " ").trim();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** GET JSON with timeout, exponential backoff and Next's data cache. Errors never include the URL or headers (they may hold a key). */
async function getJson(url: string, revalidate = 3600, tries = 3, extraHeaders: Record<string, string> = {}): Promise<any> {
  let last = "failed";
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(8000), headers: { Accept: "application/json", "User-Agent": "JobPilotAI/0.1 (portfolio project)", ...extraHeaders } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) { last = e instanceof Error ? e.message : "failed"; await sleep(400 * 2 ** i); }
  }
  throw new Error(last);
}

/** Read the first present field, so both snake_case and camelCase responses work. */
const pick = (o: any, ...keys: string[]) => { for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null && o?.[k] !== "") return o[k]; return undefined; };
const iso = (v: any) => { const d = new Date(v ?? Date.now()); return (isNaN(d.getTime()) ? new Date() : d).toISOString(); };

/** My own JobPilot Intake API: confirmed (active) vacancies, read with a read-only key. */
async function intake(): Promise<RawJob[]> {
  const base = process.env.INTAKE_API_URL?.replace(/\/$/, ""), key = process.env.INTAKE_API_KEY;
  if (!base || !key) throw new Error("Not configured: add INTAKE_API_URL and INTAKE_API_KEY");
  const auth = { Authorization: `Bearer ${key}` };
  const rows: any[] = [];
  let cursor = "";
  for (let page = 0; page < 5; page++) {
    const d = await getJson(`${base}/api/v1/vacancies?status=active&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, 900, 3, auth);
    rows.push(...(d.data ?? []));
    cursor = d.next_cursor ?? d.nextCursor ?? "";
    if (!cursor) break;
  }
  return rows.map((j: any): RawJob => {
    const id = String(j.id);
    const link = pick(j, "original_url", "originalUrl", "canonical_url", "canonicalUrl");
    const remote = pick(j, "remote");
    return {
      id: `intake-${id}`, source: "JobPilot Intake", title: strip(pick(j, "title") ?? ""),
      company: pick(j, "employer", "company") ?? "Unknown employer", location: pick(j, "location") ?? "South Africa",
      remote: remote === "yes" || remote === true,
      url: /^https?:\/\//.test(link ?? "") ? link : `${base}/vacancies/${id}`, // no link saved: fall back to the public page
      postedAt: iso(pick(j, "published_date", "publishedDate", "created_at", "createdAt")),
      type: pick(j, "employment_type", "employmentType"), category: "Added by me",
      salary: pick(j, "salary_text", "salaryText"),
      description: strip(pick(j, "description_text", "descriptionText", "description") ?? "").slice(0, 4000),
    };
  });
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

// Intake first, so my own vacancies win when the same job appears in more than one source.
const connectors = [{ name: "JobPilot Intake", run: intake }, { name: "Remotive", run: remotive }, { name: "Arbeitnow", run: arbeitnow }];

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
