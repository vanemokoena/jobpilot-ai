"use client";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { Icon } from "./Icon";

export interface Me { name: string; email: string }
type P = Record<string, string | null>;
const STATUSES = ["Documents prepared", "Applied", "Assessment", "Interview", "Offer", "Rejected", "Withdrawn"];
function DocView({ text }: { text: string }) {
  return <div className="docview">{text.split("\n").map((l, i) => l.startsWith("# ") ? <h3 key={i}>{l.slice(2)}</h3> : l.startsWith("## ") ? <h4 key={i}>{l.slice(3)}</h4> : /^[•\-–*]\s/.test(l) ? <p className="bl" key={i}>{l.replace(/^[•\-–*]\s+/, "")}</p> : l ? <p key={i}>{l}</p> : <br key={i} />)}</div>;
}

export function useMe() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  useEffect(() => { fetch("/api/me").then((r) => r.json()).then((d) => setMe(d.user)).catch(() => setMe(null)); }, []);
  return me;
}

export function AuthChip({ me }: { me: Me | null | undefined }) {
  if (me === undefined) return null;
  return me
    ? <div className="chipbox"><span>{me.name || me.email}</span><button onClick={async () => { await authClient.signOut(); location.reload(); }}>Sign out</button></div>
    : <div className="chipbox"><a href="/auth/sign-in">Sign in</a><a href="/auth/sign-up">Create account</a></div>;
}

const Gate = () => <div className="card empty">Sign in to use this page. <a href="/auth/sign-in">Sign in</a> or <a href="/auth/sign-up">create an account</a>.</div>;

const FIELDS: [string, string, boolean][] = [["full_name", "Full name", false], ["email", "Email", false], ["phone", "Phone", false], ["location", "Location", false],
  ["summary", "Professional summary", true], ["skills", "Skills (comma separated)", true], ["education", "Education", true], ["experience", "Experience and internships", true],
  ["projects", "Projects", true], ["certifications", "Certifications", true]];

export function ProfileView({ me }: { me: Me | null | undefined }) {
  const [p, setP] = useState<P | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (me) fetch("/api/profile").then((r) => r.json()).then(setP).catch(() => setMsg("Could not load your profile.")); }, [me]);
  if (me === undefined) return <div className="card empty">Loading…</div>;
  if (!me) return <Gate />;
  const upload = async (f: File) => {
    setMsg("Reading your CV…");
    const fd = new FormData(); fd.append("file", f);
    const r = await fetch("/api/profile/cv", { method: "POST", body: fd }); const j = await r.json();
    if (!r.ok) return setMsg(j.error || "Upload failed.");
    setP(j); setMsg("CV read. Check every field, correct anything wrong, then press Save.");
  };
  const save = async () => { const r = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) }); setMsg(r.ok ? "Saved." : "Could not save."); };
  return (<>
    <h1 style={{ marginBottom: 14 }}>Career profile</h1>
    <div className="card" style={{ marginBottom: 16 }}>
      <h2><Icon n="upload" size={18} /> Upload your CV</h2>
      <p className="muted">PDF or DOCX, up to 3 MB. Your profile is filled from what the CV says; nothing is added. Uploading again replaces the extracted fields.</p>
      <input type="file" aria-label="CV file" accept=".pdf,.docx" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      {p?.cv_filename && <p className="muted">Current CV: {p.cv_filename}</p>}
      {msg && <p role="status">{msg}</p>}
    </div>
    {p && <div className="card form">
      {FIELDS.map(([k, label, big]) => <label key={k}>{label}{big
        ? <textarea value={p[k] ?? ""} onChange={(e) => setP({ ...p, [k]: e.target.value })} />
        : <input value={p[k] ?? ""} onChange={(e) => setP({ ...p, [k]: e.target.value })} />}</label>)}
      <div className="actions"><button className="btn" onClick={save}>Save profile</button></div>
    </div>}
  </>);
}

export function ApplicationsView({ me }: { me: Me | null | undefined }) {
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => { if (me) fetch("/api/applications").then((r) => r.json()).then((d) => setRows(d.applications ?? [])).catch(() => setRows([])); }, [me]);
  if (me === undefined) return <div className="card empty">Loading…</div>;
  if (!me) return <Gate />;
  const setStatus = async (id: string, status: string) => {
    const r = await fetch(`/api/applications/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (r.ok) setRows((rs) => rs!.map((x) => (x.id === id ? { ...x, status } : x)));
  };
  return (<>
    <h1 style={{ marginBottom: 14 }}>My applications</h1>
    {!rows ? <div className="card empty">Loading…</div> : rows.length === 0 ? <div className="card empty">No documents yet. Press “Generate resume & cover letter” on any vacancy.</div> :
      <div className="list">{rows.map((a) => (
        <div className="card" key={a.id}>
          <div className="job-h"><div><h3>{a.job_title}</h3><p className="muted">{a.company} · {a.job_source} · match {a.match_score} · generated {new Date(a.created_at).toLocaleDateString("en-ZA")}</p></div>
            <select aria-label={`Status for ${a.job_title}`} value={a.status} onChange={(e) => setStatus(a.id, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="actions" style={{ margin: "8px 0" }}>
            <a className="btn" href={`/api/applications/${a.id}/file?type=resume`}><Icon n="download" size={15} /> Download CV (.docx)</a>
            <a className="btn" href={`/api/applications/${a.id}/file?type=cover`}><Icon n="download" size={15} /> Download cover letter (.docx)</a>
            <a className="btn ghost" href={a.job_url} target="_blank" rel="noopener noreferrer"><Icon n="external" size={15} /> View original vacancy</a>
          </div>
          <details><summary>Preview CV</summary><DocView text={a.resume} /></details>
          <details><summary>Preview cover letter</summary><DocView text={a.cover_letter} /></details>
          <p className="muted">Nothing is sent for you. Review the documents, then apply on the original vacancy.</p>
        </div>))}</div>}
  </>);
}
