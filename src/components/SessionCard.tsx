import { useMemo, useState } from "react"
import { ChevronDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  formatDuration,
  formatRelativeDate,
  formatTime,
} from "@/lib/dateFormatters"
import type {
  SessionWithSets,
  SetWithExercise,
} from "@/hooks/useWorkoutHistory"
import { cn } from "@/lib/utils"

type SessionCardProps = {
  session: SessionWithSets
  defaultExpanded?: boolean
}

export function SessionCard({
  session,
  defaultExpanded = false,
}: SessionCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)

  const isInProgress = session.finished_at === null

  const { totalSets, totalReps, exerciseNames, grouped } = useMemo(
    () => summarize(session.workout_sets),
    [session.workout_sets],
  )

  const exercisesLine =
    exerciseNames.length === 0
      ? "No exercises logged"
      : exerciseNames.length <= 3
      ? exerciseNames.join(", ")
      : `${exerciseNames.slice(0, 3).join(", ")} +${exerciseNames.length - 3} more`

  const detailsId = `session-${session.id}-details`

  const summaryAriaLabel = `${
    expanded ? "Collapse" : "Expand"
  } session from ${formatRelativeDate(session.started_at)}`

  return (
    <Card className="overflow-hidden py-0 gap-0 transition-colors hover:border-primary/40">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls={detailsId}
        aria-label={summaryAriaLabel}
        className="w-full text-left px-4 sm:px-5 py-4 min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display text-lg sm:text-xl font-black tracking-tight">
                {formatRelativeDate(session.started_at)}
              </span>
              {isInProgress ? (
                <Badge className="bg-primary text-primary-foreground uppercase tracking-[0.15em] text-[10px] font-bold">
                  <span
                    className="size-1.5 rounded-full bg-primary-foreground animate-pulse"
                    aria-hidden
                  />
                  In Progress
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="tabular-nums font-semibold text-xs"
                >
                  {formatDuration(session.started_at, session.finished_at)}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1 tabular-nums">
              Started {formatTime(session.started_at)}
              {session.finished_at &&
                ` · Finished ${formatTime(session.finished_at)}`}
            </p>
          </div>
          <ChevronDown
            className={cn(
              "shrink-0 text-muted-foreground transition-transform duration-200",
              expanded && "rotate-180 text-foreground",
            )}
            aria-hidden
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-3 sm:gap-4 text-left">
          <Stat label="Sets" value={totalSets} />
          <Stat label="Reps" value={totalReps} />
          <Stat
            label="Exercises"
            value={exerciseNames.length}
          />
        </div>

        <p
          className="mt-3 text-sm text-muted-foreground truncate"
          title={exerciseNames.join(", ")}
        >
          {exercisesLine}
        </p>
      </button>

      <div
        id={detailsId}
        className={cn(
          "grid transition-[grid-template-rows] duration-200 ease-out",
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <div className="px-4 sm:px-5 pb-4 border-t border-border pt-4 space-y-3">
            {grouped.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No sets were logged in this session.
              </p>
            ) : (
              grouped.map((group) => (
                <div key={group.exerciseId}>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <h3 className="font-bold text-sm tracking-tight">
                      {group.exerciseName}
                    </h3>
                    {group.muscleGroup && (
                      <span className="text-[10px] uppercase tracking-[0.2em] text-primary font-semibold">
                        {group.muscleGroup}
                      </span>
                    )}
                  </div>
                  <ul className="divide-y divide-border rounded-md bg-muted/30 px-3">
                    {group.sets.map((s) => (
                      <li
                        key={s.id}
                        className="py-2 flex items-center gap-2 sm:gap-3"
                      >
                        <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground font-semibold shrink-0">
                          Set {s.set_number}
                        </span>
                        <span className="stat-number text-xl text-foreground tabular-nums flex-1 text-right">
                          {s.reps}
                          <span className="ml-1 text-[10px] text-muted-foreground font-semibold tracking-wide uppercase">
                            reps
                          </span>
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                          {formatTime(s.logged_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="stat-number text-2xl sm:text-3xl text-foreground tabular-nums leading-none">
        {value}
      </p>
      <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1 font-semibold">
        {label}
      </p>
    </div>
  )
}

// --- Summarizers ------------------------------------------------------------

type ExerciseGroup = {
  exerciseId: string
  exerciseName: string
  muscleGroup: string | null
  sets: SetWithExercise[]
}

function summarize(sets: SetWithExercise[]) {
  let totalReps = 0
  const groupsById = new Map<string, ExerciseGroup>()
  const nameOrder: string[] = []

  for (const s of sets) {
    totalReps += s.reps
    const id = s.exercise_id
    const existing = groupsById.get(id)
    if (existing) {
      existing.sets.push(s)
    } else {
      const name = s.exercises?.name ?? "Unknown exercise"
      groupsById.set(id, {
        exerciseId: id,
        exerciseName: name,
        muscleGroup: s.exercises?.muscle_group ?? null,
        sets: [s],
      })
      nameOrder.push(name)
    }
  }

  return {
    totalSets: sets.length,
    totalReps,
    exerciseNames: nameOrder,
    grouped: Array.from(groupsById.values()),
  }
}
