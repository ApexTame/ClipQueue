# Clip Queue

Clip Queue collects links from Twitch and Kick chat or manual submissions and plays them in one queue. It uses React, TypeScript, SCSS, and Vite.

## Product priorities

- **Keep playback stable.** Preserve timestamps, volume, and the active player when chat, metadata, or settings change. Load player libraries on demand.
- **Respect queue ownership.** The host controls playback. Open and Closed govern chat submissions. Preserve moderator permissions, duplicate votes, and history across providers.
- **Keep the interface consistent.** Use Clip Queue’s theme tokens, Lucide controls, and shared selects. Keep controls usable with a keyboard and at narrow widths.

## Common traps

- **Wrong checkout.** Read applicable agent instructions, confirm the checkout and working changes, and verify the running server belongs to this project.
- **Overlapping identities.** Scope users to a platform and message deletions to a room. Keep other viewers’ votes when withdrawing a submission.
- **Stale playback.** Signed media URLs expire. Resolve them at playback and keep them out of IndexedDB. Cancel pending work and release players, sockets, popups, and timers when their owner changes.

## Cover the affected paths

- Exercise manual and chat submissions, limits, duplicate links, moderator commands, removal, and reload.
- Check clips and timestamped VODs, unavailable media, autoplay cancellation, previous and next, and the affected layouts.
- Use controlled chat events for tests. Only send live messages when explicitly authorized.

## Development and verification

| Task                                               | Command                                |
| -------------------------------------------------- | -------------------------------------- |
| Install dependencies                               | `npm ci`                               |
| Start Vite and the media handler                   | `npm run dev`                          |
| Check ESLint, Prettier, TypeScript, and unit tests | `npm run check`                        |
| Run unit tests                                     | `npm test`                             |
| Exercise the production UI in Chrome               | `npm run test:ui`                      |
| Build and preview                                  | `npm run build` then `npm run preview` |

Run the relevant checks after changes. Keep formatting scoped. Review `git diff --check` when working in Git.

## Runtime ownership

- **Platforms.** Keep requests in `src/api/<Platform>/` and response schemas in `src/types/<platform>.ts`. Split operations by purpose, such as `getClip.ts` and `getVideo.ts`. Normalize results before they reach the queue.
- **Server.** `api/media.ts` resolves Kick VODs and YouTube clip boundaries. `api/kick.ts` handles Kick clip metadata and public chat connection details. Validate identifiers and construct provider URLs on the server.
- **State.** `src/store` owns queue transitions. `src/db` owns persistence. Keep chat commands separate from socket protocols.
- **Views.** Compose routes in `src/app/pages`. Keep website controls and feature components in `src/app/components` and shared hooks in `src/composables`. Use `src/assets/style/_tokens.scss` for themes.
- **Player.** Load Video.js on demand for direct media and dispose it on source changes. Keep provider embeds in charge of YouTube playback and Twitch VODs. Check control visibility during playback, pause, buffering, and keyboard use.

## Code conventions

- Use strict types at boundaries, validate unknown input, and infer locals. Avoid `any`, broad casts, and silent lint overrides.
- Import shared code through `~/`. Compose focused components with explicit props. Avoid pass-through wrappers and generic UI schemas.
- Derive values during render, handle actions in event handlers, and use effects for external systems. Keep state updates pure.
- Explain provider quirks and invariants briefly. Remove obsolete code and dependencies.

## Delivery

Keep tokens, private data, and scratch files out of source and logs. Preserve unrelated changes. Use [commit](.agents/skills/commit/SKILL.md) when a commit is requested. Report controlled checks separately from live playback and chat results.
