# PPL Tracker

Local-first tracker for a weekly Push / Pull / Legs split. Works as a **Progressive Web App** — install it on your phone (Samsung / Android Chrome) for a smooth, app-like experience.

Data is stored on-device in IndexedDB. Optional **Supabase sign-in** backs up workouts and body check-ins to the cloud so they survive refreshes, new devices, and cleared browser storage.

## Weekly schedule

| Day | Focus |
|-----|--------|
| Monday | Push (1) |
| Tuesday | Pull (1) |
| Wednesday | Legs (1) |
| Thursday | Push (2) |
| Friday | Pull (2) |
| Saturday | Legs (2) |
| Sunday | Rest |

## Local development

```bash
npm install
cp .env.local.example .env.local   # optional, for cloud sync
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Cloud backup (Supabase)

1. Create a free project at [supabase.com](https://supabase.com)
2. In **SQL Editor**, run `supabase/schema.sql`
3. In **Project Settings → API**, copy the Project URL and anon public key
4. Put them in `.env.local` (local) and in Vercel **Environment Variables** (production):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Redeploy, then open **Sign in / Account** from the Today header

While signed in, local changes sync to your account. Signing in on another device pulls that backup down.

**Password reset:** on Account → **Forgot password?** → enter email → open the Supabase reset link → set a new password on Account.

In Supabase → **Authentication → URL Configuration**:
- Site URL: `https://ppl-tracker-two.vercel.app`
- Redirect URLs: `https://ppl-tracker-two.vercel.app/**` and `http://localhost:3000/**`

Optional: set the “Reset password” email template link to:
`{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/account`

**Email rate limit:** the built-in Supabase mailer allows ~2 emails/hour. For more, add custom SMTP under Project Settings → Authentication.

Without those env vars, the app still works fully offline on the device.

## Deploy (recommended: Vercel)

This is a Next.js app — Vercel is the simplest host. Free for personal use.

### Option A — Vercel CLI

```bash
npm i -g vercel
cd ~/Projects/ppl-tracker
vercel
```

### Option B — GitHub + Vercel dashboard

1. Push this repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import the repo → Deploy (defaults are fine)
4. Add the Supabase env vars if you want cloud sync

### After deploy — install on Galaxy S25 Ultra

1. Open the live URL in **Chrome**
2. Tap the menu (⋮) → **Add to Home screen** / **Install app**
3. Launch **PPL** from your home screen

## Mobile notes

- Large tap targets for sets / complete buttons
- Safe-area padding for Samsung gesture navigation
- Numeric keyboards for kg / reps / timed sets
- Offline shell caching after first visit (service worker in production)

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Dexie (IndexedDB) + optional Supabase Auth / Postgres sync
- Recharts + PWA manifest / service worker
