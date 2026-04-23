import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { AlertTriangle, Dumbbell, Plus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { SessionCard } from "@/components/SessionCard"
import {
  useWorkoutHistory,
  type DateRange,
} from "@/hooks/useWorkoutHistory"
import { supabase } from "@/lib/supabase"
import type { Exercise } from "@/types/database"

const ALL_EXERCISES = "__all__"

const DATE_RANGE_OPTIONS: Array<{ value: DateRange; label: string }> = [
  { value: "all", label: "All time" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
]

export default function History() {
  const [dateRange, setDateRange] = useState<DateRange>("all")
  const [exerciseFilter, setExerciseFilter] = useState<string>(ALL_EXERCISES)

  const filters = useMemo(
    () => ({
      dateRange,
      exerciseId: exerciseFilter === ALL_EXERCISES ? null : exerciseFilter,
    }),
    [dateRange, exerciseFilter],
  )

  const { sessions, loading, error, refetch } = useWorkoutHistory(filters)
  const exercises = useExercisesForFilter()

  const groupedExercises = useMemo(
    () => groupByMuscle(exercises.data),
    [exercises.data],
  )

  const hasFilters = dateRange !== "all" || exerciseFilter !== ALL_EXERCISES

  return (
    <div className="space-y-6">
      <header className="flex items-baseline justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-primary font-semibold">
            Archive
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-[0.95] mt-1">
            History
          </h1>
        </div>
        {!loading && !error && (
          <Badge
            variant="outline"
            className="tabular-nums font-semibold text-sm px-3 py-1"
          >
            <span className="stat-number text-base text-foreground">
              {sessions.length}
            </span>
            <span className="ml-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">
              {sessions.length === 1 ? "workout" : "workouts"}
            </span>
          </Badge>
        )}
      </header>

      <div className="sticky top-14 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
        <div className="flex flex-col sm:flex-row gap-2">
          <Select
            value={dateRange}
            onValueChange={(v) => setDateRange(v as DateRange)}
          >
            <SelectTrigger
              aria-label="Date range"
              className="w-full sm:w-44 h-11 data-[size=default]:h-11 text-base sm:text-sm"
            >
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              {DATE_RANGE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={exerciseFilter} onValueChange={setExerciseFilter}>
            <SelectTrigger
              aria-label="Filter by exercise"
              className="w-full sm:flex-1 h-11 data-[size=default]:h-11 text-base sm:text-sm"
            >
              <SelectValue placeholder="All exercises" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_EXERCISES}>All exercises</SelectItem>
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
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void refetch()} />
      ) : loading ? (
        <LoadingState />
      ) : sessions.length === 0 ? (
        <EmptyState filtered={hasFilters} />
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <SessionCard key={s.id} session={s} />
          ))}
        </div>
      )}
    </div>
  )
}

// --- States -----------------------------------------------------------------

function LoadingState() {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i} className="py-4">
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-5 w-16" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function EmptyState({ filtered }: { filtered: boolean }) {
  if (filtered) {
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Dumbbell className="text-primary" />
            No workouts match your filters
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Try widening the date range or switching back to "All exercises".
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Dumbbell className="text-primary" />
          No workouts yet
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Your completed sessions will show up here. Kick things off with a
          first workout.
        </p>
        <Button
          asChild
          size="lg"
          className="w-full sm:w-auto h-12 font-bold uppercase tracking-wide"
        >
          <Link to="/workout/new">
            <Plus />
            Start First Workout
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <AlertTriangle className="text-destructive" />
          Couldn't load history
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{message}</p>
        <Button variant="outline" onClick={onRetry} className="min-h-11">
          Retry
        </Button>
      </CardContent>
    </Card>
  )
}

// --- Exercises for the filter dropdown --------------------------------------

function useExercisesForFilter() {
  const [data, setData] = useState<Exercise[]>([])

  useEffect(() => {
    let cancelled = false
    void supabase
      .from("exercises")
      .select("*")
      .order("muscle_group", { ascending: true })
      .order("name", { ascending: true })
      .then(({ data: rows, error: dbError }) => {
        if (cancelled) return
        if (!dbError && rows) setData(rows)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { data }
}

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
