/**
 * Heuristic jQuery → React migration.
 * - Wraps common patterns into hooks/effects
 * - Leaves complex logic as-is in a function you can import & call from pages
 * This is intentionally conservative to preserve behavior.
 */
export async function migrateJsToHooks(source: string, relPath: string): Promise<string> {
  // Very lightweight transforms for common jQuery idioms
  let transformed = source

  // $(function() { ... }) → export function legacyInit() { ... }
  transformed = transformed.replace(/\$\(function\s*\(\)\s*\{([\s\S]*?)\}\);?/g, (_m, body) => {
    return `export function legacyInit_${safe(relPath)}() {\n${body}\n}\n`
  })

  // $('.sel').on('click', fn) → document.addEventListener with delegation (left as-is)
  transformed = transformed.replace(/\$\(['\"]([^'\"]+)['\"]\)\.on\(['\"]click['\"],\s*function\s*\(\)\s*\{([\s\S]*?)\}\);?/g,
    (_m, sel, body) => {
      return `document.addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest('${sel}'); if (!t) return; (function(){${body}})() })\n`
    }
  )

  // toggleClass heuristic
  transformed = transformed.replace(/\$\(['\"]([^'\"]+)['\"]\)\.toggleClass\(['\"]([^'\"]+)['\"]\);?/g,
    (_m, sel, cls) => `document.querySelectorAll('${sel}').forEach(el=>el.classList.toggle('${cls}'))\n`
  )

  // $.get(url, cb) → fetch
  transformed = transformed.replace(/\$\.get\(([^,]+),\s*([^\)]+)\);?/g,
    (_m, url, cb) => `(async()=>{const r=await fetch(${url}); const d=await r.json(); (${cb})(d)})()\n`
  )

  return `// Auto-migrated from ${relPath}
${transformed}
`
}

function safe(p: string) {
  return p.replace(/[^a-zA-Z0-9_]/g, '_')
}
