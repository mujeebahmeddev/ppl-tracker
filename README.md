# PPL Tracker

Local-first tracker for a weekly Push / Pull / Legs split. Works as a **Progressive Web App** — install it on your phone (Samsung / Android Chrome) for a smooth, app-like experience. Data stays on your device (IndexedDB).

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
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy (recommended: Vercel)

This is a Next.js app — Vercel is the simplest host. Free for personal use.

### Option A — Vercel CLI

```bash
npm i -g vercel
cd ~/Projects/ppl-tracker
vercel
```

Follow the prompts, then open the URL it prints (e.g. `https://ppl-tracker.vercel.app`).

### Option B — GitHub + Vercel dashboard

1. Push this repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import the repo → Deploy (defaults are fine)

### After deploy — install on Galaxy S25 Ultra

1. Open the live URL in **Chrome**
2. Tap the menu (⋮) → **Add to Home screen** / **Install app**  
   (or use the in-app **Install** banner when it appears)
3. Launch **PPL** from your home screen — full-screen, thumb-friendly logging

Your workout history stays on that phone. Clearing Chrome site data or uninstalling the PWA can wipe local data — don’t clear site storage if you want to keep logs.

## Mobile notes

- Large tap targets for sets / complete buttons
- Safe-area padding for Samsung gesture navigation
- Numeric keyboards for kg / reps / timed sets
- Offline shell caching after first visit (service worker in production)

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Dexie (IndexedDB)
- Recharts + PWA manifest / service worker
