# RoboCraft

**Learn Robotics. Build Robots. Control Them.**

## 📲 Get the app

| | |
|---|---|
| **🤖 Android** | [**⬇️ Download RoboCraft.apk**](https://github.com/aryan-dev24/Robocraft/releases/download/apk-latest/RoboCraft.apk) |
| **🍎 iPhone / iPad** | [**▶️ Open RoboCraft**](https://aryan-dev24.github.io/Robocraft/) then add it to your Home Screen |
| **💻 Laptop / any browser** | [**▶️ Open RoboCraft**](https://aryan-dev24.github.io/Robocraft/) |

### Android: install
1. Tap **Download RoboCraft.apk** and open the downloaded file.
2. If asked, allow **Install unknown apps** for your browser, then tap **Install**.
3. If Play Protect warns you, tap **More details → Install anyway**.

### iPhone: install
1. Open the link in **Safari**.
2. Tap the **Share** button (square with an arrow ⬆️, in the bottom bar — on iOS 26 tap **•••** first).
3. Tap **Add to Home Screen → Add**. RoboCraft appears on your home screen; after your first visit most lessons and tools work offline (AI features, videos, sign-in, sync and the leaderboard need internet).

---

A robotics learning app for Class 6–11 students (Classes 9–10 ICSE, Class 11 ISC): lessons, quizzes, flashcards,
a virtual circuit lab, Arduino/ESP32 projects, revision PDFs and an AI mentor.

Built with React, Vite and Tailwind CSS, packaged for Android with Capacitor.

## Features

- Chapters for Classes 6–11 covering the Robotics & AI syllabus (counts are derived from the curriculum data in `src/lib/counts.js`, not hard-coded here)
- Textbook notes with labelled diagrams, key terms and a Diagram Bank
- Exam Corner (board-style questions with model answers) and timed sample papers with PDF answer keys
- Quizzes, flashcards, games, revision mode and chapter-notes PDFs
- Story map, reward shop, weekly leaderboard, daily reminders and in-app Python practice
- Build projects with wiring tables, Arduino/ESP32 code, build sheets and ₹ part-by-part cost estimates
- **Circuit Lab** — wire an Arduino circuit, then edit the sketch and run *your* code on the simulated board
- **Robot Arena 3D** — a real Arduino C interpreter drives a robot car in a three.js arena: line follower,
  obstacle avoider, edge detector, smart waste bin, maze game and PID tuning (syllabus lab experiments)
- **3D Design Studio** — Tinkercad-style solid modelling (shapes, holes, group, mirror, align, snap),
  real robot parts in true millimetre sizes, STL export for 3-D printing and guided design projects
- **Mechanism Lab** — four-bar linkages with Grashof classification, slider-crank, 2R arm forward/inverse
  kinematics, gear trains and Grübler degrees of freedom
- **Internal assessment** — school-format assignment bank, automatic Variable Description Table,
  printable practical-file practice draft (cover, certificate, index, programs, outputs — a scaffold the student completes and verifies) and a practical-exam rehearsal
- AI answer marking out of the paper's marks when the AI service is reachable (a guide; the teacher's marking is final), plus an on-device keyword check that is not marking
- Exam-season mode (countdown + daily plan) and daily spaced repetition
- Accounts with cloud-saved progress (or guest mode, saved on the device)
- AI: RoboMentor chat, "explain simpler", AI podcast, AI project creator, lab helper — with study-only safety rules
- A Report button on every chapter and every AI reply
- After a first visit, most lessons, quizzes, labs, the 3-D studio and the arena work offline from the service-worker cache; AI features, lesson videos, sign-in, progress sync and the leaderboard need internet, and the Python playground must download once first

## How it runs (free tiers)

- **Accounts & cloud progress:** Firebase · **AI:** Cloudflare Workers AI (`backend/worker.js`) · **Voice:** the device's own text-to-speech
- Settings live in `src/config/services.js`; see [BUILD_APK.md](BUILD_APK.md) for details.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build                # web build → dist/
```

Android APK: see [BUILD_APK.md](BUILD_APK.md). Publishing on Google Play: see [PLAY_STORE.md](PLAY_STORE.md). Pushing to `main` also builds the
APK automatically with GitHub Actions and publishes it to the `apk-latest` GitHub release (the download link above); the AAB for Google Play is a run artifact, and release signing applies only when the keystore secrets are configured.

## Project layout

- `src/pages` — screens (Home, Learn, Lesson, Quiz, Projects, Lab, Revision…)
- `src/components` — UI, lab, lesson, learning and splash components
- `src/lib/curriculum` — all lesson, quiz and project content (bundled with the app, so it is available offline once cached)
- `src/lib/lab`, `src/lib/circuit`, `src/lib/buildsheet` — circuit lab, wiring and build sheets
- `src/lib/arduino` — Arduino C → JavaScript transpiler and the virtual-time runtime
- `src/lib/arena` — robot physics, sensors and the arena tasks · `src/components/arena` — the 3-D view
- `src/lib/design` — CSG solid modelling, primitives, parts library, STL export
- `src/lib/assessment` — assignment bank, VDT generator, practical-file PDF
- `src/lib/mechanisms.js`, `src/lib/srs.js`, `src/lib/examPlan.js`, `src/lib/prices.js`
- `backend-schema` — data model for the hosted backend
