import path from 'path'
import fs from 'fs-extra'
import fg from 'fast-glob'

export async function copyAssets(legacyDir: string, outDir: string) {
  // Copy legacy /assets/** to converted/public/assets to preserve URLs
  const assetsRoot = path.join(outDir, 'public/assets')
  await fs.ensureDir(assetsRoot)

  // If legacy already has /assets at root, copy it as-is
  const candidates = ['assets', 'static/assets', 'public/assets']
  let copied = false
  for (const c of candidates) {
    const src = path.join(legacyDir, c)
    if (await fs.pathExists(src)) {
      await fs.copy(src, assetsRoot)
      copied = true
    }
  }

  if (!copied) {
    // Fallback: copy common asset extensions from legacy into assets/
    const files = await fg(['**/*.{png,jpg,jpeg,gif,webp,avif,svg,woff,woff2,ttf,otf,mp4,webm,ico}'], { cwd: legacyDir, dot: true })
    for (const rel of files) {
      const src = path.join(legacyDir, rel)
      const dest = path.join(assetsRoot, rel)
      await fs.ensureDir(path.dirname(dest))
      await fs.copy(src, dest)
    }
  }
}
