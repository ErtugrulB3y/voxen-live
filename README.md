# VOXEN LIVE

VOXEN LIVE is a Turkish-first gaming community and creator dashboard built with Next.js and Supabase.

## Available in this repository

- Supabase email/password authentication
- User profiles with username, display name, avatar URL and bio
- Profile editing for the signed-in user
- Database-backed creator discovery
- Follow / unfollow using Supabase Row Level Security
- Live broadcast discovery that displays only rows marked live in the database
- Creator Studio to save broadcast titles and categories
- Responsive dark interface for desktop and mobile
- Realtime chat and connected-viewer presence on the watch page (requires the added migration)

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set these values in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

The project database must already contain the `profiles`, `follows` and `streams` tables used by the app. Then apply `supabase/migrations/20261213000100_live_watch_chat.sql` in the Supabase SQL Editor to add the playback URL field and secure realtime chat table. Configure the Supabase Auth Site URL and redirect allow-list for your deployment.

## Important: live video is not deployed yet

The application deliberately does not fabricate viewer counts, online totals, sample streamers or live status. The home page reads registered profiles and actual database rows. Creator Studio can save an offline broadcast setup.

Real OBS/mobile broadcasting still requires a configured media ingest and playback stack (for example, an RTMP ingest service plus HLS/WebRTC playback), server-side stream credentials/token issuance, storage/CDN, and operational monitoring. Until that infrastructure is provisioned and connected, a saved broadcast setup is **not** a live stream. Do not expose provider secrets or stream keys in browser code.

## Before production

- Deploy and configure a media ingest/playback provider and server-side token endpoints.
- Add server-authorized stream lifecycle transitions; never allow clients to mark arbitrary streams live.
- Add chat moderation, rate limits, reporting and blocking; the current chat supports authenticated posting and public reading only.
- Implement wallet/gift transactions through trusted server-side functions with idempotency and ledger locking.
- Add account deletion, privacy policy, terms, KVKK notices and support workflows.
- Add automated tests, error monitoring, backups and load tests.
