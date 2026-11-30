# Brag Plan: Syllabus Scheduler

## What is this app?
A web app that turns syllabus PDFs into one semester calendar: a local AI model (Ollama, `qwen3.5:4b`) reads each PDF and pulls out the course, grading weights and dated deadlines, which the student reviews, confirms, and then manages on a dashboard, a course editor and a "busy weeks" load view.

## The angle
A calm, confident product walkthrough in the app's own Apple-like look (canvas grey, ink, one blue). The video shows the real app running on real data at every step: login, dashboard, upload → live extraction → review, CRUD, busy weeks. Each screen is the actual product captured from a running instance, not a mock-up. The story is a before/after: *deadlines scattered across five PDFs* → *one calendar that knows which week will hurt*.

## Hook (first 2-3 seconds)
Big ink type on the canvas, counting up: **5 courses. 5 syllabi. 35 deadlines.** A beat later, a quieter line: *…in five different PDFs.* Syllabus-page cards drift in behind with dates highlighted.

## Key moments (the middle)
- **The extraction.** Drop `CSCE4350_syl.pdf` → "Reading CSCE4350_syl.pdf…" → the Review screen fills in: 8 grading weights, a green **Total 100%**, Exam 1 10/09 11:30 AM, Exam 2 12/05 10:30 AM. Badge: *Runs on a local model. Nothing leaves the machine.*
- **CRUD in four beats.** Create a course and a deadline ("Sprint 2 demo", project, 12/03, 2:00 PM, 10%); Read the course with its grading chips; Update by marking "Final paper" complete (strike-through, "1 of N done"); Delete the Sprint 2 deadline.
- **Busy weeks payoff.** The camera finds **Nov 29 – Dec 5 · This week · Peak · 65**, and the chip *CSCE 4350.001 Exam 2* (the syllabus just uploaded) is already in it.

## Outro / punchline
App icon + **Syllabus Scheduler**, then the verbatim tagline *"Upload a syllabus and get your whole semester on one calendar."* Small line: CSCE 3420 · Team 06.

## User flow worth showing
1. Sign in → dashboard calendar with every course color-coded, "This week" stats, "Next 7 days".
2. Upload a syllabus PDF → local model extracts → review/fix → **Confirm & add to calendar**.
3. Manage it: course + deadline CRUD → busy weeks shows the load, including the new course.

## Tone
- Preset: polished
- Creative direction: Apple-keynote product demo by a student team: quiet confidence, real screens, no hype
- Interpretation: long holds on real UI with slow camera moves and precise callouts; titles land and stay still; restrained sound.

## Format: landscape — 1920x1080
## Duration: ~125 s (the person asked for a full demo with voiceover covering problem, solution, walkthrough, CRUD and future work: "take however long you need". This overrides /brag's 15-25 s default.)

## Visual identity (from the project: `frontend-vite/src/styles/index.css`)
- Background: `#f5f5f7` (canvas)
- Surface/card: `#ffffff`, radius 20px, shadow-card
- Text: `#1d1d1f` (ink), secondary `#6e6e73` (ink-2)
- Accent: `#3b66dc` (ignition), accent bg `#ebf0fc`
- Sidebar navy: `#0f172a`
- Signals: green `#1e7b34`/`#eaf6ec`, amber `#9a5b00`/`#fff4e0`, red `#c4261d`/`#fdecea`
- Display + body font: Inter (bundled); mono: JetBrains Mono (bundled)
- Strongest visual element: the month calendar with color-coded deadline chips, and the Review syllabus screen with "Total 100%".

## Source screens (captured from the running app, demo account, throwaway DB)
Login (filled), Dashboard month, Course detail, Add-course form, Course created, Add-deadline form, Deadline added, Before/after mark complete, After delete, Upload, Reading…, Review, Dashboard after confirm, Busy weeks. Only fictional data appears (`demo` / `demo@example.com`, seeded courses). The CSCE 4350 review shows only extracted course facts (code, title, term, weights, exam dates); no instructor names or contact details.

## Share copy (draft)
Five syllabi, one calendar: Syllabus Scheduler reads your syllabus PDFs with a local AI model, pulls out every deadline and grading weight, and shows which weeks will hurt before you're in them.

