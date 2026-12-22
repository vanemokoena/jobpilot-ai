import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { extractProfile, readCv } from "@/lib/cv";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF or DOCX file." }, { status: 400 });
  if (file.size > 3 * 1024 * 1024) return NextResponse.json({ error: "The file is larger than 3 MB." }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = buf.subarray(0, 4).toString() === "%PDF" ? "pdf" : buf.subarray(0, 2).toString() === "PK" && /\.docx$/i.test(file.name) ? "docx" : null;
  if (!kind) return NextResponse.json({ error: "Only PDF and DOCX files are accepted." }, { status: 415 });
  let text = "";
  try { text = await readCv(buf, kind); } catch { return NextResponse.json({ error: "That file could not be read." }, { status: 422 }); }
  if (text.trim().length < 50) return NextResponse.json({ error: "No text found. Scanned CVs are not supported yet; upload a PDF or DOCX with selectable text." }, { status: 422 });
  const p = extractProfile(text);
  const name = file.name.replace(/[^\w. -]/g, "").slice(0, 120);
  await db()`insert into pilot_profiles (user_id, full_name, email, phone, location, summary, skills, education, experience, projects, certifications, cv_filename, cv_text)
    values (${user.id}, ${p.full_name}, ${p.email}, ${p.phone}, ${p.location}, ${p.summary}, ${p.skills}, ${p.education}, ${p.experience}, ${p.projects}, ${p.certifications}, ${name}, ${text.slice(0, 60000)})
    on conflict (user_id) do update set full_name = excluded.full_name, email = excluded.email, phone = excluded.phone, location = coalesce(nullif(excluded.location, ''), pilot_profiles.location), summary = excluded.summary, skills = excluded.skills,
      education = excluded.education, experience = excluded.experience, projects = excluded.projects, certifications = excluded.certifications,
      cv_filename = excluded.cv_filename, cv_text = excluded.cv_text, updated_at = now()`;
  const rows = await db()`select full_name, email, phone, location, summary, skills, education, experience, projects, certifications, cv_filename from pilot_profiles where user_id = ${user.id}`;
  return NextResponse.json(rows[0]);
}
