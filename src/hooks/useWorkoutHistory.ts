import { useCallback, useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { Exercise, WorkoutSession, WorkoutSet } from "@/types/database"

export type DateRange = "all" | "week" | "month" | "custom"

export type HistoryFilters = {
  dateRange: DateRange
  exerciseId: string | null // null means "all exercises"
  /** Custom range bounds, used only when dateRange === "custom". ISO strings. */
  customStartIso?: string | null
  customEndIso?: string | null
}

export type SetWithExercise = WorkoutSet & {
  exercises: Pick<Exercise, "id" | "name" | "muscle_group"> | null
}

export type SessionWithSets = WorkoutSession & {
  workout_sets: SetWithExercise[]
}

export type UseWorkoutHistoryResult = {
  sessions: SessionWithSets[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

/**
 * Fetches the current user's workout history as sessions with their sets
 * and the exercise metadata for each set, in a single nested Supabase
 * query. Date filters are pushed down into the query; the exercise filter
 * is applied client-side (it has to run after the sets are joined).
 *
 * RLS handles user_id filtering — we never pass user_id explicitly.
 */
export function useWorkoutHistory(
  filters: HistoryFilters,
): UseWorkoutHistoryResult {
  const [sessions, setSessions] = useState<SessionWithSets[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const dateBounds = useMemo(
    () => computeDateBounds(filters),
    [filters],
  )

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase
      .from("workout_sessions")
      .select("*, workout_sets(*, exercises(id, name, muscle_group))")
      .order("started_at", { ascending: false })

    if (dateBounds.startIso) {
      query = query.gte("started_at", dateBounds.startIso)
    }
    if (dateBounds.endIso) {
      query = query.lte("started_at", dateBounds.endIso)
    }

    const { data, error: dbError } = await query

    if (dbError) {
      setError(dbError.message)
      setSessions([])
      setLoading(false)
      return
    }

    // Supabase returns nested relations typed as unknown[] without generated
    // types, so we cast through the known shape.
    const raw = (data ?? []) as unknown as SessionWithSets[]

    // Sort sets within each session oldest-first so Set 1 appears before Set 2.
    const normalized = raw.map((s) => ({
      ...s,
      workout_sets: [...(s.workout_sets ?? [])].sort(
        (a, b) =>
          new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime(),
      ),
    }))

    setSessions(normalized)
    setLoading(false)
  }, [dateBounds.startIso, dateBounds.endIso])

  useEffect(() => {
    void fetchHistory()
  }, [fetchHistory])

  const filteredSessions = useMemo(() => {
    if (!filters.exerciseId) return sessions
    return sessions.filter((s) =>
      s.workout_sets.some((set) => set.exercise_id === filters.exerciseId),
    )
  }, [sessions, filters.exerciseId])

  return {
    sessions: filteredSessions,
    loading,
    error,
    refetch: fetchHistory,
  }
}

// --- Date bound helpers -----------------------------------------------------

function computeDateBounds(filters: HistoryFilters): {
  startIso: string | null
  endIso: string | null
} {
  const now = new Date()

  switch (filters.dateRange) {
    case "week": {
      const start = new Date(now)
      start.setDate(start.getDate() - 7)
      start.setHours(0, 0, 0, 0)
      return { startIso: start.toISOString(), endIso: null }
    }
    case "month": {
      const start = new Date(now)
      start.setDate(start.getDate() - 30)
      start.setHours(0, 0, 0, 0)
      return { startIso: start.toISOString(), endIso: null }
    }
    case "custom": {
      return {
        startIso: filters.customStartIso ?? null,
        endIso: filters.customEndIso ?? null,
      }
    }
    case "all":
    default:
      return { startIso: null, endIso: null }
  }
}
