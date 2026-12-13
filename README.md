# VOXEN LIVE

A Turkish-first gaming live-streaming community for web, mobile and desktop.

## Implemented
- Responsive discovery dashboard and category/search UI
- Supabase email/password sign-up and sign-in screen
- Initial database migration for profiles, follows, streams, chat, gifts, wallets and row-level security

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set these values in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Apply `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL Editor. Configure email confirmation and the site's redirect URLs in Supabase Auth.

## Streaming roadmap
Live video and OBS ingest are not enabled yet. The next integration is a LiveKit/RTMP ingest service or managed streaming provider. Keep all signing/API secrets server-side only. The stream cards and viewer counts currently shown on the home page are sample data, not real broadcasts.

## Production checklist
- Authenticated server routes and creator role checks for stream lifecycle
- LiveKit token endpoint; never expose API secrets in browser code
- Realtime chat moderation, rate limits and abuse reporting
- Wallet/gift transactions through trusted server-side functions with ledger locking
- Privacy policy, terms, KVKK notices, account deletion and safety workflows
- Load testing for media egress, storage, CDN and monitoring
