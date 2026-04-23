import { Outlet } from "react-router-dom"
import { Navbar } from "./Navbar"

export function AppShell() {
  return (
    <div className="min-h-full flex flex-col bg-background text-foreground">
      <Navbar />
      <main
        className="flex-1 w-full mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-10"
        style={{
          paddingLeft: "max(1rem, env(safe-area-inset-left))",
          paddingRight: "max(1rem, env(safe-area-inset-right))",
          paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
        }}
      >
        <Outlet />
      </main>
    </div>
  )
}
