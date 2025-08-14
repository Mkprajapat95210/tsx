import express from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs-extra'
import { fileURLToPath } from 'url'
import { convertZip } from './converter/index.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const upload = multer({ dest: path.join(__dirname, '../../tmp') })
const PORT = process.env.PORT || 4000

app.get('/health', (_req, res) => res.json({ ok: true }))

app.post('/convert', upload.single('project'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' })
    const zipPath = req.file.path
    const resultZip = await convertZip(zipPath)
    // stream the zip
    res.setHeader('Content-Type', 'application/zip')
    res.setHeader('Content-Disposition', 'attachment; filename="converted-react-tsx.zip"')
    fs.createReadStream(resultZip).pipe(res)
  } catch (e: any) {
    console.error(e)
    res.status(500).json({ error: e?.message || 'Conversion failed' })
  }
})

app.listen(PORT, () => {
  console.log(`Ultra Converter API running on http://localhost:${PORT}`)
})
