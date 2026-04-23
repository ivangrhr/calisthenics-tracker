import { Navigate, Outlet, useLocation } from "react-router-dom"
import type { ReactNode } from "react"
import { useAuth } from "@/hooks/useAuth"

type ProtectedRouteProps = {
  children?: ReactNode
}

/**
 * Guards routes that require authentication. Shows a small loading state
 * while the initial session resolves so signed-in users don't flicker to
 * /login. Can wrap children directly or be used as a layout route (renders
 * <Outlet /> when used without children).
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center bg-background">
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children ? <>{children}</> : <Outlet />
}
