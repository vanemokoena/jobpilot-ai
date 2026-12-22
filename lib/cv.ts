import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export async function readCv(buf: Buffer, kind: "pdf" | "docx"): Promise<string> {
  if (kind === "docx") return (await mammoth.extractRawText({ buffer: buf })).value;
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}

const SKILLS = ["Java", "Python", "JavaScript", "TypeScript", "React", "Angular", "Vue", "Node.js", "Django", "Flask", "Spring", "SQL", "MySQL", "PostgreSQL", "MongoDB", "HTML", "CSS", "Bootstrap", "Tailwind", "Git", "GitHub", "Docker", "AWS", "Azure", "Linux", "C#", ".NET", "C++", "PHP", "Streamlit", "Pandas", "NumPy", "Power BI", "Excel", "Tableau", "Figma", "Agile", "Scrum", "Jira", "Machine Learning", "Data Analysis", "Cybersecurity", "Networking", "Kotlin", "Swift", "Flutter"];
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const HEADS: Record<string, RegExp> = {
  summary: /^(professional (summary|profile)|career summary|summary|profile|personal profile|objective|about me)$/i,
  education: /^(education( and (certifications?|training|qualifications))?|qualifications|academic background)$/i,
  experience: /^(work experience|professional experience|employment history|experience|internships?|work history|leadership( and student support)?|volunteering|extracurricular( activities)?)$/i,
  projects: /^(selected projects|projects|personal projects|academic projects)$/i,
  certifications: /^(certifications?|certificates|courses|licen[cs]es)$/i,
};
const STOP = /^(core skills.*|skills|technical skills|key skills|languages|references|interests|hobbies|declaration|personal details|contact|contact details)$/i;

/** Pulls fields out of CV text. Only copies what the CV says; nothing is invented. */
export function extractProfile(text: string) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out: Record<string, string> = { full_name: "", location: "", email: "", phone: "", summary: "", skills: "", education: "", experience: "", projects: "", certifications: "" };
  out.email = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? "";
  out.phone = text.match(/(?:\+27|\b0)[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{4}/)?.[0] ?? "";
  out.full_name = lines.slice(0, 5).find((l) => /^[A-Za-z][A-Za-z' .-]{2,40}$/.test(l) && l.split(/\s+/).length >= 2 && l.split(/\s+/).length <= 4) ?? "";
  if (out.full_name && out.full_name === out.full_name.toUpperCase()) out.full_name = out.full_name.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  for (const l of lines.slice(0, 8)) { const first = l.split("|")[0].trim(); if (l.includes("|") && /^[A-Za-z .'-]+,\s*[A-Za-z .'-]+$/.test(first)) { out.location = first; break; } }
  out.skills = SKILLS.filter((s) => new RegExp(`(?<![A-Za-z0-9+#.])${esc(s)}(?![A-Za-z0-9+#])`, "i").test(text)).join(", ");
  let cur: string | null = null;
  const buckets: Record<string, string[]> = {};
  for (const line of lines) {
    const h = line.replace(/[:\s]+$/, "");
    const key = Object.keys(HEADS).find((k) => HEADS[k].test(h));
    if (key) { cur = key; continue; }
    if (STOP.test(h)) { cur = null; continue; }
    if (cur) (buckets[cur] ??= []).push(line);
  }
  for (const k of Object.keys(buckets)) out[k] = buckets[k].join("\n").slice(0, 4000);
  return out;
}
