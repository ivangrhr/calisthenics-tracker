import { useEffect, useMemo, useRef, useState } from "react"
import type { FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import { AlertTriangle, Check, Dumbbell, Play, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useElapsedTime, formatElapsed } from "@/hooks/useElapsedTime"
import { useWorkoutSession } from "@/hooks/useWorkoutSession"
import type { LoggedSet } from "@/hooks/useWorkoutSession"
import { supabase } from "@/lib/supabase"
import type { Exercise } from "@/types/database"
import { cn } from "@/lib/utils"

export default function NewWorkout() {
  const navigate = useNavigate()
  const session = useWorkoutSession()

  async function handleFinish() {
    await session.finish()
    // Only navigate if no error surfaced during finish().
    if (!session.error && session.sessionId === null) {
      navigate("/history")
    }
  }

  // `finish()` updates state asynchronously, so we react to the sessionId
  // transitioning back to null *after* a finish attempt rather than
  // relying on the ref above.
  const wasActiveRef = useRef(false)
  useEffect(() => {
    if (session.isActive) {
      wasActiveRef.current = true
      return
    }
    if (wasActiveRef.current && !session.error && !session.loading) {
      wasActiveRef.current = false
      navigate("/history", { replace: true })
    }
  }, [session.isActive, session.error, session.loading, navigate])

  return (
    <div className="space-y-6">
      {session.error && (
        <ErrorBanner message={session.error} onDismiss={session.clearError} />
      )}

      {!session.isActive ? (
        <StartWorkoutCard
          onStart={() => void session.start()}
          loading={session.loading}
        />
      ) : (
        <ActiveWorkout
          startedAt={session.startedAt}
          sets={session.sets}
          loading={session.loading}
          onLog={(args) => session.log(args)}
          onFinish={() => void handleFinish()}
        />
      )}
    </div>
  )
}

// --- Start screen -----------------------------------------------------------

function StartWorkoutCard({
  onStart,
  loading,
}: {
  onStart: () => void
  loading: boolean
}) {
  return (
    <section className="py-8 sm:py-14 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-primary font-semibold mb-3">
        New session
      </p>
      <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight leading-[0.95]">
        Let's move.
      </h1>
      <p className="mt-4 text-muted-foreground text-base sm:text-lg">
        Start a workout, then log every set as you go.
      </p>

      <Button
        size="lg"
        onClick={onStart}
        disabled={loading}
        className="mt-8 w-full sm:w-auto h-16 px-10 text-lg font-bold uppercase tracking-wide"
      >
        <Play />
        {loading ? "Starting…" : "Start Workout"}
      </Button>
    </section>
  )
}

// --- Active workout ---------------------------------------------------------

type ActiveWorkoutProps = {
  startedAt: string | null
  sets: LoggedSet[]
  loading: boolean
  onLog: (args: {
    exerciseId: string
    exerciseName: string
    reps: number
  }) => Promise<void>
  onFinish: () => void
}

function ActiveWorkout({
  startedAt,
  sets,
  loading,
  onLog,
  onFinish,
}: ActiveWorkoutProps) {
  const elapsed = useElapsedTime(startedAt)

  return (
    <>
      <header className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.2em] text-primary font-semibold">
            Workout in progress
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight mt-1">
            Log your sets
          </h1>
        </div>
        <p
          className="stat-number text-2xl sm:text-4xl text-foreground tabular-nums shrink-0"
          aria-label="Elapsed time"
          aria-live="off"
        >
          {formatElapsed(elapsed)}
        </p>
      </header>

      <ExerciseLogger onLog={onLog} loading={loading} />

      <LoggedSetsList sets={sets} />

      <FinishButton onConfirm={onFinish} disabled={loading} />
    </>
  )
}

// --- Exercise + reps logger -------------------------------------------------

