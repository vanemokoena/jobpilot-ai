"use client";
import { useEffect, useMemo, useState } from "react";
import type { ApiResponse, Job, Row } from "@/lib/types";
import { profile } from "@/lib/profile";

type View = "dashboard" | "discover" | "recommended" | "applications" | "profile";
type Tracked = Record<string, { job: Job; status: string }>;
const NAV: { id: View; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "▦" }, { id: "discover", label: "Discover Jobs", icon: "◎" },
  { id: "recommended", label: "Recommended", icon: "★" }, { id: "applications", label: "My Applications", icon: "✓" },
  { id: "profile", label: "Career Profile", icon: "☺" },
];
const STATUSES = ["Saved", "Applied", "Interview", "Offer", "Rejected", "Withdrawn"];
const ago = (iso: string) => { const d = Math.floor((Date.now() - Date.parse(iso)) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };

function Bars({ rows }: { rows: Row[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (<ul className="bars">{rows.map((r) => (
    <li key={r.label}><span>{r.label}</span><div><i style={{ width: `${(r.value / max) * 100}%` }} /></div><b>{r.value}</b></li>))}</ul>);
}

function JobCard({ job, tracked, onTrack }: { job: Job; tracked: boolean; onTrack: () => void }) {
  const cls = job.match === "Not eligible" ? "bad" : job.score >= 65 ? "good" : job.score >= 50 ? "mid" : "low";
  return (
    <article className="job">
      <div className="job-h">
        <div><h3>{job.title}</h3><p className="muted">{job.company} · {job.location}{job.remote ? " (remote)" : ""}</p></div>
        <span className={`badge ${cls}`}>{job.match}: {job.score}</span>
      </div>
      <p className="meta">{job.source} · posted {ago(job.postedAt)}{job.salary ? ` · ${job.salary}` : ""}{job.type ? ` · ${job.type}` : ""}</p>
      <div className="chips" aria-label="Skills: filled are in your profile, outlined are gaps">
        {job.matched.map((s) => <span key={s} className="chip on">{s}</span>)}
        {job.missing.map((s) => <span key={s} className="chip">{s}</span>)}
      </div>
      <details>
        <summary>Why this score</summary>
        <ul>{job.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        {job.barriers.length > 0 && <ul className="warn">{job.barriers.map((b) => <li key={b}>{b}</li>)}</ul>}
      </details>
      <div className="actions">
        <a className="btn" href={job.url} target="_blank" rel="noopener noreferrer">View original vacancy</a>
        <button className="btn ghost" onClick={onTrack}>{tracked ? "Tracked" : "Track application"}</button>
      </div>
    </article>
  );
}

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [data, setData] = useState<ApiResponse | null>(null);
  const [error, setError] = useState("");
  const [tracked, setTracked] = useState<Tracked>({});
  const [q, setQ] = useState(""); const [source, setSource] = useState("all"); const [remote, setRemote] = useState(false);
  const [hide, setHide] = useState(true); const [min, setMin] = useState(0); const [limit, setLimit] = useState(30);

  useEffect(() => {
    fetch("/api/jobs").then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setData(j); }).catch((e) => setError(e.message || "Could not load jobs."));
    try { setTracked(JSON.parse(localStorage.getItem("jobpilot.tracked") ?? "{}")); } catch { /* ignore corrupt storage */ }
  }, []);
  const save = (t: Tracked) => { setTracked(t); try { localStorage.setItem("jobpilot.tracked", JSON.stringify(t)); } catch { /* storage unavailable */ } };
  const track = (job: Job) => { if (!tracked[job.id]) save({ ...tracked, [job.id]: { job, status: "Saved" } }); };

  const filtered = useMemo(() => (data?.jobs ?? []).filter((j) =>
    (!q || `${j.title} ${j.company} ${j.location}`.toLowerCase().includes(q.toLowerCase())) &&
    (source === "all" || j.source === source) && (!remote || j.remote) && (!hide || j.match !== "Not eligible") && j.score >= min), [data, q, source, remote, hide, min]);
  const recommended = useMemo(() => (data?.jobs ?? []).filter((j) => j.match !== "Not eligible" && j.score >= 50), [data]);

  const list = (jobs: Job[], n = jobs.length) => jobs.length === 0
    ? <div className="card empty">No vacancies match these filters. Widen the search or lower the minimum score.</div>
    : <div className="list">{jobs.slice(0, n).map((j) => <JobCard key={j.id} job={j} tracked={!!tracked[j.id]} onTrack={() => track(j)} />)}</div>;

  const s = data?.stats;
  return (
    <div className="shell">
      <nav className="side" aria-label="Main">
        <div className="brand">Job<span>Pilot</span> AI</div>
        {NAV.map((n) => (<button key={n.id} aria-current={view === n.id ? "page" : undefined} onClick={() => setView(n.id)}><span aria-hidden>{n.icon}</span>{n.label}</button>))}
        <small>Live data. Scores are explained, never hidden.</small>
      </nav>
      <main>
        {error && <div className="card" role="alert">{error}</div>}
        {!data && !error && <div className="card empty" role="status">Scanning job sources…</div>}
        {data && s && view === "dashboard" && (<>
          <section className="welcome">
            <h1>Welcome back. {s.highMatch} strong opportunities are waiting.</h1>
            <p>{s.total} live vacancies scanned from {data.sources.filter((x) => x.ok).length} sources and scored against your {profile.qualification}. {s.newToday} were posted in the last 24 hours.</p>
          </section>
          <section className="grid stats" aria-label="Key numbers">
            {[["Jobs discovered", s.total], ["Posted in 24h", s.newToday], ["High-match", s.highMatch], ["Remote roles", s.remote], ["Average score", s.avgScore], ["Tracked by you", Object.keys(tracked).length]].map(([l, v]) => (
              <div className="card stat" key={l as string}><b>{v}</b><span>{l}</span></div>))}
          </section>
          <section className="grid two">
            <div className="card"><h2>Vacancies posted, last 14 days</h2>
              <div className="tl">{s.timeline.map((r) => <div key={r.label} title={`${r.label}: ${r.value}`}>{r.value}<i style={{ height: `${(r.value / Math.max(1, ...s.timeline.map((t) => t.value))) * 100}px` }} /><span>{r.label.split(" ")[0]}</span></div>)}</div></div>
            <div className="card"><h2>Match categories</h2><Bars rows={s.byMatch} /></div>
            <div className="card"><h2>Score distribution</h2><Bars rows={s.buckets} /></div>
            <div className="card"><h2>Opportunities by industry</h2><Bars rows={s.byCategory} /></div>
          </section>
          <section className="grid two">
            <div className="card"><h2>Source health</h2>
              {data.sources.map((x) => (<div className="src" key={x.name}><span>{x.name}</span><span className={x.ok ? "" : "warn"}>{x.ok ? `${x.count} jobs` : x.error?.startsWith("Not configured") ? "Needs API key" : `Failed: ${x.error}`}</span></div>))}
              <p className="muted">Updated {new Date(data.fetchedAt).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg" })} (SAST)</p></div>
            <div className="card"><h2>Top matches right now</h2>
              {recommended.slice(0, 5).map((j) => <div className="src" key={j.id}><a href={j.url} target="_blank" rel="noopener noreferrer">{j.title}</a><b>{j.score}</b></div>)}
              {recommended.length === 0 && <p className="muted">No matches yet. Check source health.</p>}</div>
          </section>
        </>)}
        {data && view === "discover" && (<>
          <h1 style={{ marginBottom: 14 }}>Discover jobs</h1>
          <div className="filters">
            <input aria-label="Search" placeholder="Search title, company, place" value={q} onChange={(e) => setQ(e.target.value)} />
            <select aria-label="Source" value={source} onChange={(e) => setSource(e.target.value)}><option value="all">All sources</option>{data.sources.map((x) => <option key={x.name}>{x.name}</option>)}</select>
            <select aria-label="Minimum score" value={min} onChange={(e) => setMin(+e.target.value)}>{[0, 35, 50, 65, 80].map((n) => <option key={n} value={n}>Score {n}+</option>)}</select>
            <label><input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} /> Remote only</label>
            <label><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> Hide not eligible</label>
          </div>
          <p className="muted">{filtered.length} vacancies</p>
          {list(filtered, limit)}
          {filtered.length > limit && <p><button className="btn" onClick={() => setLimit(limit + 30)}>Show more</button></p>}
        </>)}
        {data && view === "recommended" && (<><h1 style={{ marginBottom: 14 }}>Recommended for you</h1>{list(recommended, 40)}</>)}
        {view === "applications" && (<>
          <h1 style={{ marginBottom: 14 }}>My applications</h1>
          {Object.keys(tracked).length === 0 ? <div className="card empty">Nothing tracked yet. Use “Track application” on any vacancy.</div> :
            <div className="list">{Object.values(tracked).map(({ job, status }) => (
              <div className="card" key={job.id}><div className="job-h"><div><h3>{job.title}</h3><p className="muted">{job.company} · {job.source}</p></div>
                <select aria-label={`Status for ${job.title}`} value={status} onChange={(e) => save({ ...tracked, [job.id]: { job, status: e.target.value } })}>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select></div>
                <p><a href={job.url} target="_blank" rel="noopener noreferrer">Original vacancy</a></p></div>))}</div>}
          <p className="muted">Stored in this browser only. Applications are never submitted for you.</p>
        </>)}
        {view === "profile" && (<>
          <h1 style={{ marginBottom: 14 }}>Career profile</h1>
          <div className="grid two">
            <div className="card"><h2>Education</h2><p>{profile.qualification}<br />{profile.institution}, {profile.year}</p><h2>Certification</h2><p>{profile.certifications.join(", ")}</p></div>
            <div className="card"><h2>Skills used for matching</h2><div className="chips">{profile.skills.map((k) => <span className="chip on" key={k}>{k}</span>)}</div></div>
            <div className="card"><h2>Looking for</h2><p>{profile.levels.join(", ")} (0–{profile.maxYears} years)</p><p>{profile.interests.join(", ")}</p></div>
            <div className="card"><h2>How scoring works</h2><p className="muted">Qualifications 25, skills 25, experience 20, role relevance 15, certifications 5, location 10. Mandatory limits such as seniority or work authorisation always override a high score.</p></div>
          </div>
        </>)}
      </main>
    </div>
  );
}
