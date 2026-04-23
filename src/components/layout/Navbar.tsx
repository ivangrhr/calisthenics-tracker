import { useState } from "react"
import { NavLink, useNavigate } from "react-router-dom"
import { LogOut, Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { cn } from "@/lib/utils"

const links = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/workout/new", label: "New Workout" },
  { to: "/history", label: "History" },
  { to: "/progress", label: "Progress" },
]

export function Navbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleSignOut() {
    await signOut()
    navigate("/login", { replace: true })
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "px-3 py-2 rounded-md text-sm font-semibold transition-colors",
      "text-muted-foreground hover:text-foreground hover:bg-accent",
      isActive && "text-foreground bg-accent",
    )

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
        <NavLink
          to="/dashboard"
          className="font-display text-lg font-black tracking-tight shrink-0"
          onClick={() => setMobileOpen(false)}
        >
          CALI<span className="text-primary">.</span>TRACKER
        </NavLink>

        <nav className="hidden md:flex items-center gap-1">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={navLinkClass} end>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user?.email && (
            <span
              className="text-xs text-muted-foreground max-w-[180px] truncate"
              title={user.email}
            >
              {user.email}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            className="h-9"
          >
            <LogOut />
            Logout
          </Button>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X /> : <Menu />}
        </Button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background">
          <nav className="mx-auto max-w-5xl px-4 py-3 flex flex-col gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    "px-3 py-3 rounded-md text-base font-semibold transition-colors",
                    "text-muted-foreground hover:text-foreground hover:bg-accent",
                    isActive && "text-foreground bg-accent",
                  )
                }
                onClick={() => setMobileOpen(false)}
                end
              >
                {link.label}
              </NavLink>
            ))}
            <div className="mt-2 pt-3 border-t border-border flex items-center justify-between gap-2">
              {user?.email && (
                <span
                  className="text-xs text-muted-foreground truncate"
                  title={user.email}
                >
                  {user.email}
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMobileOpen(false)
                  void handleSignOut()
                }}
              >
                <LogOut />
                Logout
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
