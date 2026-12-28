# ⏱️ E-Timer

A gym & bodyweight workout interval timer built with **Vue 3**, **TypeScript**, **Vite**, and **Tailwind CSS**. Build reusable daily workout routines, switch exercises automatically with **start**, **change**, and **finish** audio cues (plus optional voice coaching), and run your session from a clean, distraction-free screen.

**DEMO** <https://waqasahmed.pk/myetimer/>

## ✨ Features

- **Simple Two-Screen Layout**
  - **Run View:** Shows only the circular workout timer on top and your exercises underneath, with state-adaptive controls (`Start Workout`, `Pause`, `Continue`, `Stop`, `+15s`, `Skip`, `Go Again`).
  - **Build / Edit Routine View:** Simple routine name (no tags), **Rounds (`1×–4×`)**, `Exercise` vs. `Rest` blocks, separate **Min / Sec** inputs, gym duration presets (`15s`–`2m`), one-tap **`+ Rest 20s`**, reorderable exercise list, duplicate, and remove.
- **Saved Daily Routines (`⚙️` Settings Drawer)**
  - Create, save, load, edit, and delete multiple workout routines (e.g., *Push Day*, *Core & Abs*, *Leg Day*).
  - Automatically persisted in browser `localStorage`.
- **Audio & Transition Cues**
  - Built-in cue sounds (`start-fire.mp3`, `change.m4a`, `finish-celebration.wav`) with **Test** buttons and a master mute toggle inside Settings.
  - Optional **3-second "Get Ready" lead-in** before the first exercise.
  - Optional **3-2-1 pre-switch warning beeps**.
  - Optional **Voice Coach** that dynamically reads *any* custom exercise name and duration via the browser's `Web Speech API`, right after the transition cue.
- **Reliable Workout Timing**
  - Drift-free **timestamp-based countdown** (`endAt - Date.now()`).
  - Live progress fill on the active exercise, overall routine completion bar, remaining time, and estimated finish time.
  - Jump/start directly from any exercise using its `▶` button.
  - Keeps the screen awake during active workouts via the `Screen Wake Lock API` when supported.
  - Live countdown shown in the browser tab title.

## 📁 Project Structure

```
my-etimer/
├── public/
│   └── sounds/                    # Audio cues (start, change, finish)
├── src/
│   ├── components/
│   │   ├── RunView.vue            # Circular timer + exercises list
│   │   ├── BuildRoutineView.vue   # Shared New / Edit routine builder
│   │   └── SettingsDrawer.vue     # Saved routines + audio & voice cues
│   ├── composables/
│   │   ├── useWorkoutStore.ts     # localStorage routines & audio prefs
│   │   └── useWorkoutTimer.ts     # Timestamp-based timer engine
│   ├── types/workout.ts
│   ├── utils/time.ts
│   ├── App.vue
│   └── style.css
├── index.html
├── package.json
└── README.md
```

## 🚀 Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## 📖 How to Use

1. **Create a routine:** Tap the **Settings (`⚙️`)** icon → **`+ Create New Routine`**, enter a routine name, choose **Rounds (`1×–4×`)**, add `Exercise` or `Rest` blocks (using Min/Sec inputs, presets, or **`+ Rest 20s`**), reorder if needed, and tap **Save Routine**.
2. **Switch routines:** Tap **`⚙️`** and select any saved routine from the list to load it.
3. **Run a workout:** On the main screen, tap **`▶ Start Workout`** (or tap **`▶`** on any exercise to start from there). Use **Pause**, **Continue**, **Stop**, **`+15s`**, or **Skip** as needed.
4. **Edit a routine:** Tap **`Edit`** in the header (or **Edit exercises** below the list) to rename, change rounds, add/remove/duplicate/reorder exercises, delete the routine, or save changes.
5. **Configure audio & voice cues:** Open **`⚙️`**, toggle sound on/off, test your start/change/finish cues, and enable/disable **3-sec Get Ready**, **3-2-1 beeps**, or **Voice Coach**.

## 🎨 Customizing Sounds

Replace the files in `public/sounds/` with your own:

- `start-fire.mp3` — Workout start cue
- `change.m4a` — Exercise switch / transition cue
- `finish-celebration.wav` — Workout completed cue

---

Happy training with **E-Timer**! ⏱️
