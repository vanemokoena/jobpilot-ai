import { NextRequest, NextResponse } from "next/server";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/db";

function toDoc(text: string) {
  const kids = text.split("\n").map((l) =>
    l.startsWith("# ") ? new Paragraph({ text: l.slice(2), heading: HeadingLevel.TITLE })
    : l.startsWith("## ") ? new Paragraph({ text: l.slice(3), heading: HeadingLevel.HEADING_2 })
    : new Paragraph({ children: [new TextRun(l)] }));
  return new Document({ sections: [{ children: kids }] });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { id } = await params;
  const type = req.nextUrl.searchParams.get("type") === "cover" ? "cover" : "resume";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const rows = await db()`select job_title, company, resume, cover_letter from pilot_applications where id = ${id} and user_id = ${user.id}`;
  if (!rows[0]) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const buf = await Packer.toBuffer(toDoc(type === "cover" ? rows[0].cover_letter : rows[0].resume));
  const name = `${type === "cover" ? "Cover Letter" : "CV"} - ${rows[0].job_title} - ${rows[0].company}`.replace(/[^\w -]/g, "").slice(0, 100);
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Content-Disposition": `attachment; filename="${name}.docx"` } });
}
