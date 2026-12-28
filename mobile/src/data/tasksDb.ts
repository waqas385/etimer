import * as SQLite from "expo-sqlite";

export type BlockType = "exercise" | "rest";

export type Workout = {
  id: number;
  name: string;
  rounds: number;
  createdAt: string;
  taskCount: number;
  totalDurationSec: number;
};

export type TimerTask = {
  id: number;
  workoutId: number;
  title: string;
  durationSec: number;
  type: BlockType;
  createdAt: string;
  sortOrder: number;
};

export type DraftExercise = {
  tempId: string;
  title: string;
  durationSec: number;
  type: BlockType;
};

const db = SQLite.openDatabaseSync("etimer.db");

export function initDb(): void {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      rounds INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
  `);

  db.execSync(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_id INTEGER NOT NULL DEFAULT 0,
      title TEXT NOT NULL,
      duration_sec INTEGER NOT NULL,
      type TEXT NOT NULL DEFAULT 'exercise',
      created_at TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
  `);

  const workoutCols = db.getAllSync<{ name: string }>("PRAGMA table_info(workouts)");
  if (!workoutCols.some((c) => c.name === "rounds")) {
    db.execSync("ALTER TABLE workouts ADD COLUMN rounds INTEGER NOT NULL DEFAULT 1;");
  }

  const taskCols = db.getAllSync<{ name: string }>("PRAGMA table_info(tasks)");
  if (!taskCols.some((c) => c.name === "sort_order")) {
    db.execSync("ALTER TABLE tasks ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;");
  }
  if (!taskCols.some((c) => c.name === "workout_id")) {
    db.execSync("ALTER TABLE tasks ADD COLUMN workout_id INTEGER NOT NULL DEFAULT 0;");
  }
  if (!taskCols.some((c) => c.name === "type")) {
    db.execSync("ALTER TABLE tasks ADD COLUMN type TEXT NOT NULL DEFAULT 'exercise';");
  }

  const orphanCount = db.getFirstSync<{ cnt: number }>(
    "SELECT COUNT(*) AS cnt FROM tasks WHERE workout_id = 0"
  );
  if ((orphanCount?.cnt ?? 0) > 0) {
    const importedId = upsertWorkout("Imported Workout");
    db.runSync("UPDATE tasks SET workout_id = ? WHERE workout_id = 0", [importedId]);
  }
  db.execSync("UPDATE tasks SET sort_order = id WHERE sort_order = 0;");

  // Seed one friendly starter routine on a completely fresh install
  const workoutCount = db.getFirstSync<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM workouts");
  if ((workoutCount?.cnt ?? 0) === 0) {
    createWorkoutWithTasks("Push Day", 1, [
      { tempId: "seed-1", title: "Push-ups", durationSec: 30, type: "exercise" },
      { tempId: "seed-2", title: "Rest", durationSec: 15, type: "rest" },
      { tempId: "seed-3", title: "Shoulder taps", durationSec: 40, type: "exercise" },
      { tempId: "seed-4", title: "Rest", durationSec: 20, type: "rest" },
      { tempId: "seed-5", title: "Tricep dips", durationSec: 30, type: "exercise" },
    ]);
  }
}

export function listWorkouts(): Workout[] {
  const rows = db.getAllSync<{
    id: number;
    name: string;
    rounds: number;
    created_at: string;
    task_count: number;
    total_sec: number;
  }>(`
    SELECT
      w.id,
      w.name,
      COALESCE(w.rounds, 1) AS rounds,
      w.created_at,
      COUNT(t.id) AS task_count,
      COALESCE(SUM(t.duration_sec), 0) AS total_sec
    FROM workouts w
    LEFT JOIN tasks t ON t.workout_id = w.id
    GROUP BY w.id
    ORDER BY w.id DESC
  `);

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    rounds: Math.max(1, r.rounds ?? 1),
    createdAt: r.created_at,
    taskCount: r.task_count ?? 0,
    totalDurationSec: (r.total_sec ?? 0) * Math.max(1, r.rounds ?? 1),
  }));
}

