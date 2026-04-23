import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { AlertTriangle, Dumbbell, Plus, TrendingUp } from "lucide-react"
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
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
import { useExerciseProgress } from "@/hooks/useExerciseProgress"
import type { ProgressPoint } from "@/hooks/useExerciseProgress"
import { useLoggedExercises } from "@/hooks/useLoggedExercises"

const STORAGE_KEY = "ct.progress.selectedExercise"
const ACCENT = "#FF6B35"

export default function Progress() {
  const {
    exercises,
    grouped,
    mostLoggedExerciseId,
    loading: exercisesLoading,
    error: exercisesError,
    refetch: refetchExercises,
  } = useLoggedExercises()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectionHydrated, setSelectionHydrated] = useState(false)

  // Restore selection from localStorage, then pick the most-logged exercise
  // as a default once the list loads. Only runs once the exercise list is
  // ready so we can validate the stored id still exists.
  useEffect(() => {
    if (exercisesLoading || exercisesError) return
    if (selectionHydrated) return

    const stored = safeRead(STORAGE_KEY)
    const isValid = stored && exercises.some((e) => e.id === stored)

    if (isValid) {
      setSelectedId(stored)
    } else if (mostLoggedExerciseId) {
      setSelectedId(mostLoggedExerciseId)
    }
    setSelectionHydrated(true)
  }, [
    exercisesLoading,
    exercisesError,
    exercises,
    mostLoggedExerciseId,
    selectionHydrated,
  ])

  // Persist every selection change after hydration so we don't clobber
  // the stored value with an interim null during the first render.
  useEffect(() => {
    if (!selectionHydrated) return
    if (selectedId) safeWrite(STORAGE_KEY, selectedId)
  }, [selectedId, selectionHydrated])

  const selectedExercise = useMemo(
    () => exercises.find((e) => e.id === selectedId) ?? null,
    [exercises, selectedId],
  )

  const { chartData, stats, loading: progressLoading, error: progressError } =
    useExerciseProgress(selectedId)

  const isInitialLoading = exercisesLoading && exercises.length === 0

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.2em] text-primary font-semibold">
          Progress
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-[0.95] mt-1">
          Your trajectory.
        </h1>
        <p className="mt-3 text-muted-foreground text-base sm:text-lg">
          Track one exercise over time. Watch the line climb.
        </p>
      </header>

      {exercisesError ? (
        <ErrorState
          message={exercisesError}
          onRetry={() => void refetchExercises()}
        />
      ) : isInitialLoading ? (
        <LoadingState />
      ) : exercises.length === 0 ? (
        <EmptyNoWorkouts />
      ) : (
        <>
          <PickerCard
            selectedId={selectedId}
            onChange={setSelectedId}
            grouped={grouped}
          />

          {progressError ? (
            <ErrorState message={progressError} onRetry={() => {}} />
          ) : (
            <>
              <StatsRow
                totalSessions={stats.totalSessions}
                bestSet={stats.bestSet}
                totalReps={stats.totalReps}
                loading={progressLoading}
              />
              <ChartSection
                data={chartData}
                loading={progressLoading}
                exerciseName={selectedExercise?.name ?? "Exercise"}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}

// --- Exercise picker --------------------------------------------------------

function PickerCard({
  selectedId,
  onChange,
  grouped,
}: {
  selectedId: string | null
  onChange: (id: string) => void
  grouped: ReturnType<typeof useLoggedExercises>["grouped"]
}) {
  return (
    <Card>
      <CardContent className="pt-6 space-y-2">
        <label
          htmlFor="progress-exercise"
          className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-semibold"
        >
          Track which exercise?
        </label>
        <Select value={selectedId ?? ""} onValueChange={onChange}>
          <SelectTrigger
            id="progress-exercise"
            aria-label="Track which exercise"
            className="w-full h-14 text-base data-[size=default]:h-14 font-semibold"
          >
            <SelectValue placeholder="Pick an exercise" />
          </SelectTrigger>
          <SelectContent>
            {grouped.map(([group, items]) => (
              <SelectGroup key={group}>
                <SelectLabel className="uppercase text-[10px] tracking-[0.2em] text-primary">
                  {group}
                </SelectLabel>
                {items.map((ex) => (
                  <SelectItem key={ex.id} value={ex.id}>
                    <span className="flex items-center justify-between gap-3 w-full min-w-0">
                      <span className="truncate">{ex.name}</span>
                      <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-semibold tabular-nums shrink-0">
                        {ex.logCount} {ex.logCount === 1 ? "set" : "sets"}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </CardContent>
    </Card>
  )
}

// --- Stats row --------------------------------------------------------------

function StatsRow({
  totalSessions,
  bestSet,
  totalReps,
  loading,
}: {
  totalSessions: number
  bestSet: number
  totalReps: number
  loading: boolean
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <StatCard label="Total sessions" value={totalSessions} loading={loading} />
      <StatCard
        label="Best set"
        value={bestSet}
        suffix="reps"
        loading={loading}
        highlight
      />
      <StatCard label="Total reps" value={totalReps} loading={loading} />
    </div>
  )
}

function StatCard({
  label,
  value,
  suffix,
  loading,
  highlight,
}: {
  label: string
  value: number
  suffix?: string
  loading: boolean
  highlight?: boolean
}) {
  return (
    <Card>
      <CardContent className="pt-5 pb-5">
        {loading ? (
          <Skeleton className="h-10 w-16" />
        ) : (
          <p
            className="stat-number text-4xl sm:text-5xl leading-none tabular-nums"
            style={highlight ? { color: ACCENT } : undefined}
          >
            {value}
            {suffix && (
              <span className="ml-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                {suffix}
              </span>
            )}
          </p>
        )}
        <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-3 font-semibold">
          {label}
        </p>
      </CardContent>
    </Card>
  )
}

// --- Chart ------------------------------------------------------------------

function ChartSection({
  data,
  loading,
  exerciseName,
}: {
  data: ProgressPoint[]
  loading: boolean
  exerciseName: string
}) {
  return (
    <Card>
      <CardHeader className="pb-0">
        <CardTitle className="flex items-center gap-2 text-base font-bold">
          <TrendingUp className="text-primary" />
          {exerciseName} volume
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="h-[300px] sm:h-[400px] flex items-center justify-center">
            <Skeleton className="h-full w-full" />
          </div>
        ) : data.length === 0 ? (
          <div className="h-[240px] flex flex-col items-center justify-center text-center gap-2">
            <Dumbbell className="text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No data for this exercise yet.
            </p>
          </div>
        ) : (
          <>
            <div className="h-[300px] sm:h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data}
                  margin={{ top: 10, right: 20, bottom: 8, left: 0 }}
                >
                  <CartesianGrid
                    stroke="currentColor"
                    className="text-border"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="dateMs"
                    type="number"
                    domain={["dataMin", "dataMax"]}
                    scale="time"
                    stroke="currentColor"
                    className="text-muted-foreground"
                    tick={{ fill: "currentColor", fontSize: 12 }}
                    tickFormatter={formatAxisDate}
                    tickMargin={8}
                    minTickGap={28}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="currentColor"
                    className="text-muted-foreground"
                    tick={{ fill: "currentColor", fontSize: 12 }}
                    tickMargin={8}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    width={36}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{
                      stroke: ACCENT,
                      strokeOpacity: 0.25,
                      strokeWidth: 1,
                    }}
                    offset={12}
                    allowEscapeViewBox={{ x: false, y: true }}
                    wrapperStyle={{ zIndex: 10, outline: "none" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="volume"
                    stroke={ACCENT}
                    strokeWidth={3}
                    dot={{ fill: ACCENT, r: 5, strokeWidth: 0 }}
                    activeDot={{ r: 7, fill: ACCENT, strokeWidth: 0 }}
                    isAnimationActive
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {data.length === 1 && (
              <p className="mt-3 text-xs text-muted-foreground text-center">
                Log more sessions to see your trend.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

type TooltipPayload = {
  payload: ProgressPoint
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: TooltipPayload[]
}) {
  if (!active || !payload || payload.length === 0) return null
  const point = payload[0].payload
  return (
    <div className="rounded-md border border-border bg-popover text-popover-foreground shadow-md px-3 py-2 text-xs space-y-1 min-w-[160px] max-w-[min(260px,calc(100vw-2rem))]">
      <p className="font-semibold text-foreground">
        {formatTooltipDate(point.date)}
      </p>
      <p className="tabular-nums">
        <span className="stat-number text-lg text-foreground">
          {point.volume}
        </span>
        <span className="ml-1 text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-semibold">
          volume
        </span>
      </p>
      <p className="text-muted-foreground break-words">
        {point.setCount} {point.setCount === 1 ? "set" : "sets"}:{" "}
        <span className="text-foreground font-semibold tabular-nums">
          {point.setBreakdown.join(", ")}
        </span>{" "}
        reps
      </p>
    </div>
  )
}

// --- States -----------------------------------------------------------------

function LoadingState() {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <Skeleton className="h-20" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-[320px] sm:h-[420px]" />
    </div>
  )
}

function EmptyNoWorkouts() {
  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Dumbbell className="text-primary" />
          No workouts logged yet
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Once you log your first set, your progress chart will show up here.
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
          Couldn't load progress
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

// --- Formatters / storage ---------------------------------------------------

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

function formatAxisDate(ms: number): string {
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return ""
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`
}

function formatTooltipDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const now = new Date()
  const base = `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`
  return d.getFullYear() === now.getFullYear()
    ? base
    : `${base}, ${d.getFullYear()}`
}

function safeRead(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeWrite(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // ignore quota / privacy-mode errors
  }
}