function ExerciseLogger({
  onLog,
  loading,
}: {
  onLog: ActiveWorkoutProps["onLog"]
  loading: boolean
}) {
  const { exercises, loading: exLoading, error: exError, reload } =
    useExercises()

  const [exerciseId, setExerciseId] = useState<string>("")
  const [reps, setReps] = useState<string>("")
  const [flashOk, setFlashOk] = useState(false)

  const repsInputRef = useRef<HTMLInputElement | null>(null)

  const repsNumber = Number.parseInt(reps, 10)
  const repsValid = Number.isFinite(repsNumber) && repsNumber > 0
  const canLog = !!exerciseId && repsValid && !loading

  const selectedExercise = exercises.find((e) => e.id === exerciseId)

  const groupedExercises = useMemo(
    () => groupByMuscle(exercises),
    [exercises],
  )

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!canLog || !selectedExercise) return

    await onLog({
      exerciseId: selectedExercise.id,
      exerciseName: selectedExercise.name,
      reps: repsNumber,
    })

    setReps("")
    setFlashOk(true)
    window.setTimeout(() => setFlashOk(false), 450)
    // Keep the same exercise selected, refocus reps so the user can
    // immediately start typing their next set count.
    window.setTimeout(() => repsInputRef.current?.focus(), 0)
  }

  const hint = !exerciseId
    ? "Pick an exercise to start logging."
    : !reps
    ? "Enter your rep count."
    : !repsValid
    ? "Reps must be a positive number."
    : null

  return (
    <Card>
      <CardContent className="pt-6 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="exercise" className="text-sm font-semibold">
            Exercise
          </Label>

          {exError ? (
            <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm">
              <span className="text-destructive-foreground">
                Couldn't load exercises
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void reload()}
                disabled={exLoading}
              >
                {exLoading ? "Retrying…" : "Retry"}
              </Button>
            </div>
          ) : (
            <Select
              value={exerciseId}
              onValueChange={setExerciseId}
              disabled={exLoading || exercises.length === 0}
            >
              <SelectTrigger
                id="exercise"
                className="w-full h-12 text-base data-[size=default]:h-12"
              >
                <SelectValue
                  placeholder={
                    exLoading ? "Loading exercises…" : "Pick an exercise"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {groupedExercises.map(([group, items]) => (
                  <SelectGroup key={group}>
                    <SelectLabel className="uppercase text-[10px] tracking-[0.2em] text-primary">
                      {group}
                    </SelectLabel>
                    {items.map((ex) => (
                      <SelectItem key={ex.id} value={ex.id}>
                        {ex.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="reps" className="text-sm font-semibold">
              Reps
            </Label>
            <Input
              ref={repsInputRef}
              id="reps"
              name="reps"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              enterKeyHint="done"
              maxLength={3}
              placeholder="0"
              value={reps}
              onChange={(e) => setReps(e.target.value.replace(/[^0-9]/g, ""))}
              className="h-16 text-center text-4xl font-display font-black tabular-nums"
            />
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={!canLog}
            className={cn(
              "w-full h-14 text-base font-bold uppercase tracking-wide transition-colors",
              flashOk && "bg-emerald-500 hover:bg-emerald-500 text-white",
            )}
          >
            {flashOk ? (
              <>
                <Check />
                Set Logged
              </>
            ) : loading ? (
              "Logging…"
            ) : (
              "Log Set"
            )}
          </Button>

          {hint && !flashOk && (
            <p className="text-xs text-muted-foreground text-center">{hint}</p>
          )}
        </form>
      </CardContent>
    </Card>
  )
}

// --- Running list of logged sets --------------------------------------------

function LoggedSetsList({ sets }: { sets: LoggedSet[] }) {
  const grouped = useMemo(() => groupSetsForDisplay(sets), [sets])
  const totalSets = sets.length
  const totalReps = sets.reduce((acc, s) => acc + s.reps, 0)

  return (
    <section>
      <div className="flex items-end justify-between mb-3">
        <h2 className="font-display text-xl font-extrabold tracking-tight">
          This session
        </h2>
        <div className="text-right">
          <p className="stat-number text-2xl text-primary tabular-nums leading-none">
            {totalSets}
          </p>
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1">
            {totalSets === 1 ? "set" : "sets"} · {totalReps} reps
          </p>
        </div>
      </div>

      {grouped.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Dumbbell className="text-primary" />
              No sets yet
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Your first logged set will appear here.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {grouped.map(({ exerciseId, exerciseName, sets: groupSets }) => (
            <Card key={exerciseId}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold tracking-tight">
                  {exerciseName}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-border">
                  {groupSets.map((s) => (
                    <li
                      key={s.set_id}
                      className="py-2 flex items-center gap-3 sm:gap-4"
                    >
                      <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground font-semibold shrink-0">
                        Set {s.set_number}
                      </span>
                      <span className="stat-number text-2xl text-foreground tabular-nums flex-1 text-right">
                        {s.reps}
                        <span className="ml-1 text-xs text-muted-foreground font-semibold tracking-wide uppercase">
                          reps
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                        {formatClock(s.logged_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

// --- Finish button with confirm step ----------------------------------------

function FinishButton({
  onConfirm,
  disabled,
}: {
  onConfirm: () => void
  disabled: boolean
}) {
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="destructive"
        size="lg"
        onClick={() => setConfirming(true)}
        disabled={disabled}
        className="w-full h-14 text-base font-bold uppercase tracking-wide"
      >
        Finish Workout
      </Button>
    )
  }

  return (
    <Card className="border-destructive/50">
      <CardContent className="pt-6 space-y-3 text-center">
        <p className="font-display text-lg font-extrabold">
          End this workout?
        </p>
        <p className="text-sm text-muted-foreground">
          Your logged sets are already saved.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <Button
            variant="outline"
            size="lg"
            className="flex-1 h-12"
            onClick={() => setConfirming(false)}
            disabled={disabled}
          >
            Keep going
          </Button>
          <Button
            variant="destructive"
            size="lg"
            className="flex-1 h-12 font-bold uppercase tracking-wide"
            onClick={onConfirm}
            disabled={disabled}
          >
            {disabled ? "Finishing…" : "Finish"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// --- Error banner -----------------------------------------------------------

function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string
  onDismiss: () => void
}) {
  return (
    <div
      role="alert"
      className="rounded-md border border-destructive/40 bg-destructive/10 pl-4 pr-1 py-2 text-sm flex items-start gap-3"
    >
      <AlertTriangle className="text-destructive mt-2 shrink-0" />
      <p className="flex-1 text-destructive-foreground py-1.5 min-w-0 break-words">
        {message}
      </p>
      <button
        type="button"
        onClick={onDismiss}
        className="size-10 -my-1 shrink-0 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        aria-label="Dismiss error"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}

// --- Exercises fetch (direct Supabase read) ---------------------------------

function useExercises() {
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    const { data, error: dbError } = await supabase
      .from("exercises")
      .select("*")
      .order("muscle_group", { ascending: true })
      .order("name", { ascending: true })

    if (dbError) {
      setError(dbError.message)
      setExercises([])
    } else {
      setExercises(data ?? [])
    }
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [])

  return { exercises, loading, error, reload: load }
}

// --- Helpers ----------------------------------------------------------------

function groupByMuscle(
  exercises: Exercise[],
): Array<[string, Exercise[]]> {
  const map = new Map<string, Exercise[]>()
  for (const ex of exercises) {
    const key = ex.muscle_group || "Other"
    const list = map.get(key) ?? []
    list.push(ex)
    map.set(key, list)
  }
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
}

type GroupedSets = {
  exerciseId: string
  exerciseName: string
  sets: LoggedSet[]
}

/**
 * Groups sets by exercise. Newest exercise (most recently logged into)
 * first; within each exercise, newest set first.
 */
function groupSetsForDisplay(sets: LoggedSet[]): GroupedSets[] {
  const byId = new Map<string, GroupedSets>()
  // Iterate in original (oldest-first) order so we capture the first
  // occurrence per exercise, then sort groups by latest log time.
  for (const s of sets) {
    const existing = byId.get(s.exercise_id)
    if (existing) {
      existing.sets.push(s)
    } else {
      byId.set(s.exercise_id, {
        exerciseId: s.exercise_id,
        exerciseName: s.exercise_name,
        sets: [s],
      })
    }
  }

  const groups = Array.from(byId.values())
  for (const g of groups) {
    g.sets.sort(
      (a, b) =>
        new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime(),
    )
  }
  groups.sort((a, b) => {
    const at = new Date(a.sets[0].logged_at).getTime()
    const bt = new Date(b.sets[0].logged_at).getTime()
    return bt - at
  })
  return groups
}

function formatClock(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
}
