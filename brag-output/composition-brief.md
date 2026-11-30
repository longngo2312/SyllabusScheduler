# Hyperframes Composition Brief: Syllabus Scheduler

## Objective
A ~2-minute narrated product demo for Syllabus Scheduler: business problem, solution, walkthrough of the dashboard and major pages, CRUD, busy weeks, stack, and future work.

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: landscape, 1920x1080, 30 fps
- Duration: ~125 s (requested full demo with voiceover; overrides /brag's 15-25 s default)

## Source Material
- Project root: `syllabus-scheduler/` (React + Vite frontend in `frontend-vite/`, Express + SQLite backend in `backend/`, local Ollama extraction in `backend/src/extract.ts`)
- Primary files read: `frontend-vite/src/styles/index.css`, `pages/*.tsx`, `layouts/layouts.tsx`, `components/auth/*`, `backend/src/**`, `Plan.md`, `README.md`
- Product name: Syllabus Scheduler
- Strongest claim: a local model reads the syllabus PDF and fills in the course, every grading weight and every dated deadline, for review before it hits the calendar.
- Key UI to show: real screenshots captured from the running app at 3200x1800 (2x of a 1600x900 viewport), in `composition/assets/shots/`.
- Copy that must appear verbatim:
  - "Upload a syllabus and get your whole semester on one calendar." (signup page)
  - "Sign in to see every deadline in one place." (login page)
  - "Check what was pulled out, fix anything wrong, then confirm." (review page, visible in the shot)
  - "The 3 heaviest weeks are marked Peak." (busy weeks page)

## Creative Direction
- Tone preset: polished
- Creative direction: Apple-keynote product demo by a student team
- Interpretation: real screens in a clean browser frame, slow purposeful camera moves (punch-ins, glides) that point at what the narrator says, titles that land and stay still, restrained sound.
- Angle: before/after: deadlines scattered across five PDFs → one calendar that knows which week will hurt.
- Hook: "5 courses. 5 syllabi. 35 deadlines." over drifting syllabus-page cards.
- Outro: icon + "Syllabus Scheduler" + "Every deadline, one calendar." + verbatim tagline + "CSCE 3420 · Team 06".
- Avoid: generic SaaS language, abstract filler, any invented capability (Canvas import, UNT sign-in, cloud API and workspaces are future work only and must be labelled that way), click rings, floating/pulsing titles.

## Visual Identity
- Background `#f5f5f7`; surface `#ffffff`; text `#1d1d1f`; secondary `#6e6e73`; accent `#3b66dc`; accent bg `#ebf0fc`; sidebar navy `#0f172a`; signal green `#1e7b34`, amber `#9a5b00`, red `#c4261d`.
- Display + body: Inter (bundled); mono: JetBrains Mono (bundled).
- Card radius 20px; float shadow `0 4px 12px rgba(0,0,0,.06), 0 18px 48px rgba(0,0,0,.12)`.

## Storyboard
Use `brag-output/brag-plan.md` as the creative contract. Scene lengths follow the generated voice clips.

## Audio
- Audio role: warm bed under narration.
- Music: `assets/music/happy-beats-business-moves-vol-1-by-ende-dot-app.mp3`, ducked (~0.13) under the voice, lifted in gaps, faded out over the last 2 s.
- Voice: Kokoro `af_heart`, one WAV per scene in `assets/vo/`, own lane, volume 1.
- Music cue guidance: preset `assets/music/cues/...vol-1...music-cues.json` (120 BPM). Narrated, so the voice is the clock; use the beat grid only for the future-work cards and lock the outro logo to a beat.
- Audio-reactive treatment: subtle. Icon glow in the reveal and outro scales with music RMS; skip if extraction is unavailable.
- SFX (from /brag's `assets/sfx`, chosen after motion exists): clicks on simulated clicks, drop/card sounds on card arrivals, one soft impact on the reveal and one on the outro. Low HF risk picks from `sfx-analysis.md`.

## Hyperframes Instructions
Root `index.html` mounts one sub-composition per scene from `compositions/`. Screens are `<img>` inside a browser-window frame; camera moves tween `scale`/`x`/`y` on an inner wrapper. Cursor is an SVG element moved by the timeline. Run `check` as the gate; render locally.
