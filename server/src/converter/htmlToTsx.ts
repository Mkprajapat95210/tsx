import fs from 'fs-extra'
import path from 'path'
import * as cheerio from 'cheerio'

// Basic HTML → TSX transformer preserving classes/ids and inner markup
export async function transformHtmlToTsx(htmlPath: string): Promise<string> {
  const raw = await fs.readFile(htmlPath, 'utf-8')
  const $ = cheerio.load(raw, { decodeEntities: false })

  // Use body content; head assets are handled globally
  const body = $('body').length ? $('body').html() || '' : $.root().html() || ''

  // Replace attributes to JSX-friendly
  const jsx = body
    .replace(/ class=/g, ' className=')
    .replace(/ for=/g, ' htmlFor=')
    .replace(/ tabindex=/g, ' tabIndex=')
    .replace(/ autoplay/g, ' autoPlay')
    .replace(/ maxlength=/g, ' maxLength=')
    .replace(/ contenteditable=/g, ' contentEditable=')

  const name = path.parse(htmlPath).name
  const compName = pascal(name)

  return `
import React, { useEffect } from 'react'

/**
 * Auto-converted from ${path.basename(htmlPath)}.
 * NOTE: Ensure styles from legacy CSS are imported in src/main.tsx
 * Any legacy inline scripts are migrated into src/legacy/*.ts and can be wired here if needed.
 */
export default function ${compName}() {
  useEffect(() => {
    // TODO: if this page had page-specific JS, initialize it here.
    // Example: legacyInit_${compName}?.()
  }, [])

  return (
    <div id="${name}-page" className="page ${name}"
      dangerouslySetInnerHTML={{ __html: \`${escapeTpl(jsx)}\` }} />
  )
}
`
}

function escapeTpl(s: string) {
  return s.replace(/`/g, '\`').replace(/\$/g, '\\$')
}

function pascal(name: string) {
  return name
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0].toUpperCase() + w.slice(1))
    .join('')
}
