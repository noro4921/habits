"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "habit-tracker-completions-v1";

type HabitId = "reading" | "journaling" | "swimming" | "gym";

type CompletionMap = Record<HabitId, string[]>;

const HABITS: { id: HabitId; name: string; emoji: string }[] = [
  { id: "reading", name: "Reading", emoji: "📖" },
  { id: "journaling", name: "Journaling", emoji: "✍️" },
  { id: "swimming", name: "Swimming", emoji: "🏊" },
  { id: "gym", name: "Gym", emoji: "🏋️" },
];

function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function emptyMap(): CompletionMap {
  return {
    reading: [],
    journaling: [],
    swimming: [],
    gym: [],
  };
}

function loadFromStorage(): CompletionMap {
  if (typeof window === "undefined") return emptyMap();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyMap();
    const parsed = JSON.parse(raw) as Partial<CompletionMap>;
    const base = emptyMap();
    for (const id of Object.keys(base) as HabitId[]) {
      const arr = parsed[id];
      base[id] = Array.isArray(arr) ? [...new Set(arr)].sort() : [];
    }
    return base;
  } catch {
    return emptyMap();
  }
}

function saveToStorage(data: CompletionMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function computeStreak(dates: string[], todayKey: string): number {
  const set = new Set(dates);
  const cursor = new Date();

  if (!set.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  for (;;) {
    const key = formatLocalDate(cursor);
    if (!set.has(key)) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [completions, setCompletions] = useState<CompletionMap>(emptyMap);

  const todayKey = formatLocalDate(new Date());

  useEffect(() => {
    setCompletions(loadFromStorage());
    setMounted(true);
  }, []);

  const toggleToday = useCallback((id: HabitId) => {
    const key = formatLocalDate(new Date());
    setCompletions((prev) => {
      const next = { ...prev, [id]: [...prev[id]] };
      const idx = next[id].indexOf(key);
      if (idx >= 0) {
        next[id].splice(idx, 1);
      } else {
        next[id].push(key);
        next[id].sort();
      }
      saveToStorage(next);
      return next;
    });
  }, []);

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-50 via-white to-emerald-50/40 font-sans text-slate-900">
      <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <header className="mb-8 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-600/90">
            Today
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {formattedDate}
          </h1>
        </header>

        <ul className="flex flex-col gap-4">
          {HABITS.map((habit) => {
            const done = mounted && completions[habit.id].includes(todayKey);
            const streak = mounted
              ? computeStreak(completions[habit.id], todayKey)
              : 0;

            return (
              <li key={habit.id}>
                <div
                  className={`rounded-2xl border p-4 shadow-sm transition-all duration-300 ease-out ${
                    done
                      ? "border-emerald-400/60 bg-gradient-to-br from-emerald-50 to-green-50 shadow-emerald-100/80 ring-1 ring-emerald-500/20"
                      : "border-slate-200/80 bg-white/90 backdrop-blur-sm"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-3xl shadow-inner"
                      aria-hidden
                    >
                      {habit.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-semibold text-slate-900">
                        {habit.name}
                      </h2>
                      <p className="text-sm text-slate-500">
                        {streak === 0 ? (
                          "Start your streak today"
                        ) : streak === 1 ? (
                          "1 day streak"
                        ) : (
                          `${streak} day streak`
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleToday(habit.id)}
                      aria-pressed={done}
                      aria-label={
                        done ? `Mark ${habit.name} as not done` : `Mark ${habit.name} as done`
                      }
                      className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold transition-all duration-200 active:scale-95 ${
                        done
                          ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/35"
                          : "border-2 border-slate-200 bg-white text-slate-300 hover:border-emerald-300 hover:text-emerald-500"
                      }`}
                    >
                      {done ? "✓" : ""}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
