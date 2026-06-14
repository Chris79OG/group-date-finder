# Group Date Finder - Product Notes

## Public Positioning

Group Date Finder is a tiny WhatsApp-friendly date finder for real-life groups.

The core insight: most families, friend groups, clubs, and class reunions already coordinate in chat. Asking everyone to install or learn another planning app is often the failure point. This app keeps the group chat as the social layer and adds only the smallest useful tool around it.

## Built

- clean public version of the private prototype
- generic app name and metadata
- `/g/:groupId` group links
- slot-based voting without accounts
- shared storage namespace `group-date-finder:*`
- local fallback through `localStorage`
- WhatsApp/share/clipboard text
- `.ics` download for the strongest date
- README with German and English story
- Agent-native `AGENTS.md`
- MIT license prepared for GitHub publication

## Deliberately Excluded From Public Repo

- private group names
- private participant names
- chat screenshots
- WhatsApp exports
- private class/group media
- Vercel project binding
- `.env.local`
- Redis tokens

## Product Philosophy

- one link beats another app
- chat stays the social layer
- the app only handles structured availability
- no account before value
- no manual before first success
- honest privacy boundaries
- small enough to understand, useful enough to share

## Next Good Steps

1. Final visual review on desktop and mobile.
2. Confirm public repo name and visibility.
3. Initialize Git, commit, and push.
4. Add screenshots or a short demo GIF if desired.
5. Optional: add German/English UI toggle.
