# Q05 — Devpost submission (Ryze Hacks 2026)

Fields in the order of the Devpost "Enter a submission" form. Everything below the field names is ready to paste.

---

## Project name

```
Q05
```

## Elevator pitch / tagline (max. 200 characters)

```
Your exams, assignments and lab reports, planned hour by hour, so you can focus, take breaks and actually sleep.
```

(112 characters)

## Thumbnail

`public/og-image.png`

---

## About the project (Markdown)

```markdown
## Inspiration

Every exam season at SupNum (Nouakchott, Mauritania) looks the same. Python on Monday, English on Tuesday, Big Data on Wednesday and Communication on Thursday, while classes keep running and a lab report and an assignment are due at the end of the week. Most of us know *what* we have to do, but not *when*. So we start too late, cram the night before, sleep four hours and walk into the exam room exhausted.

I didn't want another to-do list. I wanted an assistant that **does the planning for you, down to the hour**, tells you **how** to study, and looks after you while you follow the plan.

## What it does

- **All your deadlines in one place:** exams (with chapters), assignments, lab reports and your weekly class timetable, in a "My deadlines" view with filters and countdowns.
- **A plan with real hours:** the planner decides what to do each day, then places each task on a precise time slot. It avoids your classes, your exams (and the hour before them) and a lunch break, keeps a 15-minute break between blocks, never schedules anything after your bedtime and respects your daily limit, which you can set per weekday. The eve of every exam is a general review. Assignments get work sessions plus a final proofreading session before the due time. No new subject starts on an exam day.
- **A day timeline:** classes, tasks in subject colours, breaks and the lunch break on one bar, with an agenda below.
- **Reminders and alarms:** an installable, offline PWA. Six reminders can be switched on or off separately: next task, Pomodoro end, a break after 90 minutes of continuous study, bedtime, exam-morning wake-up, and an assignment due tomorrow. A one-tap **calendar export (.ics)** puts an alarm on every task, class and exam, so the phone rings even when the app is closed.
- **How to study, not just when:** a library of 8 evidence-based methods (Pomodoro, spaced repetition, active recall, Feynman, mind maps, interleaving, past papers, SQ3R). Each task gets a suggested method, and you can change it.
- **Spaced repetition built into the plan:** finish a chapter and short recall sessions appear at D+1, D+3 and D+7, but only before the exam and only in free time.
- **Active recall:** write your own questions per chapter. The app asks them one by one ("I knew it" / "Review again"), and missed ones come back sooner (simplified Leitner boxes).
- **Focus mode:** tap "Start" on any task to open a Pomodoro timer on that task and its method. It measures the real time spent and offers to tick the task when you finish.
- **Stats:** study streak, hours per subject (also shown as 3D towers), planned vs actual time, time by method.
- **Wellbeing first:** it tells you to stop when you hit your daily hours, and to go to sleep. Finishing the day earns a small 3D celebration.
- **For everyone:** French, English and Arabic with a full right-to-left layout, light and dark mode, and a responsive layout for phone, tablet and desktop.

## How I built it

- **React 18 + Vite + Tailwind CSS**, on a small design system: semantic colour tokens for light and dark mode, a type scale and a dozen reusable components. Logical CSS properties let the same components work in LTR and RTL. On desktop, a sidebar replaces the bottom bar and screens use two or more columns.
- **No backend:** everything lives in `localStorage`, with a versioned schema and migrations, so early users kept their data.
- **A two-pass scheduler, written as pure, tested functions** (81 automated tests):
  1. *What:* capacity planning in minutes. The item under the most "pressure" (remaining work ÷ capacity before its deadline) gets time first, protected by an Earliest-Deadline-First slack check so a closer deadline is never put at risk.
  2. *When:* free segments are computed from the study window minus classes, exams, the lunch break and the past. Tasks are placed first-fit with breaks, and a final session must end before the due time.
- **vite-plugin-pwa / Workbox** for offline use and installation, an **RFC 5545 .ics generator** (line folding, escaping, weekly RRULEs, VALARMs) and a small reminder engine on top of the Notifications API.
- **Three.js (React Three Fiber)** for the 3D logo, the stats towers and the celebration, loaded only when needed, with a static SVG fallback when WebGL is missing or "reduce motion" is on.
- **Recharts** for statistics, lazy-loaded. The **Web Audio API** synthesises the reminder sounds, so no audio files are needed.

## Challenges I ran into

- **Rules that fight each other.** "No new subject on an exam day" sounds simple, until you have an exam *every* day and an assignment due right after. The scheduler had to start some work before the run of exams begins, and its feasibility check had to know about it too.
- **Turning a daily plan into real hours.** Classes, the hour before an exam, the lunch break, breaks and bedtime all reduce what fits in a day. I fed the real free time back into the daily capacity, so the second pass almost never has to drop a task. When it does, the app says so instead of silently overbooking you.
- **Being honest about web notifications.** Without a push server, a web app cannot guarantee a reminder when it's closed. The UI explains the limit and offers a calendar export with real alarms as the reliable path.
- **Real RTL:** the timeline, charts, time ranges and Arabic plurals all needed care.

## Accomplishments that I'm proud of

- A planner that respects every rule and is **covered by 81 tests**: time-slot overlaps, bedtime, breaks, lunch break, due times, spaced-repetition placement, .ics format, reminder times, data migration.
- Learning science is **built into the schedule** (spaced repetition, active recall), not just mentioned in a tips page.
- A **trilingual, accessible, offline-capable** app with no server and no account. Your data never leaves your device.

## What I learned

- Scheduling gets hard quickly. Thinking in deadlines, supply and demand kept the algorithm simple and correct.
- Splitting "what" from "when" made both passes easier to reason about and to test.
- Wellbeing features work when they are specific and gentle. "You've done your 4 h, go to sleep" beats a generic warning.
- Honest limits build trust. The .ics export turned a technical weakness (no push server) into a feature that works on every phone.

## What's next for Q05

- **Push notifications** through a small serverless function, for reminders that arrive even when the app is closed.
- **Import the official SupNum timetable** instead of typing it.
- **More even load balancing** when there is plenty of time, instead of front-loading.
- **Smarter estimates** that learn from planned vs actual time.

## Use of AI

Q05 itself contains no AI: the planner is a deterministic algorithm and the app calls no AI service. I built the project **with the help of an AI coding assistant, Claude Code (Anthropic)**, for writing code, tests, documentation and the scripts that record the screenshots and the demo video. The idea, the planning rules, the design choices and the testing on real devices are mine.
```