## Audio direction
- Role: warm bed under narration
- Music: `happy-beats-business-moves-vol-1-by-ende-dot-app.mp3` (120 BPM, 164 s, long enough for the whole film)
- Music treatment: enters at 0, ducked to ~0.13 under the voice; lifts to ~0.3 in the gaps before the reveal and under the outro; fades out over the last 2 s.
- Music cue guidance: narrated film, so the voice is the clock. Preset read (`assets/music/cues/happy-beats-business-moves-vol-1-by-ende-dot-app.music-cues.json`); beats every ~0.5 s. Use the beat grid only for the future-work card sequence (every other beat, holds ≥ 1.2 s each) and lock the outro logo to a beat.
- Audio-reactive treatment: subtle; the hero glow behind the app icon (reveal + outro) breathes with music RMS. No waveform visuals.
- SFX posture: sparse, motion-matched. Clicks only on visible simulated clicks (sign in, upload drop, confirm, checkbox, delete); soft card/drop sounds on card arrivals; one warm impact on the solution reveal and one on the outro.
- Restraint rule: no whooshes on every cut, nothing over the voice louder than the voice, no chimes.

## Voiceover script
Kokoro, voice `af_heart` (product demo). One clip per scene; scene lengths flex to the generated audio.

1. Every semester starts the same way. Five courses, five syllabi, and dozens of deadlines, each one buried somewhere in a PDF.
2. The dates are all there, but they're scattered across different documents, formats and pages. You usually find out that two big deadlines land in the same week when you're already in it.
3. Syllabus Scheduler fixes that. Upload a syllabus, and get your whole semester on one calendar.
4. Sign in, and every deadline is in one place.
5. The dashboard puts every course on a single calendar, color coded, with finished work crossed off. On the right: what's due this week, and the next seven days in order.
6. Here's the core feature. Drop in a syllabus PDF. A local AI model, running on Ollama, reads it and pulls out the course, every grading weight, and every dated exam and assignment. Nothing leaves your machine.
7. You review what it found, fix anything that's off, and confirm. The new course lands on the calendar.
8. Everything stays editable. Create a course. Add a deadline with a date, time and weight. Open any course to see its grading breakdown. Mark work complete, or delete what you don't need.
9. Busy weeks adds up the grade weight due each week and flags the three heaviest, so crunch time shows up before it arrives. The exam we just uploaded is already counted.
10. Under the hood: a React and Vite frontend, an Express API with token sign-in, SQLite storage, and a local model for extraction.
11. What's next. Scale past one machine with Postgres and a queue for extraction jobs. A cloud extraction API for students without a GPU. Separate workspaces for each semester or study group. Assignments pulled straight from UNT's Canvas, with UNT sign-in. And a cleaner system design, with extraction as its own service.
12. Syllabus Scheduler. Every deadline, one calendar.

