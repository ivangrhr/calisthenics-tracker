import { useCallback, useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabase"

export type ProgressPoint = {
  sessionId: string
  /** Session `started_at`, ISO string. */
  date: string
  /** Unix ms of the session start — stable numeric for the chart X axis. */
  dateMs: number
  /** Sum of reps across all sets of this exercise in the session. */
  volume: number
  /** Number of sets logged of this exercise in the session. */
  setCount: number
  /** Reps per set, in set_number order. */
  setBreakdown: number[]
}

export type ProgressStats = {
  totalSessions: number
  bestSet: number
  totalReps: number
}

export type UseExerciseProgressResult = {
  chartData: ProgressPoint[]
  stats: ProgressStats
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

type RawRow = {
  id: string
  session_id: string
  set_number: number
  reps: number
  workout_sessions: { started_at: string } | { started_at: string }[] | null
}

const EMPTY_STATS: ProgressStats = {
  totalSessions: 0,
  bestSet: 0,
  totalReps: 0,
}

/**
 * Loads every set the current user has logged for `exerciseId`, then
 * aggregates into one point per session ready for the chart. Points are
 * returned oldest-first so the line chart reads left-to-right as time
 * progresses. Stats are computed in the same pass.
 *
 * `!inner` on the sessions join ensures we only return sets that belong
 * to a real session (defensive — our schema shouldn't allow orphans).
 */
export function useExerciseProgress(
  exerciseId: string | null,
): UseExerciseProgressResult {
  const [chartData, setChartData] = useState<ProgressPoint[]>([])
  const [stats, setStats] = useState<ProgressStats>(EMPTY_STATS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!exerciseId) {
      setChartData([])
      setStats(EMPTY_STATS)
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)

    const { data, error: dbError } = await supabase
      .from("workout_sets")
      .select("id, session_id, set_number, reps, workout_sessions!inner(started_at)")
      .eq("exercise_id", exerciseId)
      .order("set_number", { ascending: true })

    if (dbError) {
      setError(dbError.message)
      setChartData([])
      setStats(EMPTY_STATS)
      setLoading(false)
      return
    }

    const bySession = new Map<string, ProgressPoint>()
    let bestSet = 0
    let totalReps = 0

    for (const row of (data ?? []) as RawRow[]) {
      const sessionRel = Array.isArray(row.workout_sessions)
        ? row.workout_sessions[0]
        : row.workout_sessions
      if (!sessionRel) continue

      const startedAt = sessionRel.started_at
      totalReps += row.reps
      if (row.reps > bestSet) bestSet = row.reps

      const existing = bySession.get(row.session_id)
      if (existing) {
        existing.volume += row.reps
        existing.setCount += 1
        existing.setBreakdown.push(row.reps)
      } else {
        bySession.set(row.session_id, {
          sessionId: row.session_id,
          date: startedAt,
          dateMs: new Date(startedAt).getTime(),
          volume: row.reps,
          setCount: 1,
          setBreakdown: [row.reps],
        })
      }
    }

    const points = Array.from(bySession.values()).sort(
      (a, b) => a.dateMs - b.dateMs,
    )

    setChartData(points)
    setStats({
      totalSessions: points.length,
      bestSet,
      totalReps,
    })
    setLoading(false)
  }, [exerciseId])

  useEffect(() => {
    void load()
  }, [load])

  return useMemo(
    () => ({ chartData, stats, loading, error, refetch: load }),
    [chartData, stats, loading, error, load],
  )
}
