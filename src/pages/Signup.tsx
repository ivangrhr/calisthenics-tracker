import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { AuthShell } from "@/components/layout/AuthShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/hooks/useAuth"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Signup() {
  const navigate = useNavigate()
  const { signUp, isAuthenticated, loading } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate("/dashboard", { replace: true })
    }
  }, [loading, isAuthenticated, navigate])

  function validate(): string | null {
    if (!email || !password || !confirm) {
      return "Please fill in every field."
    }
    if (!EMAIL_RE.test(email.trim())) {
      return "That doesn't look like a valid email."
    }
    if (password.length < 6) {
      return "Password must be at least 6 characters."
    }
    if (password !== confirm) {
      return "Passwords don't match."
    }
    return null
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)
    const { error: authError } = await signUp(email.trim(), password)
    setSubmitting(false)

    if (authError) {
      setError(authError)
      return
    }

    // Supabase auto-signs users in (unless email confirmation is enforced).
    // The onAuthStateChange listener in useAuth will pick up the session and
    // the effect above will redirect. We also navigate eagerly as a fallback.
    navigate("/dashboard", { replace: true })
  }

  return (
    <AuthShell
      title="Start your streak."
      subtitle="Track every set. Watch the numbers climb."
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm font-semibold">
            Email
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 text-base"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm font-semibold">
            Password
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12 text-base"
            required
            minLength={6}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm" className="text-sm font-semibold">
            Confirm password
          </Label>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            placeholder="Type it again"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="h-12 text-base"
            required
            minLength={6}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive-foreground"
          >
            {error}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full h-12 text-base font-bold uppercase tracking-wide"
          disabled={submitting}
        >
          {submitting ? "Creating account…" : "Create Account"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-primary font-semibold hover:underline underline-offset-4"
          >
            Log in
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
