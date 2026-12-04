# Tasks — Pocket AI Organizer

Six-day plan, Nov 29 – Dec 4, 2026. Day 1 (skeleton) is done; the rest runs
in Kiro on the author's machine. Each task references its requirements.

## Day 1 — Sun Nov 29: repo skeleton (done)

- [x] Create repo skeleton: README, MIT LICENSE, .gitignore (never ignores
      `.kiro/`)
- [x] Write Kiro spec: requirements, design, tasks
      _Requirements: 1–9 (spec scope)_
- [x] Write steering files: product, tech, structure
- [x] Write agent hook config for task extraction + daily briefing
- [x] Draft `docs/kiro-usage.md`
- [x] Confirm GitHub repo name (`pocket-ai-organizer` suggested)
- [x] Create the public GitHub repo (author's machine, new repo, 2026-10-30
      to 2026-12-04 window)

## Day 2 — Mon Nov 30: core UI + local storage

- [x] `index.html`: three-column shell, add-forms, briefing panel, model
      status indicator
      _Requirements: 1.1, 1.2, 1.3_
- [x] `style.css`: Palm-style UI, responsive stacking below 720px
      _Requirements: 1.2_
- [x] `app.js` store: IndexedDB wrapper, `notes` / `tasks` / `events`
      object stores, CRUD for all three
      _Requirements: 2.1, 2.2, 2.3_
- [x] Notes CRUD in the UI (add / edit / delete, updatedAt handling)
      _Requirements: 3.1, 3.2, 3.3_
- [x] Tasks CRUD in the UI (add / toggle done / delete; incomplete first,
      ordered by due date)
      _Requirements: 4.1, 4.2, 4.3_
- [x] Schedule CRUD in the UI (add / delete; ordered by date then time,
      today highlighted)
      _Requirements: 5.1, 5.2, 5.3_
- [x] Fresh-load persistence check: add one item per column, reload, verify
- [x] Offline check: load once online, go offline, reload, verify CRUD works

## Day 3 — Tue Dec 1: on-device agent (built Dec 3, locally — Kiro still suspended)

- [x] `agent.js`: WebLLM engine, lazy load on first use, model
      `Llama-3.2-1B-Instruct-q4f16_1-MLC` (id confirmed in the
      `@mlc-ai/web-llm@0.2.89` bundle and on Hugging Face, Dec 3)
      _Requirements: 7.2_
- [x] `agent.js`: rule-based task extractor (checkbox lines, `TODO:`,
      dated phrases) with de-duplication on `(title, sourceNoteId)`
      _Requirements: 6.1, 6.2, 6.3, 6.4_
- [x] "Extract tasks" button per note, wired to model-first with rule
      fallback on parse failure
      _Requirements: 6.1, 6.2, 6.3, 6.4_
- [x] "Today's briefing" button: overdue + today's tasks and today's
      events, model-first with rule fallback
      _Requirements: 7.1, 7.2, 7.3_
- [x] Source labeling on every agent output ("On-device model" /
      "Rule-based summary — on-device model not loaded")
      _Requirements: 7.2, 7.3_
- [x] Agent checks: extract 2 action items (expect 2 tasks, no duplicates
      on re-run); briefing unloaded (rule label); briefing loaded
      (model label) — run headless Dec 3, 38/38 passed (23 Day 2 re-run
      + agent checks); model path verified via a stub-engine test seam,
      real weight download not exercised in checks

## Day 4 — Wed Dec 2: polish + deploy (polish done Dec 3, locally; deploy pending push)

- [x] Polish pass: empty states, error banner when IndexedDB is
      unavailable, model-unavailable status on `file://`
      _Requirements: 2.3, 9.2_
- [ ] Deploy to GitHub Pages; verify the public link loads and runs
      (NOT done — needs the push first; deploy after the author says
      "推上去")
      _Requirements: 9.1_
- [x] Finalize README (live demo link, demo video link placeholder)
- [x] Finalize `docs/kiro-usage.md` with what Kiro actually did
- [x] Confirm the repo root contains `.kiro/` and it is not in
      `.gitignore`

## Day 5 — Thu Dec 3: demo video + Devpost draft

- [ ] Record the demo video (< 3 minutes, public YouTube): add a note,
      extract tasks, generate the briefing, show the schedule
- [ ] Fill in the Devpost draft: Resurrection category, repo link, live
      link, video link, description, Kiro usage statement
- [ ] Run the submission checklist in `docs/kiro-usage.md` once, top
      to bottom

## Day 6 — Fri Dec 4: review + submit

- [ ] Morning review: full checklist re-run, one fresh-load + offline pass
- [ ] Press Submit on Devpost before 06:00 Beijing, Dec 5
      (14:00 PT, Dec 4). A draft without Submit does not count.
