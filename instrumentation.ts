// instrumentation.ts: Starts the Workflow SDK's Postgres workers when the server starts, so saved runs and steps get processed.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.WORKFLOW_TARGET_WORLD === '@workflow/world-postgres') {
    const { getWorld } = await import('workflow/runtime')
    const world = await getWorld()
    await world.start?.()
  }
}