/**
 * Typed wrappers around the n8n webhook endpoints.
 *
 * All write operations (start workout, log set, finish workout) go through
 * n8n so the backend can enforce validation and trigger side effects like
 * PR detection, stats calculation, and notifications later.
 *
 * Frontend function arguments use camelCase; the backend expects snake_case.
 * The mapping happens here so the rest of the app stays camelCase-idiomatic.
 */

const BASE_URL = import.meta.env.VITE_N8N_WEBHOOK_BASE_URL ?? ""

export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(message: string, status: number, body: unknown) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.body = body
  }
}

// --- Response types ---------------------------------------------------------

export type StartWorkoutResponse = {
  session_id: string
  started_at: string
  status: string
}

export type LogSetResponse = {
  set_id: string
  session_id: string
  exercise_id: string
  set_number: number
  reps: number
  logged_at: string
}

export type FinishWorkoutResponse = {
  session_id: string
  finished_at: string
  status: string
}

// --- Public API -------------------------------------------------------------

export async function startWorkout(
  userId: string,
): Promise<StartWorkoutResponse> {
  return postJson<StartWorkoutResponse>("/workout/start", {
    user_id: userId,
  }, "Failed to start workout")
}

export async function logSet(payload: {
  sessionId: string
  exerciseId: string
  setNumber: number
  reps: number
}): Promise<LogSetResponse> {
  return postJson<LogSetResponse>(
    "/workout/log-set",
    {
      session_id: payload.sessionId,
      exercise_id: payload.exerciseId,
      set_number: payload.setNumber,
      reps: payload.reps,
    },
    "Failed to log set",
  )
}

export async function finishWorkout(
  sessionId: string,
): Promise<FinishWorkoutResponse> {
  return postJson<FinishWorkoutResponse>(
    "/workout/finish",
    { session_id: sessionId },
    "Failed to finish workout",
  )
}

// --- Generic fetch helper ---------------------------------------------------

/**
 * Low-level escape hatch for calling arbitrary n8n webhooks. Prefer the
 * typed wrappers above for known endpoints.
 */
export async function fetchN8n<TResponse = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<TResponse> {
  const res = await request(path, options)
  return (await parseBody(res)) as TResponse
}

// --- Internals --------------------------------------------------------------

async function postJson<T>(
  path: string,
  body: unknown,
  errorLabel: string,
): Promise<T> {
  let res: Response
  try {
    res = await request(path, {
      method: "POST",
      body: JSON.stringify(body),
    })
  } catch (err) {
    // Network failure (offline, DNS, CORS preflight error, etc.)
    throw new ApiError(
      `${errorLabel}: network error${err instanceof Error ? ` (${err.message})` : ""}`,
      0,
      null,
    )
  }

  const parsed = await parseBody(res)

  if (!res.ok) {
    throw new ApiError(
      `${errorLabel}: ${res.status} ${res.statusText}`.trim(),
      res.status,
      parsed,
    )
  }

  return parsed as T
}

async function request(path: string, options: RequestInit): Promise<Response> {
  if (!BASE_URL) {
    throw new Error(
      "VITE_N8N_WEBHOOK_BASE_URL is not set. Add it to .env.local.",
    )
  }

  const url = `${BASE_URL.replace(/\/$/, "")}${
    path.startsWith("/") ? path : `/${path}`
  }`

  return fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  })
}

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
