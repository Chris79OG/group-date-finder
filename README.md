# Group Date Finder

One tiny link for one messy group chat.

Group Date Finder helps families, friend groups, clubs, small teams, class reunions, and WhatsApp-heavy communities find a shared date without forcing everyone into another app.

## Why This Exists

Most people do not want a new planning system. They already live in WhatsApp, Signal, iMessage, Telegram, or a similar chat. In Germany especially, WhatsApp is often the real coordination layer for families, school friends, clubs, and everyday groups. The hard part is not building another calendar. The hard part is making coordination work where people already are.

This app keeps that reality:

- share one group link in WhatsApp or any chat
- no account
- no onboarding ceremony
- each person chooses a slot
- each person taps dates: yes, maybe, no
- the app ranks the strongest dates
- the current result can be copied back into the group chat
- optional `.ics` export for the current best date

The original prototype was built for a private group that did not need another app, just a simple way to turn scattered chat replies into a clear decision. This repository is the clean public version: no private names, no screenshots, no chat exports, no private media.

## Was Ist Das?

Group Date Finder ist eine kleine Terminfindungs-App fuer Gruppen, die sowieso schon in WhatsApp oder anderen Chats organisiert sind.

Die Idee ist bewusst simpel:

- Link in die Gruppe schicken
- Namen oder Steckplatz waehlen
- passende Tage antippen
- beste Termine automatisch sehen
- Ergebnis wieder in WhatsApp teilen

Kein Account. Keine E-Mail-Einladung. Keine Kalender-Freigaben. Kein schweres Tool fuer ein leichtes Alltagsproblem.

## Features

- route-based group links under `/g/:groupId`
- anonymous slot-based voting
- `Dabei`, `Vielleicht`, `Geht nicht`, or still open
- ranked best-date analysis
- mobile-friendly month grid
- WhatsApp-friendly share text via Web Share API or clipboard
- `.ics` download for the current best proposal
- shared serverless storage through Upstash Redis on Vercel
- honest local fallback through `localStorage` when shared storage is not configured
- public-safe codebase with no private group data
- agent-native project instructions in `AGENTS.md`

## Tech Stack

- Vite
- React
- lucide-react
- Vitest
- Vercel Serverless Function at `/api/state`
- optional Upstash Redis REST API

## Local Setup

```powershell
npm install
npm run dev
```

Open a group page:

```text
http://127.0.0.1:5173/g/demo-group
```

Without Upstash configuration, the app uses `localStorage`. That is good for local design checks and demos, but not enough for a real shared group across multiple devices.

## Environment Variables

Copy `.env.example` to `.env.local` for local testing.

```text
VITE_DEFAULT_GROUP_ID=demo-group
VITE_GROUP_PEOPLE=
KV_REST_API_URL=
KV_REST_API_TOKEN=
```

The API also accepts the common Upstash/Vercel names:

```text
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

`VITE_GROUP_PEOPLE` is optional and should only be used for private deployments or local demos. Do not commit real private names into this repository.

Example:

```text
VITE_GROUP_PEOPLE=Alex,Sam,Robin,Jamie
```

## Vercel + Upstash

1. Create a Vercel project.
2. Create an Upstash Redis database.
3. Add the REST URL and REST token as Vercel environment variables.
4. Deploy.
5. Share a group link, for example:

```text
https://your-domain.example/g/family-summer
```

State is stored under namespaced keys:

```text
group-date-finder:<groupId>
```

## Privacy Model

The app is intentionally minimal:

- no account system
- no email addresses
- no calendar write permissions
- no required personal profile data
- no private participant names in the public codebase
- no WhatsApp export, chat screenshot, or private media in the repository
- anyone who knows a group link can view and change that group state

For public or production use, the operator is responsible for the appropriate legal pages, privacy notice, imprint/provider information, deletion/contact path, and hosting-specific disclosures.

## Agent-Native Notes

This repository is meant to be easy for AI coding agents to understand and hand to their users.

Start with:

1. `AGENTS.md`
2. `README.md`
3. `src/data.js`
4. `src/calendarUtils.js`
5. `api/state.js`

Agents should preserve the core product philosophy: tiny, practical, WhatsApp-friendly, privacy-minimal, and understandable to non-technical users.

## Tests And Build

```powershell
npm test
npm run build
```

## Roadmap Ideas

- create groups in the browser
- editable group names and participant labels
- multiple date questions per group
- optional admin link for title, location, and date range
- delete/reset group state
- better conflict handling for fast parallel updates
- adapters for other serverless KV providers
- language toggle for German and English UI

## License

MIT. See `LICENSE`.
