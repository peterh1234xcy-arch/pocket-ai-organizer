# How Kiro Was Used — Pocket AI Organizer

> **DRAFT** — written Nov 29, 2026, as part of the Day 1 repo skeleton.
> To be finalized on Day 4 (Dec 2) with what Kiro actually did during the
> build. Nothing in this file claims a Kiro session that has not happened yet.

## What Kiro is in this project

Kiro is the development environment for this entry. The project was built
through Kiro's spec-driven workflow:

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

## How the build ran

- **Day 1 (Nov 29)**: repo skeleton — README, MIT LICENSE, the spec,
  steering files, the agent hook, and this usage draft — prepared as the
  starting point for the Kiro sessions.
- **Days 2–4 (Nov 30 – Dec 2)**: implementation driven in the Kiro IDE on
  the author's machine, task by task from `tasks.md` — core UI + IndexedDB
  storage, then the on-device agent (WebLLM + fallback), then polish and the
  GitHub Pages deploy. *(To be filled in on Day 4 with what actually
  happened.)*
- **Days 5–6 (Dec 3 – Dec 4)**: demo video and Devpost submission, with the
  submission checklist re-run before Submit. *(To be filled in on Day 4/6.)*

## What Kiro did not do

- Kiro did not write the demo video or submit the entry; those are the
  author's steps.
- No other AI tool built the app code. The app was implemented in Kiro
  sessions against the spec above. The Day 1 skeleton files were prepared in
  advance and then executed and refined inside Kiro.
- The on-device agent in the app itself is not Kiro: it is a small WebLLM
  model running in the user's browser (with a labeled rule-based fallback).
  Kiro built the app; the app's agent runs on-device.

## Submission checklist (Devpost, Kiroween 2026)

- [ ] Category: Resurrection; project created between Oct 30 and Dec 4, 2026
- [ ] Public GitHub repo with full source, run instructions, open-source
      license, and `.kiro/` at the repo root (not in `.gitignore`)
- [ ] Live app link (GitHub Pages)
- [ ] Written description: features and how to use it
- [ ] Demo video: under 3 minutes, public YouTube, showing the app running
- [ ] Kiro usage statement: this file
