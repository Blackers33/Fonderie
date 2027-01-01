import { eq } from 'drizzle-orm'
import { db } from '@/lib/db/client'
import { workoutSets } from '@/lib/db/schema'

// Enregistré tout de suite : une séance interrompue garde ses séries cochées
export function updateSetCompleted(setId: string, completed: boolean) {
  db.update(workoutSets).set({ completed }).where(eq(workoutSets.id, setId)).run()
}
