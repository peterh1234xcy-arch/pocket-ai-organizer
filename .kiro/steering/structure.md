# Structure — Pocket AI Organizer

## Repository layout

```
pocket-ai-organizer/
├── index.html                  # app shell (Day 2)
├── app.js                      # UI + IndexedDB store (Day 2)
├── style.css                   # Palm-style UI (Day 2)
├── agent.js                    # WebLLM + rule-based fallback (Day 3)
├── README.md                   # project intro, run instructions, scope
├── LICENSE                     # MIT
├── .gitignore                  # never ignores .kiro/
├── .kiro/
│   ├── specs/
│   │   └── pocket-ai-organizer/
│   │       ├── requirements.md # EARS requirements (source of truth)
│   │       ├── design.md       # architecture, data model, error handling
│   │       └── tasks.md        # 6-day implementation plan
│   ├── steering/
│   │   ├── product.md          # what the product is, scope, honesty rule
│   │   ├── tech.md             # stack and conventions
│   │   └── structure.md        # this file
│   └── hooks/
│       └── daily-briefing-agent.json   # on-device agent hook
└── docs/
    └── kiro-usage.md           # how Kiro was used (draft until Day 4)
```

## Rules

- The spec (`requirements.md`) is the source of truth for scope. If code
  and spec disagree, the spec wins unless the spec is updated in the same
  change.
- `.kiro/` is part of the submission and must be committed to the repo root.
  It must never appear in `.gitignore`.
- `docs/` holds submission-facing writing (Kiro usage statement). App code
  never imports from `docs/`.
- New files go in the location this layout names. Do not invent new top-level
  directories without updating this file.
