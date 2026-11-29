# Tech — Pocket AI Organizer

## Stack

- **Language**: vanilla JavaScript (ES modules), HTML, CSS. No framework.
- **Build**: none. No bundler, no install step, no server-side code. The app
  runs from any static host or directly from the file system.
- **Storage**: IndexedDB, one database (`pocket-ai-organizer`, version 1),
  three object stores: `notes`, `tasks`, `events`.
- **On-device model**: `@mlc-ai/web-llm`, model
  `Llama-3.2-1B-Instruct-q4f16_1-MLC` (confirm the model id on first load,
  Day 3). Loaded lazily on first agent use, cached by the browser after.
- **Hosting**: GitHub Pages (static).

## Conventions

- Keep the app dependency-free at runtime except for the WebLLM import and
  the one-time model-weight download. If a dependency would need a build
  step, do not add it.
- All persistence goes through the store wrapper in `app.js`; the UI never
  touches IndexedDB directly.
- All agent behavior goes through `agent.js`; the UI never calls WebLLM
  directly.
- Dates are ISO strings (`YYYY-MM-DD` for due dates and event dates,
  full ISO timestamps for `createdAt` / `updatedAt`).
- IDs are `crypto.randomUUID()`.
- Every agent output carries a `source` field (`"model"` or `"rules"`) and
  the UI renders the matching label. Never render agent output without its
  label.
- No network request for inference. The only network traffic is the
  one-time model-weight download from Hugging Face.

## File layout

- `index.html` — app shell only (structure + mount points).
- `style.css` — all styling, Palm-style, responsive stacking below 720px.
- `app.js` — UI rendering, input handling, IndexedDB store wrapper.
- `agent.js` — WebLLM engine, rule-based extractor, briefing composer.
