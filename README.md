# JobPilot AI

https://jobpilot-ai-smoky.vercel.app/

**Author:** Zethu Vanessa Mokoena · [GitHub](https://github.com/vanemokoena) · [LinkedIn](https://www.linkedin.com/in/vanezethumokoena23)

## What it does

- Pulls **real vacancies** from three sources: my own **JobPilot Intake API** (vacancies I add from links, pasted text, screenshots and documents), plus Remotive and Arbeitnow. Each source is isolated so one failure never breaks the rest.
- Scores every vacancy out of 100 using a transparent rubric: qualifications 25, skills 25, experience 20, role relevance 15, certifications 5, location 10.
- Treats mandatory criteria as hard limits. A senior title, an on-site role abroad, or a postgraduate requirement can never be rescued by a high score.
- Recognises my Advanced Diploma as a diploma, not a bachelor's degree, and flags roles that say "degree" so I can check equivalence.
- Shows live analytics: jobs posted over 14 days, match categories, score distribution, industries and source health.
- Lets me track applications by status. It never applies on my behalf.

## Architecture

```
Browser (React + TypeScript)
   │  GET /api/jobs
Next.js route handler ── rate limit ── collectJobs() ── JobPilot Intake API │ Remotive │ Arbeitnow
   │                                        │ retry + exponential backoff + timeout
   └── assess() scoring ── computeStats() ──┘ de-duplication by title + employer
```

| Path | Responsibility |
|---|---|
| `lib/sources.ts` | Source connectors, backoff, timeouts, de-duplication |
| `lib/match.ts` | Explainable scoring and eligibility rules |
| `lib/analytics.ts` | Dashboard statistics computed from real results |
| `app/api/jobs` | Public JSON API with rate limiting and cache headers |
| `app/api/health` | Health check, reports whether the Intake API is configured |
| `components/App.tsx` | Sidebar dashboard, discovery, recommendations, tracker, profile |

**Why Next.js and not Django + Celery?** My master specification called for Django, Celery and Redis. Vercel is serverless and cannot run long-lived workers, so I chose Next.js API routes with Vercel Cron for the Vercel deployment. The matching engine is framework-independent and ports directly to Django if I move off Vercel.

## The JobPilot Intake API

A separate service I built to collect vacancies. It stores them in Neon Postgres and serves them over a REST API at `/api/v1`, so JobPilot AI can retrieve them.

- **Adding vacancies:** from a link, pasted text, a screenshot (Link Scan runs OCR and QR detection in the browser) or a PDF/Word file. Everything lands in a review queue before it is used.
- **Reading vacancies:** a bearer-key REST API. JobPilot AI uses a **read-only key**, so it can retrieve vacancies but never change them.
- **Access:** only one admin account can add, edit or delete. A public, read-only dashboard shows vacancy descriptions without links, contact details or source files.
- **Retention:** vacancies are deleted automatically some time after they close, with a daily clean-up job.

## API

`GET /api/jobs` returns `{ jobs, stats, sources, fetchedAt }`. Each job has `score`, `match`, `matched`, `missing`, `reasons` and `barriers`. Responses are cached for 15 minutes at the edge. `GET /api/health` returns service status.

## Security

- Strict security headers (CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, referrer and permissions policies).
- The Intake API key is a server-side environment variable and is never sent to the browser or included in error messages.
- Job text is stripped of HTML and rendered as plain text, so third-party content cannot inject markup.
- Only `http(s)` vacancy links are accepted, opened with `rel="noopener noreferrer"`.
- Per-IP rate limiting, request timeouts, and generic error responses that leak no internals.
- JobPilot AI itself has no login and stores no CVs. Vacancy data is held by the Intake API behind a single admin login, and screenshots can be redacted before they are saved.

## Data sources and honesty

Listings from Remotive and Arbeitnow come from their public APIs and link back to the original vacancy. Both require attribution. Vacancies from my Intake API are ones I added myself. Remote roles are mostly international, so the scorer flags region restrictions. I do not scrape LinkedIn, PNet, Indeed or any site that forbids automated access, and I never bypass CAPTCHA or login walls. Third-party APIs can change or go down, and the source-health card shows when they do.

## Not built yet

Planned, not claimed: user accounts for JobPilot AI itself, CV upload and parsing, tailored CV and cover-letter generation, Gmail OAuth drafts, Playwright-assisted forms, weekly and monthly reports, notifications, and a fuller automated test suite. Applications are never sent without explicit approval.

## What I learned

Designing resilient integrations, building explainable scoring where hard rules beat numbers, and choosing architecture to fit the hosting platform rather than forcing the platform to fit the stack.
