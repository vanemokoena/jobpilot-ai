# JobPilot AI



**Author:** Zethu Vanessa Mokoena · [GitHub](https://github.com/vanemokoena) · [LinkedIn](https://www.linkedin.com/in/vanezethumokoena23)

## What it does

- Pulls **real vacancies** from Adzuna (South Africa), Remotive and Arbeitnow, with each source isolated so one failure never breaks the rest.
- Scores every vacancy out of 100 using a transparent rubric: qualifications 25, skills 25, experience 20, role relevance 15, certifications 5, location 10.
- Treats mandatory criteria as hard limits. A senior title, an on-site role abroad, or a postgraduate requirement can never be rescued by a high score.
- Recognises my Advanced Diploma as a diploma, not a bachelor's degree, and flags roles that say "degree" so I can check equivalence.
- Shows live analytics: jobs posted over 14 days, match categories, score distribution, industries and source health.
- Lets me track applications by status. It never applies on my behalf.

## Architecture

```
Browser (React + TypeScript)
   │  GET /api/jobs
Next.js route handler ── rate limit ── collectJobs() ── Adzuna │ Remotive │ Arbeitnow
   │                                        │ retry + exponential backoff + timeout
   └── assess() scoring ── computeStats() ──┘ de-duplication by title + employer
```

| Path | Responsibility |
|---|---|
| `lib/sources.ts` | Source connectors, backoff, timeouts, de-duplication |
| `lib/match.ts` | Explainable scoring and eligibility rules |
| `lib/analytics.ts` | Dashboard statistics computed from real results |
| `app/api/jobs` | Public JSON API with rate limiting and cache headers |
| `app/api/health` | Health check, reports whether Adzuna is configured |
| `components/App.tsx` | Sidebar dashboard, discovery, recommendations, tracker, profile |

**Why Next.js and not Django + Celery?** My master specification called for Django, Celery and Redis. Vercel is serverless and cannot run long-lived workers, so I chose Next.js API routes with Vercel Cron for the Vercel deployment. The matching engine is framework-independent and ports directly to Django when I add persistent storage.

## API

`GET /api/jobs` returns `{ jobs, stats, sources, fetchedAt }`. Each job has `score`, `match`, `matched`, `missing`, `reasons` and `barriers`. Responses are cached for 15 minutes at the edge. `GET /api/health` returns service status.

## Security

- Strict security headers (CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, referrer and permissions policies).
- API keys are server-side environment variables and are never sent to the browser or included in error messages.
- Job text is stripped of HTML and rendered as plain text, so third-party content cannot inject markup.
- Only `http(s)` vacancy links are accepted, opened with `rel="noopener noreferrer"`.
- Per-IP rate limiting, request timeouts, and generic error responses that leak no internals.
- No login, no stored CVs and no database yet, so there is no personal data to leak.

## Run locally

```bash
npm install
cp .env.example .env.local   # add free Adzuna keys from developer.adzuna.com
npm run dev
```

Without Adzuna keys the app still works with Remotive and Arbeitnow, and the dashboard shows Adzuna as "Needs API key".

## Deploy on Vercel

1. Push to GitHub and import the repo in Vercel.
2. Add `ADZUNA_APP_ID` and `ADZUNA_APP_KEY` under Project Settings, Environment Variables.
3. Deploy. `vercel.json` schedules a daily 04:00 UTC (06:00 SAST) call that refreshes the cache.

## Data sources and honesty

Listings come from the providers' public APIs and link back to the original vacancy. Remotive and Arbeitnow require attribution. Remote roles are mostly international, so the scorer flags region restrictions. I do not scrape LinkedIn, PNet, Indeed or any site that forbids automated access, and I never bypass CAPTCHA or login walls. Third-party APIs can change or go down, and the source-health card shows when they do.

## Not built yet

Planned, not claimed: PostgreSQL persistence and user accounts, CV upload and parsing, tailored CV and cover-letter generation, Gmail OAuth drafts, Playwright-assisted forms, weekly and monthly reports, notifications, and an automated test suite. Applications are never sent without explicit approval.

## What I learned

Designing resilient integrations, building explainable scoring where hard rules beat numbers, and choosing architecture to fit the hosting platform rather than forcing the platform to fit the stack.