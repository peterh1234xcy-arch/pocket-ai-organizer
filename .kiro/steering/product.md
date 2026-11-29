# Product — Pocket AI Organizer

## What this is

Pocket AI Organizer resurrects the PDA as a modern offline AI organizer: a
single-page web app where notes, tasks, and schedule sit side by side, all
data stays on the device, and a small on-device agent turns notes into tasks
and writes a daily briefing. It is the Kiroween 2026 minimal entry,
Resurrection category.

## Who it is for

Anyone who liked the PDA idea — one place for notes, to-dos, and the day's
schedule — but wants it to work offline, without an account, and without
sending their notes to a server.

## Core experience

1. Open the page. Three columns: Notes, Tasks, Schedule.
2. Jot a note. Tap "Extract tasks" and the agent pulls the action items out
   as tasks.
3. Tap "Today's briefing" and get today's to-dos plus today's schedule in
   one short text.

The whole loop takes under a minute. That is the demo video.

## Scope (frozen for the deadline)

In scope:

- Single-page app, three columns, Palm-style UI.
- IndexedDB local-first storage, fully offline.
- On-device agent: task extraction + daily briefing, WebLLM small model
  preferred, rule-based fallback with honest labeling.

Out of scope (do not add, even if easy):

- Accounts, login, multi-device sync.
- Cloud model calls, voice input, calendar import.
- PDA hardware integration, team collaboration.

## Honesty rule (non-negotiable)

The agent never claims the on-device model ran when it did not. Every agent
output is labeled with its source: "On-device model" or "Rule-based summary
— on-device model not loaded". The fallback is a feature, not something to
hide.
