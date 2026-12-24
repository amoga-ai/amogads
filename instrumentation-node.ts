// Node.js-only startup: starts the Postgres workflow world once its database really answers; retries in the background and never crashes the app.
const MAX_DELAY_MS = 30_000
const PROBE_TIMEOUT_MS = 5_000

// 2s, 4s, 6s … up to 30s between attempts
const backoff = (attempt: number) => Math.min(MAX_DELAY_MS, 2_000 * attempt)

// Error text for logs only (never the connection string, which holds the password)
const reason = (err: unknown) => (err instanceof Error ? err.message : String(err))

// Runs fn later without keeping the process alive just for this timer
const later = (fn: () => void, ms: number) => {
  setTimeout(fn, ms).unref?.()
}

// One short connection: connect, run "select 1", always close. Throws if the database can't answer.
async function checkDatabase(connectionString: string): Promise<void> {
  const { Client } = await import('pg')
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: PROBE_TIMEOUT_MS,
    query_timeout: PROBE_TIMEOUT_MS,
  })
  // Errors are handled by the awaits below; this stops a stray 'error' event from crashing the process
  client.on('error', () => {})
  try {
    await client.connect()
    await client.query('select 1')
  } finally {
    await client.end().catch(() => {})
  }
}

export async function startWorkflowWorld() {
  // Only when this app runs its own Postgres world (local / self-hosted); on Vercel this is unset
  if (process.env.WORKFLOW_TARGET_WORLD !== '@workflow/world-postgres') return

  // Run once per process, even if dev reloads this file
  const g = globalThis as typeof globalThis & { __workflowWorldBoot?: boolean }
  if (g.__workflowWorldBoot) return
  g.__workflowWorldBoot = true

  const url = process.env.WORKFLOW_POSTGRES_URL?.trim()
  if (!url) {
    console.error('[workflow] WORKFLOW_POSTGRES_URL is not set, so workflows will not run')
    return
  }

  // Step 2: create and start the world (only after the database answered)
  const startWorld = async (attempt = 1): Promise<void> => {
    try {
      const { getWorld } = await import('workflow/runtime')
      const world = await getWorld()
      await world.start?.()
      console.log('[workflow] Postgres world started')
    } catch (err) {
      const delay = backoff(attempt)
      console.error(`[workflow] could not start the Postgres world (attempt ${attempt}), retrying in ${delay / 1000}s: ${reason(err)}`)
      later(() => void startWorld(attempt + 1), delay)
    }
  }

  // Step 1: wait until the database really answers queries
  const waitForDatabase = async (attempt = 1): Promise<void> => {
    try {
      await checkDatabase(url)
    } catch (err) {
      const delay = backoff(attempt)
      console.error(`[workflow] database not ready (attempt ${attempt}), retrying in ${delay / 1000}s: ${reason(err)}`)
      later(() => void waitForDatabase(attempt + 1), delay)
      return
    }
    await startWorld()
  }

  void waitForDatabase() // don't block or crash app startup
}