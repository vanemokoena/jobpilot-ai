import type { Job, Match, RawJob } from "./types";
import { profile } from "./profile";

const HAVE: Record<string, RegExp> = {
  Java: /\bjava\b/i, Python: /\bpython\b/i, JavaScript: /\bjava ?script\b/i, React: /\breact(\.?js)?\b/i,
  Django: /\bdjango\b/i, SQL: /\bsql\b/i, MySQL: /\bmysql\b/i, HTML: /\bhtml5?\b/i, CSS: /\bcss3?\b/i,
  Bootstrap: /\bbootstrap\b/i, R: /\b(r programming|r language|rstudio|in r)\b/i, Streamlit: /\bstreamlit\b/i,
};
const OTHER: Record<string, RegExp> = {
  TypeScript: /\btypescript\b/i, "Node.js": /\bnode(\.?js)?\b/i, AWS: /\baws\b/i, Azure: /\bazure\b/i, Docker: /\bdocker\b/i,
  Git: /\bgit\b/i, "C#": /\bc#/i, ".NET": /\.net\b/i, PHP: /\bphp\b/i, Angular: /\bangular\b/i, Vue: /\bvue(\.?js)?\b/i,
  Kubernetes: /\bkubernetes\b/i, Go: /\bgolang\b/i, "REST APIs": /\brest(ful)?\b/i, Linux: /\blinux\b/i,
};
const ROLE = /(software|developer|engineer|full.?stack|front.?end|back.?end|web|data|analyst|junior|graduate|intern|trainee|learnership|support|cyber|machine learning|\bai\b|programmer|database|sql|qa|test)/i;
const SENIOR = /\b(senior|sr\.?|lead|principal|head|director|manager|architect|staff)\b/i;
const ENTRY = /(graduate|intern|trainee|junior|entry|learnership|apprentice)/i;
const SA = /(south africa|johannesburg|gauteng|pretoria|sandton|midrand|centurion|cape town|durban|mpumalanga|nelspruit|mbombela|bloemfontein|\bza\b)/i;
const OPEN_REMOTE = /(worldwide|anywhere|global|africa|emea|south africa|^remote$|^$)/i;

export function assess(j: RawJob): Job {
  const text = `${j.title} ${j.description}`;
  const matched = Object.keys(HAVE).filter((k) => HAVE[k].test(text));
  const missing = Object.keys(OTHER).filter((k) => OTHER[k].test(text)).slice(0, 6);
  const reasons: string[] = [];
  const barriers: string[] = [];
  let cap: Match | null = null;

  // Experience (20)
  const yrs = [...text.matchAll(/(\d{1,2})\s*\+?\s*(?:years|yrs)/gi)].map((m) => +m[1]).filter((n) => n < 30);
  const need = yrs.length ? Math.min(...yrs) : 0;
  let exp = 14;
  if (SENIOR.test(j.title)) { exp = 0; barriers.push("Senior-level title"); }
  else if (ENTRY.test(text)) { exp = 20; reasons.push("Entry-level / graduate wording"); }
  else if (need > profile.maxYears) { exp = need <= 5 ? 5 : 0; barriers.push(`Asks for ${need}+ years (your range is 0–${profile.maxYears})`); cap = "Stretch opportunity"; }
  else if (need > 0) { exp = need <= 1 ? 18 : 14; reasons.push(`Asks for ${need} year(s), within your range`); }

  // Qualification (25) — an Advanced Diploma is NOT treated as a bachelor's degree
  let qual = 18;
  if (/(honours|master|phd|postgraduate|nqf ?(8|9|10))/i.test(text)) { qual = 5; barriers.push("Postgraduate qualification mentioned"); cap = "Stretch opportunity"; }
  else if (/(diploma|national certificate|nqf ?6|nqf ?7)/i.test(text)) { qual = 25; reasons.push("Diploma-level qualification accepted"); }
  else if (/(information technology|\bict\b|computer science|information systems|software development|application development)/i.test(text)) { qual = 22; reasons.push("Field matches ICT / Application Development"); }
  else if (/(bachelor|b\.?sc|b\.?tech|degree)/i.test(text)) { qual = 12; barriers.push("Mentions a degree: confirm whether your Advanced Diploma is accepted"); }

  const skills = Math.min(25, Math.round((matched.length / 4) * 25));
  if (matched.length) reasons.push(`Matches ${matched.length} of your skills: ${matched.join(", ")}`);
  const role = ROLE.test(j.title) ? 15 : ROLE.test(text) ? 7 : 2;
  const certs = /(microsoft|azure|\bai\b|machine learning)/i.test(text) ? 5 : 1;

  // Location & work authorisation (10)
  let loc = 0;
  let ineligible = false;
  if (SA.test(j.location)) { loc = 10; reasons.push("Located in South Africa"); }
  else if (j.remote && OPEN_REMOTE.test(j.location.trim())) { loc = 8; reasons.push("Remote and open to your region"); }
  else if (j.remote) { loc = 3; barriers.push(`Remote but restricted to: ${j.location}`); cap = "Stretch opportunity"; }
  else { barriers.push("On-site outside South Africa: work authorisation required"); ineligible = true; }
  if (SENIOR.test(j.title)) ineligible = true;

  const score = Math.max(0, Math.min(100, exp + qual + skills + role + certs + loc));
  let match: Match = score >= 80 ? "Excellent match" : score >= 65 ? "Strong match" : score >= 50 ? "Potential match" : score >= 35 ? "Stretch opportunity" : "Not eligible";
  if (cap && (match === "Excellent match" || match === "Strong match" || match === "Potential match")) match = cap; // mandatory criteria beat the number
  if (ineligible) match = "Not eligible";
  return { ...j, score, match, matched, missing, reasons, barriers };
}
