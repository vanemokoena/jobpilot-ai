export interface Prof { full_name: string; email: string; phone: string; location: string; summary: string; skills: string; education: string; experience: string; projects: string; certifications: string }
export interface JobIn { title: string; company: string; description: string }

const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : a[0] ?? "");

/** Builds documents from the verified profile only. Skills are reordered to match the vacancy, never added. */
export function generateDocs(p: Prof, job: JobIn) {
  const all = [...new Set(p.skills.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean))];
  const text = `${job.title} ${job.description}`.toLowerCase();
  const relevant = all.filter((s) => text.includes(s.toLowerCase()));
  const rest = all.filter((s) => !relevant.includes(s));
  const contact = [p.email, p.phone, p.location].filter(Boolean).join(" | ");
  const sec = (title: string, body: string) => (body.trim() ? `\n## ${title}\n${body.trim()}\n` : "");

  const resume = [
    `# ${p.full_name}`, contact,
    sec("Professional Summary", p.summary),
    sec("Skills", [relevant.length ? `Relevant to this role: ${relevant.join(", ")}` : "", rest.length ? `Other skills: ${rest.join(", ")}` : ""].filter(Boolean).join("\n")),
    sec("Education", p.education), sec("Experience", p.experience), sec("Projects", p.projects), sec("Certifications", p.certifications),
  ].join("\n").trim();

  const employer = job.company && job.company !== "Unknown employer" ? ` at ${job.company}` : "";
  const edu = p.education.split("\n")[0]?.trim();
  const cover = [
    p.full_name, contact, "", new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), "", "Dear Hiring Manager,", "",
    `I am writing to apply for the ${job.title} position${employer}. I have read the vacancy and believe my background fits what you are looking for.`, "",
    [edu ? `My most recent qualification is ${edu}.` : "", relevant.length ? `The role asks for skills that I have, including ${list(relevant.slice(0, 6))}.` : ""].filter(Boolean).join(" "), "",
    "I have attached my CV for your consideration. I would welcome the opportunity to discuss how I can contribute to your team.", "",
    "Kind regards,", p.full_name, p.phone, p.email,
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n").trim();

  return { resume, cover };
}
