// Starts the Postgres workflow world (job worker) on boot; retries in the background so a DB outage never crashes the app.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.WORKFLOW_TARGET_WORLD !== '@workflow/world-postgres') return

  const { getWorld } = await import('workflow/runtime')

  const start = async (attempt = 1): Promise<void> => {
    try {
      const world = await getWorld()
      await world.start?.()
      console.log('[workflow] Postgres world started')
    } catch (err) {
      const delay = Math.min(30_000, 2_000 * attempt)
      console.error(
        `[workflow] could not start the Postgres world (attempt ${attempt}), retrying in ${delay / 1000}s:`,
        (err as Error).message,
      )
      setTimeout(() => void start(attempt + 1), delay).unref?.()
    }
  }

  void start() // don't block or crash app startup
}