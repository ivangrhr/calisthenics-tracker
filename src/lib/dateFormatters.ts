/**
 * Small, dependency-free date helpers for the history view.
 * Everything uses the user's local timezone via the Date API.
 */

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

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function daysBetween(a: Date, b: Date): number {
  const MS_PER_DAY = 24 * 60 * 60 * 1000
  return Math.round(
    (startOfLocalDay(a).getTime() - startOfLocalDay(b).getTime()) / MS_PER_DAY,
  )
}

/**
 * "Today", "Yesterday", "N days ago", or "MMM d, yyyy" for older dates.
 * Uses whole local-day differences so the result doesn't change based on
 * clock time within the same calendar day.
 */
export function formatRelativeDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""

  const now = new Date()
  const diffDays = daysBetween(now, d)

  if (diffDays <= 0) return "Today"
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 7) return `${diffDays} days ago`

  const year = d.getFullYear()
  const month = MONTH_SHORT[d.getMonth()]
  const day = d.getDate()

  if (year === now.getFullYear()) {
    return `${month} ${day}`
  }
  return `${month} ${day}, ${year}`
}

/**
 * Human-readable duration between two ISO timestamps.
 * - `"In progress"` when `endIso` is null.
 * - `"Xm"` when under an hour.
 * - `"Xh Ym"` (or `"Xh"` when minutes are zero) for longer sessions.
 * - Clamps negative durations to 0m.
 */
export function formatDuration(
  startIso: string,
  endIso: string | null,
): string {
  if (!endIso) return "In progress"
  const startMs = new Date(startIso).getTime()
  const endMs = new Date(endIso).getTime()
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return ""

  const totalMinutes = Math.max(0, Math.floor((endMs - startMs) / 60000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours === 0) return `${minutes}m`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${minutes}m`
}

/** 24-hour `HH:MM` formatted for the user's locale/timezone. */
export function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
}
