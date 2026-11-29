# Requirements — Pocket AI Organizer

## Introduction

Pocket AI Organizer resurrects the PDA as a modern offline AI organizer: a
single-page web app with three columns — Notes, Tasks, Schedule — backed by
IndexedDB, with a small on-device agent that extracts tasks from notes and
generates a daily briefing. The app runs entirely in the browser with no
account, no sync, and no server. The on-device agent prefers a small model
running in the browser (WebLLM, Llama-3.2-1B quantized); when the model is
not loaded, it falls back to a local rule-based summary and labels the output
as rule-based.

This is the Kiroween 2026 minimal entry. Scope is frozen: anything not listed
here is out of scope.

## Glossary

- **Note**: a free-text entry with a title and body.
- **Task**: an actionable item, optionally due on a date, optionally extracted
  from a note.
- **Event**: a schedule entry with a date and optional time.
- **Briefing**: the daily summary — today's to-dos plus today's schedule.
- **On-device model**: a quantized small language model executed in the
  browser via WebLLM. No text is sent to any server for inference.
- **Rule-based fallback**: a local, deterministic extractor/summarizer used
  when the on-device model is not loaded. Its output is always labeled
  "Rule-based summary".

## Requirements

### Requirement 1: Three-column single-page UI

**User Story:** As a user, I want notes, tasks, and schedule side by side in
one page, so I can see my whole day the way a PDA showed it.

#### Acceptance Criteria

1. WHEN the app loads, THE SYSTEM SHALL display three columns titled Notes,
   Tasks, and Schedule in a single page with no navigation between views.
2. WHEN the viewport is narrower than 720px, THE SYSTEM SHALL stack the three
   columns vertically in the order Notes, Tasks, Schedule.
3. WHEN the user switches focus between columns, THE SYSTEM SHALL keep all
   three columns' data visible without a page reload.

### Requirement 2: Local-first persistence

**User Story:** As a user, I want everything stored on my device, so the app
works offline and my data never leaves the device.

#### Acceptance Criteria

1. WHEN the user creates, edits, or deletes a note, task, or event, THE
   SYSTEM SHALL persist the change to IndexedDB before confirming it in the UI.
2. WHEN the app loads with no network connection, THE SYSTEM SHALL load all
   existing data from IndexedDB and remain fully usable except model download.
3. WHEN the browser storage is cleared, THE SYSTEM SHALL start empty without
   errors and without attempting to fetch data from any server.

### Requirement 3: Notes

**User Story:** As a user, I want to capture free-text notes, so I can jot
things down like on a PDA.

#### Acceptance Criteria

1. WHEN the user adds a note, THE SYSTEM SHALL store its title, body,
   creation time, and last-update time.
2. WHEN the user edits a note, THE SYSTEM SHALL update the body and the
   last-update time.
3. WHEN the user deletes a note, THE SYSTEM SHALL remove the note and keep
   any tasks already extracted from it.

### Requirement 4: Tasks

**User Story:** As a user, I want a task list with due dates, so I can track
what needs doing.

#### Acceptance Criteria

1. WHEN the user adds a task, THE SYSTEM SHALL store its title, done state,
   optional due date, and optional source note id.
2. WHEN the user toggles a task, THE SYSTEM SHALL flip its done state and
   persist the change.
3. WHEN the user views the Tasks column, THE SYSTEM SHALL show incomplete
   tasks first, ordered by due date (undated last), then completed tasks.

### Requirement 5: Schedule

**User Story:** As a user, I want a simple schedule, so I can see what is
happening on a given day.

#### Acceptance Criteria

1. WHEN the user adds an event, THE SYSTEM SHALL store its title, date, and
   optional time.
2. WHEN the user views the Schedule column, THE SYSTEM SHALL show events
   ordered by date, then time, with today's events highlighted.
3. WHEN the user deletes an event, THE SYSTEM SHALL remove it without
   affecting notes or tasks.

### Requirement 6: Extract tasks from notes

**User Story:** As a user, I want the agent to pull action items out of my
notes, so I do not have to retype them as tasks.

#### Acceptance Criteria

1. WHEN the user triggers "Extract tasks" on a note, THE SYSTEM SHALL
   produce one task per action item found in that note's body.
2. WHEN a task is extracted, THE SYSTEM SHALL record the source note id on
   the task.
3. WHEN no action item is found, THE SYSTEM SHALL report "no tasks found"
   and create nothing.
4. WHEN the user triggers extraction twice on the same unchanged note, THE
   SYSTEM SHALL NOT create duplicate tasks.

### Requirement 7: Daily briefing

**User Story:** As a user, I want a one-tap daily briefing, so I can see
today's to-dos and schedule in one place.

#### Acceptance Criteria

1. WHEN the user taps "Today's briefing", THE SYSTEM SHALL show today's
   incomplete tasks (due today or overdue) and today's events.
2. WHEN the on-device model is loaded, THE SYSTEM SHALL use it to compose
   the briefing text and label the output "On-device model".
3. WHEN the on-device model is not loaded, THE SYSTEM SHALL use the
   rule-based fallback and label the output "Rule-based summary — on-device
   model not loaded".
4. WHEN the briefing is generated, THE SYSTEM SHALL never send note, task,
   or event text to any server.

### Requirement 8: Out of scope

**User Story:** As a builder, I want the scope frozen, so the minimal entry
ships before the deadline.

#### Acceptance Criteria

1. THE SYSTEM SHALL NOT include accounts, login, multi-device sync, cloud
   model calls, voice input, calendar import, PDA hardware integration, or
   team collaboration.
2. THE SYSTEM SHALL NOT require a build step, a bundler, or a server to run.

### Requirement 9: Static hosting

**User Story:** As a user, I want to open the app from a link, so I can use
it without installing anything.

#### Acceptance Criteria

1. WHEN served from any static host (e.g. GitHub Pages), THE SYSTEM SHALL
   load and run with no server-side code.
2. WHEN opened directly from the file system, THE SYSTEM SHALL load and run,
   except that the model download requires an HTTP(S) origin and reports this
   clearly if unavailable.
