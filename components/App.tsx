"use client";
import { useEffect, useMemo, useState } from "react";
import type { ApiResponse, Job, Row } from "@/lib/types";
import { profile } from "@/lib/profile";
import { Icon } from "./Icon";
import { ApplicationsView, AuthChip, ProfileView, useMe } from "./Panels";

type View = "dashboard" | "discover" | "recommended" | "applications" | "profile";
const NAV: { id: View; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "home" }, { id: "discover", label: "Discover Jobs", icon: "search" },
  { id: "recommended", label: "Recommended", icon: "star" }, { id: "applications", label: "My Applications", icon: "file" },
  { id: "profile", label: "Career Profile", icon: "user" },
];
const ago = (iso: string) => { const d = Math.floor((Date.now() - Date.parse(iso)) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };

function Bars({ rows }: { rows: Row[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (<ul className="bars">{rows.map((r) => (
    <li key={r.label}><span>{r.label}</span><div><i style={{ width: `${(r.value / max) * 100}%` }} /></div><b>{r.value}</b></li>))}</ul>);
}

function JobCard({ job, busy, onGenerate }: { job: Job; busy: boolean; onGenerate: () => void }) {
  const cls = job.match === "Not eligible" ? "bad" : job.score >= 65 ? "good" : job.score >= 50 ? "mid" : "low";
  return (
    <article className="job">
      <div className="job-h">
        <div className="jt"><span className="av" aria-hidden>{job.company.slice(0, 1).toUpperCase()}</span><div><h3>{job.title}</h3><p className="muted"><Icon n="pin" size={13} /> {job.company} · {job.location}{job.remote ? " (remote)" : ""}</p></div></div>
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
        <a className="btn" href={job.url} target="_blank" rel="noopener noreferrer"><Icon n="external" size={15} /> View original vacancy</a>
        <button className="btn ghost" disabled={busy} onClick={onGenerate}><Icon n="sparkles" size={15} /> {busy ? "Generating…" : "Generate resume & cover letter"}</button>
      </div>
    </article>
  );
}

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [data, setData] = useState<ApiResponse | null>(null);
  const [error, setError] = useState("");
  const me = useMe();
  const [busy, setBusy] = useState(""); const [notice, setNotice] = useState("");
  const [q, setQ] = useState(""); const [source, setSource] = useState("all"); const [remote, setRemote] = useState(false);
  const [hide, setHide] = useState(true); const [min, setMin] = useState(0); const [limit, setLimit] = useState(30);

  useEffect(() => {
    fetch("/api/jobs").then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setData(j); }).catch((e) => setError(e.message || "Could not load jobs."));
  }, []);
  const generate = async (job: Job) => {
    setBusy(job.id); setNotice("");
    try {
      const r = await fetch("/api/applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId: job.id, title: job.title, company: job.company, url: job.url, source: job.source, score: job.score, description: job.description }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) setNotice("Sign in to generate documents.");
      else if (!r.ok) setNotice(j.error || "Could not generate documents.");
      else setView("applications");
    } catch { setNotice("Network error. Try again."); } finally { setBusy(""); }
  };

  const filtered = useMemo(() => (data?.jobs ?? []).filter((j) =>
    (!q || `${j.title} ${j.company} ${j.location}`.toLowerCase().includes(q.toLowerCase())) &&
    (source === "all" || j.source === source) && (!remote || j.remote) && (!hide || j.match !== "Not eligible") && j.score >= min), [data, q, source, remote, hide, min]);
  const recommended = useMemo(() => (data?.jobs ?? []).filter((j) => j.match !== "Not eligible" && j.score >= 50), [data]);

  const list = (jobs: Job[], n = jobs.length) => jobs.length === 0
    ? <div className="card empty">No vacancies match these filters. Widen the search or lower the minimum score.</div>
    : <div className="list">{jobs.slice(0, n).map((j) => <JobCard key={j.id} job={j} busy={busy === j.id} onGenerate={() => generate(j)} />)}</div>;

  const s = data?.stats;
  return (
    <div className="shell">
      <nav className="side" aria-label="Main">
        <div className="brand">Job<span>Pilot</span> AI</div>
        {NAV.map((n) => (<button key={n.id} aria-current={view === n.id ? "page" : undefined} onClick={() => setView(n.id)}><Icon n={n.icon} />{n.label}</button>))}
        <AuthChip me={me} /><small style={{ marginTop: 0 }}>Live data. Scores are explained, never hidden.</small>
      </nav>
      <main>
        {error && <div className="card" role="alert">{error}</div>}
        {notice && <div className="card" role="status">{notice} {!me && <a href="/auth/sign-in">Sign in</a>}</div>}
        {!data && !error && <div className="card empty" role="status">Scanning job sources…</div>}
        {data && s && view === "dashboard" && (<>
          <section className="welcome"><span className="wf w1"><Icon n="sparkles" size={30} /></span><span className="wf w2"><Icon n="briefcase" size={30} /></span>
            <h1>Welcome back{me?.name ? `, ${me.name.split(" ")[0]}` : ""}. {s.highMatch} strong opportunities are waiting.</h1>
            <p>{s.total} live vacancies scanned from {data.sources.filter((x) => x.ok).length} sources and scored against your {profile.qualification}. {s.newToday} were posted in the last 24 hours.</p>
          </section>
          <section className="grid stats" aria-label="Key numbers">
            {[["Jobs discovered", s.total, "briefcase"], ["Posted in 24h", s.newToday, "clock"], ["High-match", s.highMatch, "star"], ["Remote roles", s.remote, "globe"], ["Average score", s.avgScore, "chart"]].map(([l, v, ic]) => (
              <div className="card stat" key={l as string}><span className="ico"><Icon n={ic as string} size={20} /></span><b>{v}</b><span>{l}</span></div>))}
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
          <div className="card more">
            <b>More programmes elsewhere</b>
            <p className="muted">These open Graduates24 in a new tab. Found a good one? Add its link to your Intake API.</p>
            <div className="actions">{[["Internships", "internshipprogrammes"], ["Graduate programmes", "graduate_programmes"], ["Learnerships", "learnerships"]].map(([l, p]) => (
              <a key={p} className="btn ghost" href={`https://www.graduates24.com/${p}`} target="_blank" rel="noopener noreferrer"><Icon n="external" size={14} /> {l}</a>))}</div>
          </div>
          <p className="muted">{filtered.length} vacancies</p>
          {list(filtered, limit)}
          {filtered.length > limit && <p><button className="btn" onClick={() => setLimit(limit + 30)}>Show more</button></p>}
        </>)}
        {data && view === "recommended" && (<><h1 style={{ marginBottom: 14 }}>Recommended for you</h1>{list(recommended, 40)}</>)}
        {view === "applications" && <ApplicationsView me={me} />}
        {view === "profile" && <ProfileView me={me} />}
      </main>
    </div>
  );
}
