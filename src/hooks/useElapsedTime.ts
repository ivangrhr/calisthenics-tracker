import { useEffect, useState } from "react"

/**
 * Returns the time in seconds elapsed since `startIso`, updated every
 * second. Returns 0 and stops ticking when `startIso` is null.
 */
export function useElapsedTime(startIso: string | null): number {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (!startIso) {
      setSeconds(0)
      return
    }

    const startMs = new Date(startIso).getTime()
    const tick = () => {
      setSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)))
    }

    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [startIso])

  return seconds
}

/** Format seconds as MM:SS (or HH:MM:SS after an hour). */
export function formatElapsed(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(s / 3600)
  const minutes = Math.floor((s % 3600) / 60)
  const seconds = s % 60

  const pad = (n: number) => n.toString().padStart(2, "0")

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}
