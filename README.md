# Pocket AI Organizer

A modern offline AI organizer that resurrects the PDA — a single-page web app
with notes, tasks, and schedule, local-first, with a small on-device agent.
No account, no sync, no server, no cloud model calls.

Built for **Kiroween 2026**, category **Resurrection**.
Live demo: https://peterh1234xcy-arch.github.io/pocket-ai-organizer/
Demo video: _(public YouTube link, under 3 minutes, goes here after Dec 3)_

## What it is

The Palm PDA, brought back as a modern offline AI organizer:

- **Three columns, one page** — Notes, Tasks, Schedule, in a Palm-style interface.
- **Local-first** — all data lives in the browser's IndexedDB. It works fully
  offline. Nothing you type ever leaves the device.
- **On-device agent** — one tap extracts tasks from your notes and generates a
  daily briefing (today's to-dos + schedule). It prefers a small model running
  in the browser via [WebLLM](https://github.com/mlc-ai/web-llm)
  (Llama-3.2-1B, quantized). If the model has not loaded yet, it falls back to
  a local rule-based summary and **says so on screen** — it never pretends the
  on-device model ran when it did not.

## What it is not

- No multi-device sync, no accounts, no login.
- No cloud model calls, no voice input, no calendar import.
- No PDA hardware integration, no team collaboration.

Any of those would have eaten the demo-video time. The scope is deliberately
minimal.

## Run it locally

No build step, no bundler, no install.

```sh
# any static server works; for example:
python3 -m http.server 8000
# then open http://localhost:8000
```

Or open `index.html` directly in a browser. The first "Generate briefing"
click downloads the quantized model weights (about 1 GB, cached by the browser
afterwards); until the model is ready, the briefing uses the rule-based
fallback and labels it as such.

## Data model

| Store    | Fields |
|----------|--------|
| `notes`  | `id`, `title`, `body`, `createdAt`, `updatedAt` |
| `tasks`  | `id`, `title`, `done`, `dueDate`, `sourceNoteId`, `createdAt` |
| `events` | `id`, `title`, `date`, `time`, `createdAt` |

All three stores live in one IndexedDB database (`pocket-ai-organizer`).
Clearing browser data deletes your data — there is no server copy.

## Project structure

```
pocket-ai-organizer/
├── index.html                  # app shell (Day 2)
├── app.js                      # UI + store wiring (Day 2)
├── style.css                   # Palm-style UI (Day 2)
├── agent.js                    # WebLLM + rule-based fallback (Day 3)
├── README.md
├── LICENSE
├── .gitignore                  # never ignores .kiro/
├── .kiro/
│   ├── specs/pocket-ai-organizer/   # requirements / design / tasks
│   ├── steering/                    # product / tech / structure
│   └── hooks/                       # on-device agent hook
└── docs/
    └── kiro-usage.md           # how Kiro was used (draft)
```

## Kiro

This project was planned with [Kiro](https://kiro.dev)'s spec-driven
workflow: the spec (`.kiro/specs/pocket-ai-organizer/`), steering files
(`.kiro/steering/`), and the agent hook (`.kiro/hooks/`) are part of the
repo. The implementation itself was built locally from that spec, because
the Kiro account was suspended before any Kiro build session could run —
see [`docs/kiro-usage.md`](docs/kiro-usage.md) for the honest record.

## License

MIT — see [LICENSE](LICENSE).
