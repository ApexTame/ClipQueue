# Clip Queue

Watch clips and VODs from Twitch, Kick, YouTube, and Streamable in one queue — added manually or collected live from public Twitch and Kick chat.

## Features

- **Multi-platform playback** — Twitch clips & VODs, Kick clips & VODs, YouTube videos/Shorts/clips, and Streamable.
- **Live chat collection** — Connects anonymously to public Twitch and Kick chat (no sign-in required) with upvote sorting, moderator commands, and automatic removal on message delete or ban.
- **Customizable UI** — Classic, Spotlight, and Pop-out layouts, dark/light themes, custom accent colors, autoplay countdown, and watch history saved locally in your browser.

## Getting Started

Requires Node 24+.

```sh
npm ci
npm run dev
```

Open the local URL from Vite, paste a link in **Queue**, or add Twitch/Kick channels in **Settings → General** and switch submissions to **Open**.

## Scripts

- `npm run dev` — Start Vite and the local media API routes
- `npm run check` — Run ESLint, Prettier, TypeScript, and unit tests
- `npm run test:ui` — Build and run Playwright browser tests
- `npm run build` — Build for production (`npm run preview` to preview locally)

## Deployment

Deploy directly to Vercel, or serve `dist/` with the Node handlers at `/api/kick` and `/api/media` and SPA fallback to `index.html`.