---

## Built with (tags, one per entry)

```
react, vite, tailwindcss, three.js, react-three-fiber, recharts, vite-plugin-pwa, workbox, javascript, localstorage, notifications-api, icalendar, web-audio-api, github-pages
```

## "Try it out" links

```
https://midos005.github.io/supnum-planner/
https://github.com/midos005/supnum-planner
```

## Image gallery (suggested)

1. `docs/screenshots/web/today-desktop-fr-light.png`: Today on desktop
2. `docs/screenshots/demo/today-fr-light.png`: Today on phone
3. `docs/screenshots/web/focus-desktop-fr-light.png`: Focus timer
4. `docs/screenshots/q05/stats-fr-dark.png`: Stats with the 3D towers (dark)
5. `docs/screenshots/web/today-desktop-ar-dark.png`: Arabic, right-to-left, dark
6. `docs/screenshots/web/exams-desktop-fr-light.png`: My deadlines

## Video demo link (YouTube, unlisted, 2:02)

```
https://youtu.be/GbX4RvpQ_UM
```

---

## Hackathon questions

**Track**

```
Student Wellbeing & Productivity
```

**Ryze Submission ID**

```
RYZE-6HEJFU
```

**Did you use AI?** Yes, see "Use of AI" above (Claude Code as a coding assistant; no AI inside the app).

---

Author: **Mohamed Mohamed**, SupNum, Mauritania · GitHub [@midos005](https://github.com/midos005)
