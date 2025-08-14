# Ultra Advanced Legacy → TSX React Converter (Fullstack)

A production-ready **fullstack tool** that converts a legacy **HTML/CSS/JS + jQuery** project into a modern **Vite + React + TypeScript** app with **asset parity** and **functional fidelity**.

## What it does
- Upload your legacy project zip
- Server unpacks and analyzes files
- Converts HTML pages → TSX components, preserves classes/ids
- Copies CSS verbatim and preserves `/assets/**` references
- Attempts jQuery → React migration for common patterns (document ready, click handlers, toggleClass, basic AJAX)
- Builds a Vite React TS project with routes and components
- Returns a **ready-to-run zip**

> NOTE: Complex, highly-custom jQuery logic is placed into scaffolded hooks/effects with TODOs so you can finish edge cases safely, **while preserving behavior**.

## Quick Start
```bash
# 1) Install server
cd server
npm i
npm run dev   # starts API at http://localhost:4000

# 2) Install client
cd ../client
npm i
npm run dev   # starts UI at http://localhost:5173

# 3) Open the client, upload your legacy zip, download the converted project zip
```

## Build for production
```bash
# Server
cd server && npm run build && npm run start

# Client
cd ../client && npm run build && npm run preview
```

## Tech
- Server: Node, Express, TypeScript, Multer, JS/TS AST tools (Acorn/ESTree via `acorn`), HTML parsing (Cheerio), Zip (`adm-zip`)
- Client: Vite, React, TypeScript
