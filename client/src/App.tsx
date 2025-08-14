import React from 'react'
import Upload from './pages/Upload'

export default function App() {
  return (
    <div className="app">
      <header className="header">
        <h1>Ultra Advanced Legacy → TSX Converter</h1>
        <p>Upload your legacy project zip. Get a Vite + React + TypeScript app back.</p>
      </header>
      <Upload />
      <footer className="footer">
        <small>Runs locally against your API at <code>http://localhost:4000</code></small>
      </footer>
    </div>
  )
}
