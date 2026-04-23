import { useCallback, useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { Exercise } from "@/types/database"

export type LoggedExercise = Exercise & {
  /** How many sets this user has logged for this exercise, across all sessions. */
  logCount: number
}

export type GroupedLoggedExercises = Array<[string, LoggedExercise[]]>

/**
 * Fetches only the exercises the current user has actually logged at least
 * once, annotated with a per-exercise log count. Grouped by muscle_group
 * (alphabetical, with each group alphabetized internally).
 *
 * Implementation note: Supabase doesn't expose a native "distinct" modifier
 * from the JS client, so we pull the user's rows from workout_sets joined
 * to exercises and do the rollup client-side. RLS handles the user filter.
 * The projection is tiny per row (two ids + three exercise columns), so this
 * scales fine for MVP volumes.
 */
export function useLoggedExercises() {
  const [exercises, setExercises] = useState<LoggedExercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)

    const { data, error: dbError } = await supabase
      .from("workout_sets")
      .select(
        "exercise_id, exercises!inner(id, name, muscle_group, difficulty_level, created_at)",
      )

    if (dbError) {
      setError(dbError.message)
      setExercises([])
      setLoading(false)
      return
    }

    type Row = {
      exercise_id: string
      exercises: Exercise | Exercise[] | null
    }

    const byId = new Map<string, LoggedExercise>()
    for (const row of (data ?? []) as Row[]) {
      // Supabase can return the joined record as a single object or an
      // array depending on inference; normalize to the first row.
      const ex = Array.isArray(row.exercises) ? row.exercises[0] : row.exercises
      if (!ex) continue

      const existing = byId.get(ex.id)
      if (existing) {
        existing.logCount += 1
      } else {
        byId.set(ex.id, { ...ex, logCount: 1 })
      }
    }

    setExercises(Array.from(byId.values()))
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const grouped: GroupedLoggedExercises = useMemo(() => {
    const map = new Map<string, LoggedExercise[]>()
    for (const ex of exercises) {
      const key = ex.muscle_group || "Other"
      const list = map.get(key) ?? []
      list.push(ex)
      map.set(key, list)
    }
    for (const [, list] of map) {
      list.sort((a, b) => a.name.localeCompare(b.name))
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [exercises])

  const mostLoggedExerciseId = useMemo(() => {
    if (exercises.length === 0) return null
    return exercises.reduce((top, ex) =>
      ex.logCount > top.logCount ? ex : top,
    ).id
  }, [exercises])

  return {
    exercises,
    grouped,
    mostLoggedExerciseId,
    loading,
    error,
    refetch: load,
  }
}
