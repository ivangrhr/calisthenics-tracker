/**
 * Thin wrapper around fetch for calling n8n webhook endpoints.
 *
 * All write operations (start workout, log set, finish workout) go through
 * n8n so the backend can enforce validation and trigger side effects like
 * PR detection, stats calculation, and notifications later.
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

/**
 * Call an n8n webhook. Pass a path (with leading slash) such as "/log-set".
 * Returns parsed JSON, or `undefined` if the response has no body.
 */
export async function fetchN8n<TResponse = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<TResponse> {
  if (!BASE_URL) {
    throw new Error(
      "VITE_N8N_WEBHOOK_BASE_URL is not set. Add it to .env.local.",
    )
  }

  const url = `${BASE_URL.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`

  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  })

  const text = await res.text()
  const body = text ? safeJsonParse(text) : undefined

  if (!res.ok) {
    throw new ApiError(
      `n8n request failed: ${res.status} ${res.statusText}`,
      res.status,
      body,
    )
  }

  return body as TResponse
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
