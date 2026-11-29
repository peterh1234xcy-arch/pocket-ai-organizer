# Design — Pocket AI Organizer

## Overview

Pocket AI Organizer is a static single-page web app. No framework, no
bundler, no build step, no server. Three files carry the app: `index.html`
(shell), `style.css` (Palm-style UI), `app.js` (UI + store wiring), plus
`agent.js` (on-device agent: WebLLM with a rule-based fallback). Data lives
in IndexedDB. The app is served from GitHub Pages.

This design serves Requirements 1–9 in `requirements.md`. Where a decision
is a trade-off made for the 6-day deadline, it is marked as such.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│ index.html — three-column shell, briefing panel         │
├──────────────┬───────────────┬──────────────────────────┤
│ UI (app.js)  │ Store         │ Agent (agent.js)         │
│ - render     │ - IndexedDB   │ - WebLLM engine (lazy)   │
│ - tabs/input │   wrapper     │ - rule-based extractor   │
│ - events     │ - notes/tasks │ - briefing composer      │
│              │   /events     │ - honest labeling        │
└──────────────┴───────────────┴──────────────────────────┘
```

- **UI layer (`app.js`)**: renders the three columns, handles input, and
  calls the store. It never touches IndexedDB directly.
- **Store layer (`app.js`, `createStore()`)**: a small promise-based wrapper
  around IndexedDB, one database (`pocket-ai-organizer`, version 1), three
  object stores (`notes`, `tasks`, `events`), each keyed by `id`.
- **Agent layer (`agent.js`)**: exposes two functions, `extractTasks(note)`
  and `composeBriefing(today)`. Each tries the on-device model first and
  falls back to deterministic rules, always reporting which path was used.

## Components

### UI shell (`index.html`)

- Header: app title + "Today's briefing" button + model status indicator.
- Three `<section>` columns: Notes, Tasks, Schedule. Each column has an
  add-form and a list.
- Briefing panel: renders the briefing text plus its source label
  ("On-device model" or "Rule-based summary — on-device model not loaded").
- Below 720px the columns stack vertically (Requirement 1.2).

### Store

- `notes`: `{ id, title, body, createdAt, updatedAt }`
- `tasks`: `{ id, title, done, dueDate | null, sourceNoteId | null,
  createdAt }`
- `events`: `{ id, title, date, time | null, createdAt }`
- `id`: `crypto.randomUUID()`; dates stored as ISO strings.
- Deletes are hard deletes. Deleting a note keeps already-extracted tasks
  (Requirement 3.3); extracted tasks keep their `sourceNoteId` as provenance
  even if the note is gone.

### Agent

- **Model**: `@mlc-ai/web-llm`, model `Llama-3.2-1B-Instruct-q4f16_1-MLC`.
  Loaded lazily on the first briefing/extraction request, never at page load,
  so the app stays instant when the model is not wanted.
- **Model caching**: WebLLM caches weights in the browser cache; repeat
  visits do not re-download.
- **Extraction (model path)**: prompt the model with the note body and ask
  for a JSON array of `{ title, dueDate? }`. Parse strictly; on parse failure,
  fall back to rules for that note.
- **Extraction (rule path)**: lines starting with `- [ ]`, `-`, `TODO:`,
  or containing a date + verb phrase become candidate tasks; identical
  (title, sourceNoteId) pairs are de-duplicated (Requirement 6.4).
- **Briefing (model path)**: prompt with today's tasks and events, ask for a
  short plain-language summary.
- **Briefing (rule path)**: deterministic template — overdue tasks, today's
  tasks, today's events, counts.
- **Honest labeling**: every agent output carries a `source` field
  (`"model"` or `"rules"`) and the UI renders the label next to the output.
  The model path never claims to have run when it has not (Requirement 7.2,
  7.3).
- **Privacy**: agent functions receive only the text they need; no network
  request is made for inference. The only network traffic is the one-time
  model-weight download from Hugging Face.

## Data flow

1. User input → UI validates → store writes to IndexedDB → UI re-renders
   from the store (single source of truth).
2. "Extract tasks" → UI reads the note → `agent.extractTasks` (model or
   rules) → new tasks written with `sourceNoteId` → Tasks column re-renders.
3. "Today's briefing" → UI reads today's tasks + events → `agent.composeBriefing`
   → panel renders text + source label.

## Error handling

- IndexedDB unavailable (e.g. private mode): show a banner, keep the UI
  usable in memory for the session, and do not crash.
- Model download fails or `file://` origin blocks it: briefing/extraction
  use the rule-based path and label the output accordingly; the status
  indicator says "model unavailable".
- Model returns unparseable JSON: fall back to rules for that call only.

## Testing strategy (manual, fits the deadline)

- Fresh-load checklist: add/edit/delete one item per column, reload, verify
  persistence.
- Offline checklist: load once online, go offline, reload, verify all data
  and all CRUD still work.
- Agent checklist: extract from a note with 2 action items (expect 2 tasks,
  no duplicates on re-run); briefing with the model unloaded (expect the
  rule-based label); briefing after model load (expect the model label).
- Demo checklist: the exact taps used in the under-3-minute video, run
  end-to-end before recording.

## Open decisions (to confirm in Kiro, Day 2)

- Exact WebLLM model id and quantization (candidate:
  `Llama-3.2-1B-Instruct-q4f16_1-MLC`; confirm availability on first load).
- Whether to load WebLLM from CDN or vendor it locally for fully offline
  first load. Default: CDN import; the app itself stays offline-capable.