## Storyboard
(Durations are targets; final lengths follow each scene's voice clip plus ~0.5 s lead and ~0.8 s tail.)

### Scene 1: Hook (~8 s)
Canvas ground. "5 courses." / "5 syllabi." / "35 deadlines." land one per line (numbers count up), ink, Inter 800. Behind them, five syllabus-page cards (white, hairline rules) drift in with dates marked in signal colors: "Midterm exam · Oct 21", "Final paper · Nov 30", "Lab 10 · Dec 2" (seed data). Last line in ink-2: "…in five different PDFs."
Sequential/interaction: yes. Three lines arrive one by one (hold the full set ≥ 2 s).
Audio intent: curious, light. Audio-coupled idea: soft drop on each card. Transition mood: soft → 2

### Scene 2: Problem (~11 s)
The PDF cards spread out; deadline chips lift off each page and fall onto a single week strip "Nov 29 – Dec 5", stacking up until the strip turns amber/red. Title: "Scattered dates. Surprise crunch weeks."
Sequential/interaction: chips land one by one (accent first/last only). Audio intent: building tension, kept polite. Transition mood: the week strip becomes the app's blue icon → 3

### Scene 3: Solution reveal (~7 s)
Blue rounded app icon (calendar glyph, as in the sidebar) scales in with a soft glow; "Syllabus Scheduler" in ink; tagline verbatim: "Upload a syllabus and get your whole semester on one calendar."
Audio: one warm impact on the icon landing; glow breathes with music. Transition: the icon carries into the browser window → 4

### Scene 4: Sign in (~5 s)
Browser-window frame (white, radius 20, shadow-float) on canvas showing the filled login screen; cursor clicks **Sign in**. Kicker: "Sign in to see every deadline in one place." (verbatim)
Sequential/interaction: simulated click. Audio: click on press. Transition: match cut on the click into the dashboard → 5

### Scene 5: Dashboard (~12 s)
Real dashboard (November 2026 month view). Camera punches into the calendar (struck-through finished work, color dots), then glides right to "3 Due this week · 0 Done · 5 Still open" and "Next 7 days". Callout labels: "Every course, one calendar" → "This week at a glance".
Audio: quiet. Transition: cursor hits **Upload syllabus** → 6

### Scene 6: Upload → local extraction (~16 s)
Upload screen → file drop (`CSCE4350_syl.pdf`) → "Reading CSCE4350_syl.pdf…" → Review screen. Punch-in on **Grading weights · Total 100%**, then on the Deadlines rows (Exam 1 10/09/2026 11:30 AM · 20; Exam 2 12/05/2026 10:30 AM · 22). Badge pinned bottom-left: "Local model · qwen3.5:4b on Ollama". Second line: "No API key. The PDF stays on your machine."
Sequential/interaction: yes, drop + reading shimmer + rows highlight one by one. Audio: drop sound on the file; soft tick per highlighted row. Transition: cursor → **Confirm & add to calendar** → 7

### Scene 7: Confirm (~6 s)
Click Confirm; the dashboard after confirm, punch-in on the new CSCE 4350 Exam 2 in the next-7-days / calendar.
Audio: click, then a soft positive accent. Transition: slide → 8

### Scene 8: CRUD (~15 s)
Four labelled beats with a pill tracker "Create · Read · Update · Delete" at top; the active word turns blue.
- Create: add-course form filled → course created; add-deadline form filled → "Sprint 2 demo" row appears.
- Read: CSCE 3420 detail with grading chips and deadlines table.
- Update: ENGL 2700, cursor ticks **Final paper**: before → after (strike-through, count changes).
- Delete: CSCE 4901 Sprint 2 row highlighted red, cursor hits ×, row gone ("No deadlines yet.").
Sequential/interaction: yes, simulated clicks. Audio: clicks on each press, one card-place per beat. Transition: slide → 9

### Scene 9: Busy weeks (~11 s)
Busy weeks page; the camera scrolls/glides down the weekly bars to **Nov 29 – Dec 5 · This week · Peak · 65**; ring the chip **CSCE 4350.001 Exam 2**. Kicker: "The 3 heaviest weeks are marked Peak." (verbatim from the page)
Audio: subtle swell under the Peak row. Transition: soft → 10

### Scene 10: Under the hood (~8 s)
Four stack tiles arrive left to right: React + Vite · Express + JWT · SQLite · Ollama `qwen3.5:4b`. Thin arrows: Browser → API → DB, API → model.
Sequential/interaction: tiles one by one (hold set ≥ 2 s). Audio: card-place on first and last. Transition: tiles slide up and out → 11

### Scene 11: Future work (~20 s)
Title "What's next". Five cards land on the beat grid (every other beat), each held: **Scale out** (Postgres + extraction job queue) · **Cloud extraction API** (for students without a GPU) · **Workspaces** (per semester or study group) · **UNT Canvas + UNT sign-in** · **Cleaner system design** (extraction as its own service).
Audio: card-slide per card, quiet. Transition: cards collapse into the icon → 12

### Scene 12: Outro (~6 s)
Icon + "Syllabus Scheduler" + "Every deadline, one calendar." + tagline verbatim small, "CSCE 3420 · Team 06". Holds ≥ 2 s still.
Audio: warm impact on the logo (beat-locked), music lifts then fades.

**Music mood for this video:** upbeat, polished, ducked under narration
**Audio summary:** a warm 120-BPM bed under a calm narrator, sounds only where the cursor or a card actually moves, one lift for the reveal and one for the ending.
