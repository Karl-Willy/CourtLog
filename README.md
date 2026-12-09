# CourtLog

A small, mobile-friendly padel journal. Log a drill, track on-target shots, and keep the technique cue you want to remember next time.

**Try it:** the app opens on fictional Smash data. Switch to another skill, then record your own session with 20 attempts and 12 on target. The view switches to **My sessions** and shows 60% if it is your first entry. Choose **Edit** in Session history to fix the counts or update your technique cue. Choose **Cancel edit** to leave it unchanged. The fictional examples are read-only.

![CourtLog showing fictional smash practice and the drill entry form](courtlog.webp)

## Run locally

No installation, build step, or account is needed. In the repository folder, start a local static server:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. ES modules require a local server rather than opening `index.html` from the filesystem.

## What it demonstrates

- Responsive layout, semantic controls, visible focus states, and accessible chart alternatives.
- Form constraints, local browser persistence, and separate demonstration and personal views.
- Pure calculation functions separated from DOM rendering. Overall accuracy is the total number on target divided by total attempts, rather than a mean of session percentages.
- Personal notes stay in this browser's local storage and are rendered as plain text. There is no server, sync or analytics.

## Tests

```sh
node --test model.test.mjs
```
