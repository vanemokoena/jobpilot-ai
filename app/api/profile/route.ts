import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/db";

const FIELDS = ["full_name", "email", "phone", "location", "summary", "skills", "education", "experience", "projects", "certifications"] as const;
const clean = (v: unknown, max = 5000) => (typeof v === "string" ? v.slice(0, max) : "");

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const rows = await db()`select full_name, email, phone, location, summary, skills, education, experience, projects, certifications, cv_filename from pilot_profiles where user_id = ${user.id}`;
  return NextResponse.json(rows[0] ?? { full_name: user.name, email: user.email, phone: "", location: "", summary: "", skills: "", education: "", experience: "", projects: "", certifications: "", cv_filename: null });
}

export async function PUT(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const v = Object.fromEntries(FIELDS.map((f) => [f, clean(b[f], f === "full_name" || f === "email" || f === "phone" || f === "location" ? 200 : 5000)])) as Record<(typeof FIELDS)[number], string>;
  await db()`insert into pilot_profiles (user_id, full_name, email, phone, location, summary, skills, education, experience, projects, certifications)
    values (${user.id}, ${v.full_name}, ${v.email}, ${v.phone}, ${v.location}, ${v.summary}, ${v.skills}, ${v.education}, ${v.experience}, ${v.projects}, ${v.certifications})
    on conflict (user_id) do update set full_name = excluded.full_name, email = excluded.email, phone = excluded.phone, location = excluded.location, summary = excluded.summary,
      skills = excluded.skills, education = excluded.education, experience = excluded.experience, projects = excluded.projects, certifications = excluded.certifications, updated_at = now()`;
  return NextResponse.json({ ok: true });
}
