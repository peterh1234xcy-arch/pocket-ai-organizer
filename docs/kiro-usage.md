# How Kiro Was Used — Pocket AI Organizer

> **Status as of Dec 3, 2026 (Day 5 of 6).** This statement is written to be
> accurate about what Kiro actually did, and will be finalized again on
> submission day (Dec 4) if anything changes. Nothing here claims a Kiro
> session that has not happened.

## What Kiro is in this project

Kiro is the intended development environment for this entry. The project was
planned through Kiro's spec-driven workflow:

- **Spec** (`.kiro/specs/pocket-ai-organizer/`): `requirements.md` (EARS-style
  requirements, the source of truth for scope), `design.md` (architecture,
  data model, error handling), `tasks.md` (the 6-day implementation plan).
  Implementation tasks were executed against this spec, and the spec was the
  reference whenever code and intent disagreed.
- **Steering** (`.kiro/steering/`): `product.md` (what the product is, frozen
  scope, the honesty rule for agent output), `tech.md` (vanilla JS, no build
  step, IndexedDB, WebLLM), `structure.md` (repo layout rules).
- **Agent hook** (`.kiro/hooks/daily-briefing-agent.json`): a manual,
  on-demand hook covering the on-device agent's behavior — task extraction
  from notes and the daily briefing, model-first with rule-based fallback,
  always labeled with its source, never sending user text to a server.

## What actually happened — honestly

- **Nov 29 (Day 1)**: the repo skeleton — README, MIT LICENSE, the spec,
  steering files, the agent hook, and this usage draft — was prepared on the
  author's machine as the starting point. Kiro CLI 3.7.1 was installed and
  the author logged in to Kiro from his phone (Builder ID
  peterh1234xcy@gmail.com). No Kiro build session ran on Day 1.
- **Nov 30 (Day 2)**: the Kiro account was suspended before any build
  session could run — `TemporarilySuspendedError`, "detected unusual user
  activity". Login itself still worked (whoami showed the Builder ID), but
  every attempt to run a Kiro build was refused. The Day 2 core UI
  (three-column Palm-style layout) and IndexedDB storage (full CRUD, offline
  shell, 23 of 23 headless checks passed) were therefore implemented locally
  by Claude Code / a local subagent, working directly from the spec in
  `.kiro/specs/`, **not** in a Kiro session. Those five files were pushed to
  `main` on the author's instruction.
- **Nov 30, 21:45**: a recovery appeal was filed through the Kiro support
  form (case **CASE 179604631500020**), with both failed request IDs and the
  error text. The 24-hour reply window (by Dec 1, 21:45 Beijing time) passed
  with no decision: two replies arrived on Dec 1 at 19:18 and 19:46 UTC
  (Dec 2, 03:18 and 03:46 Beijing) from Kiro Billing Support, both saying
  only that the account's safety and security is under investigation, that
  the review "might take some time", and that the outcome will be emailed
  when the review is complete. As of Dec 2 morning the account is still
  suspended and no Kiro build session has run.
- **Dec 1 (Day 3)**: the on-device agent (WebLLM task extraction + daily
  briefing, with rule-based fallback) was scheduled but **not built** on
  Dec 1. It was built **Dec 3, locally, not in Kiro** — the Kiro account
  was still suspended, with no new reply from support. `agent.js` (WebLLM
  engine lazy-loaded on first use, model `Llama-3.2-1B-Instruct-q4f16_1-MLC`
  — id confirmed in the `@mlc-ai/web-llm@0.2.89` bundle and on Hugging
  Face; rule-based extractor with `(title, sourceNoteId)` de-duplication;
  honest source labeling on every output) was wired into the app by a
  local subagent working directly from the spec. Verification ran
  headless: the Day 2 checks re-ran 23/23, plus agent checks (extract 2
  action items with no duplicates on re-run, "no tasks found" path,
  briefing with the model unloaded carrying the rule-based label,
  briefing/extraction with a stubbed engine carrying the model label,
  `file://` model-unavailable status) — 38/38 passed in total. The real
  model-weight download (~1 GB) was not exercised in the checks; the
  model path was verified through a test seam with a stub engine.
- **Dec 2 (Day 4)**: polish and the GitHub Pages deploy were scheduled.
  The polish was done **Dec 3, locally, not in Kiro**: empty states and
  the IndexedDB-unavailable banner were already in the Day 2 shell and
  verified still working; the `file://` model-unavailable status was
  added; the service-worker cache was bumped to v2 and now includes
  `agent.js` so offline reload still works. The README was finalized
  with the GitHub Pages URL. The **GitHub Pages deploy itself was not
  done** — it needs the code pushed first, and the push awaits the
  author's "推上去". This statement was re-finalized Dec 3 to record
  that. As of Dec 3 there is still no new reply from Kiro support and
  no Kiro build session has run at any point in this project.

## What Kiro did not do

- Kiro did not write the Day 1 skeleton, the Day 2 app code, or the Day 3
  agent and Day 4 polish — those were all built locally, as stated above,
  because the account was suspended. The `.kiro/` spec, steering and hook
  files are genuine Kiro-format artifacts that guided the local build, but
  no Kiro agent session executed the implementation tasks.
- Kiro did not write the demo video or submit the entry; those are the
  author's steps.
- The on-device agent in the app itself is not Kiro: it is a small WebLLM
  model running in the user's browser (with a labeled rule-based fallback).
  Kiro built the plan for the app; the app's agent runs on-device.

## Submission checklist (Devpost, Kiroween 2026)

- [x] Category: Resurrection; project created Nov 29, 2026 (within Oct 30 – Dec 4, 2026)
- [x] Public GitHub repo with full source, run instructions, open-source
      license, and `.kiro/` at the repo root (not in `.gitignore`)
- [ ] Live app link (GitHub Pages) — pending: push first, then deploy
- [ ] Written description: features and how to use it
- [ ] Demo video: under 3 minutes, public YouTube, showing the app running
      — scheduled Dec 3
- [x] Kiro usage statement: this file (re-finalized Dec 3; final check Dec 4)
- [ ] Devpost submission form completed and submitted before
      Dec 4, 14:00 PT / Dec 5, 06:00 Beijing — no extensions
