# Rate limits runbook

The per-client limits on `/api/geocode`, `/api/feedback`, `/api/account`, the password-reset form (`app/auth/recovery`) and the calculation routes (`/api/chart`, `/api/transits`, `/api/solar-return`, `/api/synastry` and `/api/birth-details`, which share one budget of 60 calls a minute in `lib/calculation-limit.ts`) are best effort: per-IP limits do not stop a caller with many addresses, and without the shared store each serverless instance counts on its own.

## Shared limits

The limits are counted in Upstash Redis (`lib/shared-limit.ts`, the same approach as Veyra), so they hold across serverless instances. Keys are prefixed with `marea:` and `VERCEL_ENV`, so preview and local runs do not spend production's budget, and they can share a database with Veyra. IP addresses are stored only as keyed hashes, and every key expires with its window.

Without the store's env vars, or when it fails or takes more than 1 second, each instance counts in memory instead, so requests keep working but the limits are per instance. After 3 failures in a row the instance leaves the store alone for 30 seconds. Failures are logged as "Rate limit store unavailable", and a URL or token set without its partner as "Rate limit store half configured".

Each instance remembers a refusal until its retry time, so after deleting keys in Upstash to lift a block, redeploy too. The geocoding cache is still per instance.

**Setup:** in Vercel, add the Upstash for Redis integration (Marketplace, free plan) to the project and redeploy. It sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Outside Vercel, set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

## On a spike

Check Vercel's request logs for the limited routes. If the logs show "Rate limit store unavailable", the limits were counting per instance. Block a persistent caller in Vercel's firewall.

## The AI summaries

The Gemini summaries and "What this means" paragraphs were removed in #234. Their code, prompts, quota caps and key runbook are in commit `be4beb0` (this file was `docs/ai-quota.md` there). The Gemini keys `phase-api-key-prod` and `phase-api-key-dev` in the Google project "Phase" (`gen-lang-client-0138799102`) are no longer used: revoke them, or keep them restricted to the Generative Language API if the summaries may come back.
