import { NextRequest, NextResponse } from "next/server";
import { BorderStyle, Document, Packer, Paragraph, TextRun } from "docx";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/db";

const NAVY = "0B1F5C", BLUE = "1D4ED8", GREY = "5B6B8F", FONT = "Calibri";
const BUL = /^[•\-–*]\s+/;
const run = (text: string, o: { bold?: boolean; size?: number; color?: string; caps?: boolean } = {}) =>
  new TextRun({ text, font: FONT, size: o.size ?? 21, bold: o.bold, color: o.color, allCaps: o.caps, characterSpacing: o.caps ? 20 : undefined });
const page = { page: { margin: { top: 900, bottom: 900, left: 1000, right: 1000 } } };
const styles = { default: { document: { run: { font: FONT, size: 21 } } } };

function resumeDoc(text: string) {
  const out: Paragraph[] = [];
  let afterTitle = false;
  for (const l of text.split("\n")) {
    if (!l.trim()) continue;
    if (l.startsWith("# ")) { out.push(new Paragraph({ children: [run(l.slice(2), { bold: true, size: 52, color: NAVY })], spacing: { after: 40 } })); afterTitle = true; continue; }
    if (l.startsWith("## ")) { out.push(new Paragraph({ children: [run(l.slice(3), { bold: true, size: 23, color: BLUE, caps: true })], spacing: { before: 260, after: 100 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: BLUE, space: 2 } } })); continue; }
    if (afterTitle) { out.push(new Paragraph({ children: [run(l, { size: 20, color: GREY })], spacing: { after: 60 } })); afterTitle = false; continue; }
    if (BUL.test(l)) { out.push(new Paragraph({ children: [run(l.replace(BUL, ""))], bullet: { level: 0 }, spacing: { after: 50 } })); continue; }
    const m = l.match(/^(Relevant to this role|Other skills):\s*(.*)$/);
    if (m) { out.push(new Paragraph({ children: [run(`${m[1]}: `, { bold: true, color: NAVY }), run(m[2])], spacing: { after: 60 } })); continue; }
    out.push(new Paragraph({ children: [run(l, { bold: l.includes(" | "), color: l.includes(" | ") ? NAVY : undefined })], spacing: { before: l.includes(" | ") ? 100 : 0, after: 50 } }));
  }
  return new Document({ styles, sections: [{ properties: page, children: out }] });
}

function coverDoc(text: string) {
  const lines = text.split("\n");
  const out: Paragraph[] = [
    new Paragraph({ children: [run(lines[0] ?? "", { bold: true, size: 44, color: NAVY })], spacing: { after: 40 } }),
    new Paragraph({ children: [run(lines[1] ?? "", { size: 20, color: GREY })], spacing: { after: 280 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: BLUE, space: 6 } } }),
  ];
  let sig = false;
  for (const l of lines.slice(2)) {
    if (!l.trim()) continue;
    if (l.startsWith("Kind regards")) sig = true;
    out.push(new Paragraph({ children: [run(l, { bold: sig && !l.startsWith("Kind") && l === lines[lines.length - 3] })], spacing: { after: sig ? 40 : 200, line: 300 } }));
  }
  return new Document({ styles, sections: [{ properties: page, children: out }] });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { id } = await params;
  const type = req.nextUrl.searchParams.get("type") === "cover" ? "cover" : "resume";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const rows = await db()`select job_title, company, resume, cover_letter from pilot_applications where id = ${id} and user_id = ${user.id}`;
  if (!rows[0]) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const buf = await Packer.toBuffer(type === "cover" ? coverDoc(rows[0].cover_letter) : resumeDoc(rows[0].resume));
  const name = `${type === "cover" ? "Cover Letter" : "CV"} - ${rows[0].job_title} - ${rows[0].company}`.replace(/[^\w -]/g, "").slice(0, 100);
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Content-Disposition": `attachment; filename="${name}.docx"` } });
}
