/**
 * TypeScript types for the Supabase schema.
 *
 * Schema tables (already created in Supabase):
 *   - exercises
 *   - workout_sessions
 *   - workout_sets
 *
 * These types are structured in the shape @supabase/supabase-js expects
 * so they can be passed to `createClient<Database>()`.
 */

export type Exercise = {
  id: string
  name: string
  muscle_group: string
  difficulty_level: string | null
  created_at: string
}

export type WorkoutSession = {
  id: string
  user_id: string
  started_at: string
  finished_at: string | null
  notes: string | null
}

export type WorkoutSet = {
  id: string
  session_id: string
  exercise_id: string
  set_number: number
  reps: number
  difficulty_rating: number | null
  logged_at: string
}

export type Database = {
  public: {
    Tables: {
      exercises: {
        Row: Exercise
        Insert: Omit<Exercise, "id" | "created_at"> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Omit<Exercise, "id">>
      }
      workout_sessions: {
        Row: WorkoutSession
        Insert: Omit<WorkoutSession, "id"> & { id?: string }
        Update: Partial<Omit<WorkoutSession, "id">>
      }
      workout_sets: {
        Row: WorkoutSet
        Insert: Omit<WorkoutSet, "id" | "logged_at"> & {
          id?: string
          logged_at?: string
        }
        Update: Partial<Omit<WorkoutSet, "id">>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
