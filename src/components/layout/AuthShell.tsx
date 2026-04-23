import type { ReactNode } from "react"

type AuthShellProps = {
  eyebrow?: string
  title: string
  subtitle?: string
  children: ReactNode
}

/**
 * Full-screen centered layout used for public auth pages (login, signup).
 * Leans into the athletic aesthetic: dark base, bold display headline,
 * tiny orange eyebrow tag above the title.
 */
export function AuthShell({
  eyebrow = "Calisthenics Tracker",
  title,
  subtitle,
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-full flex flex-col bg-background text-foreground">
      <div
        className="flex-1 flex items-center justify-center py-8 sm:py-16"
        style={{
          paddingTop: "max(2rem, env(safe-area-inset-top))",
          paddingBottom: "max(2rem, env(safe-area-inset-bottom))",
          paddingLeft: "max(1rem, env(safe-area-inset-left))",
          paddingRight: "max(1rem, env(safe-area-inset-right))",
        }}
      >
        <div className="w-full max-w-md">
          <div className="mb-8 text-center sm:text-left">
            <p className="text-xs uppercase tracking-[0.2em] text-primary font-semibold mb-3">
              {eyebrow}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight leading-[0.95]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-3 text-muted-foreground text-base sm:text-lg">
                {subtitle}
              </p>
            )}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
