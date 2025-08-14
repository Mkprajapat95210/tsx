import React, { useState } from 'react'

export default function Upload() {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [blobUrl, setBlobUrl] = useState<string | null>(null)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    setBusy(true); setError(null); setBlobUrl(null)
    const fd = new FormData()
    fd.append('project', file)
    try {
      const res = await fetch('http://localhost:4000/convert', { method: 'POST', body: fd })
      if (!res.ok) throw new Error('Conversion failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      setBlobUrl(url)
    } catch (e: any) {
      setError(e?.message || 'Failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="upload">
      <form onSubmit={onSubmit}>
        <label className="file">
          <input type="file" accept=".zip" onChange={e => setFile(e.target.files?.[0] || null)} />
        </label>
        <button disabled={!file || busy}>{busy ? 'Converting…' : 'Convert to React + TS'}</button>
      </form>

      {error && <div className="error">Error: {error}</div>}
      {blobUrl && (
        <a className="download" href={blobUrl} download="converted-react-tsx.zip">Download Converted Project</a>
      )}

      <details>
        <summary>How it works</summary>
        <ol>
          <li>Uploads your zip to the local API</li>
          <li>Unzips, converts HTML→TSX, copies assets, migrates common jQuery→hooks</li>
          <li>Returns a Vite React TS project zip</li>
        </ol>
      </details>
    </section>
  )
}
