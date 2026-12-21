import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { generateDocs, type Prof } from "@/lib/generate";

const s = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const applications = await db()`select id, job_id, job_title, company, job_url, job_source, match_score, status, resume, cover_letter, created_at, updated_at from pilot_applications where user_id = ${user.id} order by updated_at desc limit 200`;
  return NextResponse.json({ applications });
}

export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const b = await req.json().catch(() => null);
  const jobId = s(b?.jobId, 200), title = s(b?.title, 300), url = s(b?.url, 2000);
  if (!jobId || !title || !/^https?:\/\//.test(url)) return NextResponse.json({ error: "Invalid vacancy." }, { status: 400 });
  const company = s(b?.company, 300) || "Unknown employer";
  const rows = await db()`select full_name, email, phone, location, summary, skills, education, experience, projects, certifications from pilot_profiles where user_id = ${user.id}`;
  const p = rows[0] as Prof | undefined;
  if (!p || !p.full_name || !(p.skills || p.education || p.experience)) return NextResponse.json({ error: "Upload your CV and complete your Career Profile first." }, { status: 400 });
  const { resume, cover } = generateDocs(p, { title, company, description: s(b?.description, 6000) });
  const score = Math.max(0, Math.min(100, Math.round(Number(b?.score) || 0)));
  const out = await db()`insert into pilot_applications (user_id, job_id, job_title, company, job_url, job_source, match_score, resume, cover_letter)
    values (${user.id}, ${jobId}, ${title}, ${company}, ${url}, ${s(b?.source, 80) || "Unknown"}, ${score}, ${resume}, ${cover})
    on conflict (user_id, job_id) do update set resume = excluded.resume, cover_letter = excluded.cover_letter, match_score = excluded.match_score, updated_at = now()
    returning id`;
  return NextResponse.json({ id: out[0].id });
}
