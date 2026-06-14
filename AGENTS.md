# Agent Instructions - Group Date Finder

## Mission

You are working on Group Date Finder, a tiny WhatsApp-friendly date finder for real-life groups.

The product exists because most people already coordinate in group chats and often resist moving into another app. The app should meet users where they already are: share one link, tap availability, copy the result back into WhatsApp or another chat.

## Product Principles

- Keep it small, useful, and non-bureaucratic.
- No account should be required before value is visible.
- Preserve WhatsApp/share-first behavior.
- Keep the UI understandable for non-technical users.
- Prefer clear group coordination over feature bloat.
- Do not add private group data to the public repository.
- Do not turn this into a heavy calendar system.

## Privacy And Public-Surface Rules

Never commit:

- private names from a real group
- WhatsApp exports
- chat screenshots
- private photos or videos
- `.env.local`
- Redis tokens
- Vercel project metadata
- generated `dist`
- `node_modules`

The public repo may describe the origin story in abstract terms only.

## Architecture

- `src/App.jsx` contains the main React UI.
- `src/data.js` contains default slots, responses, and initial state.
- `src/calendarUtils.js` contains date generation, scoring, share text, and ICS export.
- `src/storage.js` chooses shared API storage or local fallback.
- `api/state.js` is the Vercel serverless Upstash Redis adapter.
- `.env.example` documents required environment variables.

## Setup

```powershell
npm install
npm run dev
```

Open:

```text
http://127.0.0.1:5173/g/demo-group
```

## Verification

Run before claiming completion:

```powershell
npm test
npm run build
```

For UI changes, also inspect a desktop and mobile viewport.

## Safe Changes

Good changes:

- clearer onboarding text
- better mobile tap targets
- better date scoring explanation
- better local/shared storage errors
- German/English UI toggle
- provider adapters for simple KV storage
- documentation that helps users deploy their own instance

Risky changes:

- authentication
- account systems
- complex admin roles
- collecting personal data
- calendar write integrations
- exposing private group names as defaults
- hiding shared-storage failures

## Done Criteria

A change is done only when:

- tests pass
- production build passes
- no private markers are introduced
- README/AGENTS remain accurate
- the app still works as a one-link group-chat helper
