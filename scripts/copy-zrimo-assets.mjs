// Copies @zrimo/viewer's runtime files (PDF worker, fonts, assets) into public/zrimo so the browser loads them from our own site.
import { cpSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const src = join(process.cwd(), 'node_modules', '@zrimo', 'viewer', 'dist')
const dest = join(process.cwd(), 'public', 'zrimo')

if (!existsSync(src)) {
  console.warn('[zrimo] @zrimo/viewer is not installed; skipping asset copy')
  process.exit(0)
}

rmSync(dest, { recursive: true, force: true }) // drop files from an older version
for (const dir of ['workers', 'fonts', 'assets']) {
  const from = join(src, dir)
  if (existsSync(from)) cpSync(from, join(dest, dir), { recursive: true, dereference: true })
}
console.log('[zrimo] viewer assets copied to public/zrimo')