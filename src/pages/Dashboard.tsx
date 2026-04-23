import { Link } from "react-router-dom"
import { Dumbbell, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/hooks/useAuth"

export default function Dashboard() {
  const { user } = useAuth()
  const displayName = user?.email ?? "Athlete"

  return (
    <div className="space-y-8">
      <section>
        <p className="text-xs uppercase tracking-[0.2em] text-primary font-semibold mb-2">
          Welcome back
        </p>
        <h1
          className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-[0.95]"
          style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
        >
          {displayName}
        </h1>
        <p className="mt-3 text-muted-foreground text-base sm:text-lg">
          Ready to move? Log every rep while it's fresh.
        </p>
      </section>

      <Button
        asChild
        size="lg"
        className="w-full h-16 text-lg font-bold uppercase tracking-wide sm:w-auto sm:px-10"
      >
        <Link to="/workout/new">
          <Plus />
          Start New Workout
        </Link>
      </Button>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
            Recent Workouts
          </h2>
          <Link
            to="/history"
            className="text-sm text-primary font-semibold hover:underline underline-offset-4"
          >
            View all
          </Link>
        </div>

        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Dumbbell className="text-primary" />
              No workouts yet
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Your recent sessions will show up here once you log your first
            workout.
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
