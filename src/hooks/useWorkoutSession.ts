import { useCallback, useMemo, useState } from "react"
import { finishWorkout, logSet, startWorkout } from "@/lib/api"
import { useAuth } from "@/hooks/useAuth"

export type LoggedSet = {
  set_id: string
  exercise_id: string
  exercise_name: string
  set_number: number
  reps: number
  logged_at: string
}

type LogArgs = {
  exerciseId: string
  exerciseName: string
  reps: number
}

/**
 * In-memory manager for the currently-active workout.
 *
 * MVP scope: state lives only in memory — refreshing the tab loses the
 * active session (the user just re-starts). The hook coordinates calls to
 * the n8n webhooks and keeps a running list of logged sets for the UI.
 *
 * `loading` is true whenever any in-flight request is happening. Errors
 * are surfaced via `error` (not thrown) so the caller can render a banner
 * without losing the session state or the already-logged sets.
 */
export function useWorkoutSession() {
  const { user } = useAuth()

  const [sessionId, setSessionId] = useState<string | null>(null)
  const [startedAt, setStartedAt] = useState<string | null>(null)
  const [sets, setSets] = useState<LoggedSet[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isActive = sessionId !== null

  const start = useCallback(async (): Promise<void> => {
    if (!user?.id) {
      setError("You must be logged in to start a workout.")
      return
    }
    setError(null)
    setLoading(true)
    try {
      const res = await startWorkout(user.id)
      setSessionId(res.session_id)
      setStartedAt(res.started_at)
      setSets([])
    } catch (err) {
      setError(
        err instanceof Error
          ? `Couldn't start workout — ${err.message}`
          : "Couldn't start workout — try again.",
      )
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  const log = useCallback(
    async ({ exerciseId, exerciseName, reps }: LogArgs): Promise<void> => {
      if (!sessionId) {
        setError("No active workout. Start one first.")
        return
      }
      setError(null)
      setLoading(true)

      // Compute next set number from local state so UI feels snappy.
      // If multiple logs happen in parallel this could collide, but we
      // serialize by disabling the button while `loading` is true.
      const nextSetNumber =
        sets.filter((s) => s.exercise_id === exerciseId).length + 1

      try {
        const res = await logSet({
          sessionId,
          exerciseId,
          setNumber: nextSetNumber,
          reps,
        })
        setSets((prev) => [
          ...prev,
          {
            set_id: res.set_id,
            exercise_id: res.exercise_id,
            exercise_name: exerciseName,
            set_number: res.set_number,
            reps: res.reps,
            logged_at: res.logged_at,
          },
        ])
      } catch (err) {
        setError(
          err instanceof Error
            ? `Couldn't log that set — ${err.message}`
            : "Couldn't log that set — check your connection and try again.",
        )
      } finally {
        setLoading(false)
      }
    },
    [sessionId, sets],
  )

  const finish = useCallback(async (): Promise<void> => {
    if (!sessionId) return
    setError(null)
    setLoading(true)
    try {
      await finishWorkout(sessionId)
      setSessionId(null)
      setStartedAt(null)
      setSets([])
    } catch (err) {
      setError(
        err instanceof Error
          ? `Couldn't finish workout — ${err.message}`
          : "Couldn't finish workout — check your connection and try again.",
      )
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  const clearError = useCallback(() => setError(null), [])

  return useMemo(
    () => ({
      sessionId,
      startedAt,
      sets,
      loading,
      error,
      isActive,
      start,
      log,
      finish,
      clearError,
    }),
    [
      sessionId,
      startedAt,
      sets,
      loading,
      error,
      isActive,
      start,
      log,
      finish,
      clearError,
    ],
  )
}
