import path from 'path'
import fs from 'fs-extra'
import AdmZip from 'adm-zip'
import fg from 'fast-glob'
import { nanoid } from 'nanoid'
import { transformHtmlToTsx } from './htmlToTsx.js'
import { migrateJsToHooks } from './jsToHooks.js'
import { copyAssets } from './assets.js'

export async function convertZip(zipPath: string): Promise<string> {
  const workDir = path.join(process.cwd(), 'work-' + nanoid(6))
  const legacyDir = path.join(workDir, 'legacy')
  const outDir = path.join(workDir, 'converted')
  await fs.ensureDir(legacyDir)
  await fs.ensureDir(outDir)

  // unzip legacy
  const zip = new AdmZip(zipPath)
  zip.extractAllTo(legacyDir, true)

  // scaffold Vite React TS app structure (minimal; install deps after download)
  await scaffoldViteProject(outDir)

  // copy assets (preserve /assets/**)
  await copyAssets(legacyDir, outDir)

  // convert HTML pages to TSX pages
  const htmlFiles = await fg(['**/*.html', '**/*.htm'], { cwd: legacyDir, dot: true, ignore: ['node_modules/**'] })
  for (const rel of htmlFiles) {
    const abs = path.join(legacyDir, rel)
    const tsx = await transformHtmlToTsx(abs)
    const base = path.parse(rel).name
    const pageOut = path.join(outDir, 'src/pages', `${pascal(base)}.tsx`)
    await fs.outputFile(pageOut, tsx, 'utf-8')
  }

  // move CSS into src/styles and import in main.tsx (append imports)
  const cssFiles = await fg(['**/*.css'], { cwd: legacyDir, dot: true, ignore: ['node_modules/**'] })
  const cssImports: string[] = []
  for (const rel of cssFiles) {
    const abs = path.join(legacyDir, rel)
    const dest = path.join(outDir, 'src/styles', rel.replace(/\\/g, '/'))
    await fs.copy(abs, dest)
    const importPath = './styles/' + rel.replace(/\\/g, '/')
    cssImports.push(importPath.startsWith('./styles/') ? importPath : './styles/' + rel)
  }
  // append imports to main.tsx
  const mainPath = path.join(outDir, 'src/main.tsx')
  let mainSrc = await fs.readFile(mainPath, 'utf-8')
  for (const imp of cssImports) mainSrc = mainSrc.replace('//__CSS__', `import '${imp}';\n//__CSS__`)
  await fs.writeFile(mainPath, mainSrc, 'utf-8')

  // JS to hooks/effects
  const jsFiles = await fg(['**/*.js'], { cwd: legacyDir, dot: true, ignore: ['node_modules/**'] })
  for (const rel of jsFiles) {
    const abs = path.join(legacyDir, rel)
    const outHooks = path.join(outDir, 'src/legacy', rel.replace(/\.js$/, '.ts'))
    const code = await migrateJsToHooks(await fs.readFile(abs, 'utf-8'), rel)
    await fs.outputFile(outHooks, code, 'utf-8')
  }

  // write simple routes mapping for each page
  await createRoutes(outDir)

  // zip output
  const outZip = path.join(workDir, 'converted-react-tsx.zip')
  const out = new AdmZip()
  out.addLocalFolder(outDir)
  out.writeZip(outZip)
  return outZip
}

function pascal(name: string) {
  return name
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0].toUpperCase() + w.slice(1))
    .join('')
}

async function scaffoldViteProject(outDir: string) {
  // minimal Vite + React + TS skeleton (without installing deps)
  await fs.outputFile(path.join(outDir, 'index.html'), `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Converted App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
  `.trimStart())

  await fs.outputFile(path.join(outDir, 'package.json'), JSON.stringify({
    name: "converted-vite-react-ts",
    private: true,
    version: "1.0.0",
    scripts: {
      dev: "vite",
      build: "vite build",
      preview: "vite preview"
    },
    dependencies: {
      react: "^18.2.0",
      "react-dom": "^18.2.0",
      "react-router-dom": "^6.26.0",
      classnames: "^2.5.1",
      "framer-motion": "^11.0.0"
    },
    devDependencies: {
      "@types/react": "^18.2.66",
      "@types/react-dom": "^18.2.22",
      typescript: "^5.4.5",
      vite: "^5.2.0",
      "@vitejs/plugin-react": "^4.2.0"
    }
  }, null, 2))

  await fs.outputFile(path.join(outDir, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      target: "ES2022",
      useDefineForClassFields: true,
      lib: ["ES2022", "DOM", "DOM.Iterable"],
      module: "ESNext",
      skipLibCheck: true,
      moduleResolution: "bundler",
      resolveJsonModule: true,
      isolatedModules: true,
      noEmit: true,
      jsx: "react-jsx",
      strict: true
    },
    include: ["src"]
  }, null, 2))

  await fs.outputFile(path.join(outDir, 'vite.config.ts'), `
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: { sourcemap: true, assetsDir: 'assets' }
})
  `.trimStart())

  // src
  await fs.outputFile(path.join(outDir, 'src/main.tsx'), `
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
// __CSS__ (legacy CSS imports injected here)
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
  `.trimStart())

  await fs.outputFile(path.join(outDir, 'src/App.tsx'), `
import React from 'react'
import RoutesView from './routes'
export default function App() {
  return <RoutesView />
}
  `.trimStart())

  await fs.outputFile(path.join(outDir, 'src/routes.tsx'), `
import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'

// Auto-generated pages will be imported here
// Placeholders; real pages will be created from your legacy HTML
const Placeholder = () => <div style={{padding: 24}}>Pages will appear after conversion.</div>

export default function RoutesView() {
  return (
    <Routes>
      <Route path="/" element={<Placeholder />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
  `.trimStart())

  await fs.ensureDir(path.join(outDir, 'public/assets'))
  await fs.ensureDir(path.join(outDir, 'src/pages'))
  await fs.ensureDir(path.join(outDir, 'src/styles'))
  await fs.ensureDir(path.join(outDir, 'src/legacy'))
}

async function createRoutes(outDir: string) {
  const pagesDir = path.join(outDir, 'src/pages')
  const files = (await fs.readdir(pagesDir)).filter(f => f.endsWith('.tsx'))
  const imports = files.map(f => {
    const name = f.replace(/\.tsx$/, '')
    return `import ${name} from './pages/${name}'`
  }).join('\n')
  const routes = files.map(f => {
    const name = f.replace(/\.tsx$/, '')
    const route = '/' + name.toLowerCase()
    const pathSeg = name.toLowerCase() === 'index' ? '/' : route
    return `      <Route path="${pathSeg}" element={<${name} />} />`
  }).join('\n')

  const src = `
import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
${imports}

export default function RoutesView() {
  return (
    <Routes>
${routes || '      <Route path="/" element={<div /> } />'}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
  `.trimStart()

  await fs.writeFile(path.join(outDir, 'src/routes.tsx'), src, 'utf-8')
}