export function upsertWorkout(name: string, rounds = 1): number {
  const normalized = name.trim();
  const existing = db.getFirstSync<{ id: number }>(
    "SELECT id FROM workouts WHERE lower(name) = lower(?)",
    [normalized]
  );
  if (existing?.id) {
    db.runSync("UPDATE workouts SET rounds = ? WHERE id = ?", [Math.max(1, rounds), existing.id]);
    return existing.id;
  }

  db.runSync("INSERT INTO workouts (name, rounds, created_at) VALUES (?, ?, ?)", [
    normalized,
    Math.max(1, rounds),
    new Date().toISOString(),
  ]);
  const inserted = db.getFirstSync<{ id: number }>(
    "SELECT id FROM workouts WHERE lower(name) = lower(?)",
    [normalized]
  );
  return inserted?.id ?? 0;
}

export function createWorkoutWithTasks(
  name: string,
  rounds: number,
  exercises: DraftExercise[]
): number {
  const normalized = name.trim();
  const existing = db.getFirstSync<{ id: number }>(
    "SELECT id FROM workouts WHERE lower(name) = lower(?)",
    [normalized]
  );
  const safeName = existing ? `${normalized} (${Date.now().toString().slice(-3)})` : normalized;

  db.runSync("INSERT INTO workouts (name, rounds, created_at) VALUES (?, ?, ?)", [
    safeName,
    Math.max(1, rounds),
    new Date().toISOString(),
  ]);
  const inserted = db.getFirstSync<{ id: number }>(
    "SELECT id FROM workouts WHERE lower(name) = lower(?)",
    [safeName]
  );
  const workoutId = inserted?.id ?? 0;

  replaceTasksForWorkout(workoutId, exercises);
  return workoutId;
}

export function saveWorkoutWithTasks(
  workoutId: number,
  name: string,
  rounds: number,
  exercises: DraftExercise[]
): void {
  const normalized = name.trim();
  const conflict = db.getFirstSync<{ id: number }>(
    "SELECT id FROM workouts WHERE lower(name) = lower(?) AND id != ?",
    [normalized, workoutId]
  );
  const finalName = conflict ? `${normalized} (${workoutId})` : normalized;

  db.runSync("UPDATE workouts SET name = ?, rounds = ? WHERE id = ?", [
    finalName,
    Math.max(1, rounds),
    workoutId,
  ]);
  replaceTasksForWorkout(workoutId, exercises);
}

function replaceTasksForWorkout(workoutId: number, exercises: DraftExercise[]): void {
  db.runSync("DELETE FROM tasks WHERE workout_id = ?", [workoutId]);
  const now = new Date().toISOString();
  exercises.forEach((ex, index) => {
    db.runSync(
      "INSERT INTO tasks (workout_id, title, duration_sec, type, created_at, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
      [workoutId, ex.title.trim(), ex.durationSec, ex.type, now, index + 1]
    );
  });
}

export function deleteWorkout(workoutId: number): void {
  db.runSync("DELETE FROM tasks WHERE workout_id = ?", [workoutId]);
  db.runSync("DELETE FROM workouts WHERE id = ?", [workoutId]);
}

export function getTasksByWorkout(workoutId: number): TimerTask[] {
  const rows = db.getAllSync<{
    id: number;
    workout_id: number;
    title: string;
    duration_sec: number;
    type: string;
    created_at: string;
    sort_order: number;
  }>("SELECT * FROM tasks WHERE workout_id = ? ORDER BY sort_order ASC, id ASC", [workoutId]);

  return rows.map((r) => ({
    id: r.id,
    workoutId: r.workout_id,
    title: r.title,
    durationSec: r.duration_sec,
    type: r.type === "rest" ? "rest" : "exercise",
    createdAt: r.created_at,
    sortOrder: r.sort_order,
  }));
}
