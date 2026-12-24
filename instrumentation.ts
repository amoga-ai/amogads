// Next.js startup hook. Node-only code lives in instrumentation-node.ts and is loaded only on Node.js, so it never reaches the Edge (middleware) bundle.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startWorkflowWorld } = await import('./instrumentation-node')
    await startWorkflowWorld()
  }
}