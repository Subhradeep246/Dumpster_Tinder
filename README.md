# Dumpster Tinder

Good stuff. Bad pickup lines. A cozy, map-first way to give pre-loved things a second chance.

## Run locally

Requires Node 24 or later.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

The app uses sample listings saved in this browser when Supabase client settings are absent. With Supabase configured, it reads shared listings and enforces reservations in Postgres. Sample cloud listings are explicitly labeled and are not real giveaways.

## Features

- Map markers with item photos, adjustable 0.5–20 km search radius, geolocation, and search-this-area.
- Gallery and swipe discovery, category/search filters, and saved crushes.
- Photo uploads, five personalities, and play-only ElevenLabs introductions. Selecting a listing does not automatically play audio or display its script.
- Email/password authentication, atomic 30-minute reservations, private pickup messages, and owner-confirmed handoffs.
- Realtime listing and message updates; scheduled expiration returns uncollected items to discovery.

## Supabase

Dumpster Tinder uses the existing Automaticus project without replacing its original tables or authentication configuration. All app tables and RPCs use `dt_`; photos use the `dt-listing-photos` bucket. New app tables have RLS enabled. Reservation and pickup functions validate the current user, lock the relevant listing, and filter all row updates. Only service-role code can read voice credentials and cached audio.

The ordered migrations are in `supabase/migrations`. `supabase/seed.sql` contains the eight labeled sample listings and should be run only once.

Client variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_FUNCTION_ANON_KEY`: the public legacy anon JWT used by the Edge Function gateway. It is not a service-role key.

Never put the ElevenLabs key, service-role key, or another server secret in a `VITE_` variable.

## Voices

Production calls the `dt-item-voice` Supabase Edge Function. It fetches authoritative listing content, checks its persistent cache, limits uncached requests, retrieves the ElevenLabs key from Supabase Vault through a service-only function, and returns MP3 audio. The key stays off the browser and out of the repository.

Without an LLM key, the pickup line is written by the description-grounded personality generator. Optionally set `OPENAI_API_KEY` in the Edge Function environment for LLM-written introductions. ElevenLabs provides the speech in either case. The five personalities have distinct delivery settings and selected voices.

For browser-local demo mode only, the Vite development server provides `/api/voice` using `ELEVENLABS_API_KEY` in ignored `.env.local`. This development endpoint is not part of the static Vercel deployment.

## Deployment

Vercel builds with `npm run build` and serves `dist`. Configure the three public Supabase variables for Production and Preview before deploying. No ElevenLabs secret is needed on Vercel because production speech is served by Supabase.

Supabase guest sign-in remains disabled. Existing Automaticus email/password accounts work; new accounts follow the project's existing email confirmation policy. Confirmation emails retain its existing redirect configuration. After confirming, return to Dumpster Tinder and sign in. No authentication settings were changed for the other app.

## Checks

```sh
npm test
npm run build
```

The database reservation flow was also tested in a transaction that rolled back all test records: duplicate claims were rejected; another user could not cancel a hold; the owner could not claim their own listing; cancellation restored availability; and the owner could confirm a completed handoff.

Map tiles are from OpenStreetMap; sample item photos are from Unsplash. Public listing pins are approximate. Exact pickup details belong in the private conversation.
