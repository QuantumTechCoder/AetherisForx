<div align="center">

# AETHERISFORX

**A minimalist, keyboard-first daily command center.**  
100% client-side. Offline-ready PWA. Zero-bloat Geist monochrome UI.

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-000000?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-000000?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-000000?style=flat-square&logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Offline%20Ready-000000?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-000000?style=flat-square)

</div>

---

## Overview

**AetherisForx** replaces bloated productivity suites with a single-screen, distraction-free workspace designed to feel like a native OS utility. Everything lives locally in IndexedDB with zero servers, zero accounts, and sub-100 KB core bundle weight.

Press `Cmd / Ctrl + K` at any time to switch views, toggle Dark/Light monochrome themes, switch between 3D Ambient and 2D Eco Mode, or sync your data to a local `.json` file.

---

## Core Views

### 1. Daily Scratchpad (`1`)
- Monospace Markdown editor with **Raw**, **Split**, and **Preview** modes.
- Auto-saved and auto-archived by date (`YYYY-MM-DD`) in IndexedDB.
- Instant client-side search across all past daily notes.

### 2. Micro-Kanban (`2`)
- Crisp 3-column board: **Today**, **In Progress**, and **Done**.
- Built for pure keyboard flow—navigate, create, edit, move, and delete tasks without touching the mouse.

### 3. Deep Work Timer (`3`)
- Pomodoro timer (`25m` / `50m` / `90m`) with session tracking and harmonic completion chime.
- **Zero-Asset Web Audio Synthesizer**: Pre-buffered 4-second looping **Brown Noise** and **Pink Noise** using virtually 0% CPU.
- **Lazy Three.js Ambient Orb**: Code-split 3D wireframe + particle halo, capped at 30 FPS, auto-paused on hidden tabs, and fully disposed from GPU/RAM when leaving the timer view.

---

## Keyboard Shortcuts

| Context | Shortcut | Action |
| :--- | :--- | :--- |
| **Global** | `Cmd / Ctrl + K` | Open Command Palette |
| **Global** | `1` / `2` / `3` | Switch to Scratchpad / Kanban / Deep Work |
| **Kanban** | `h` `j` `k` `l` or `Arrows` | Navigate columns and tasks |
| **Kanban** | `Shift + Left / Right` or `1` `2` `3` | Move focused task between columns |
| **Kanban** | `n` | Create new task |
| **Kanban** | `Enter` | Edit focused task |
| **Kanban** | `x` or `Backspace` | Delete focused task |
| **Timer** | `Space` | Start / Pause timer |
| **Timer** | `R` | Reset timer |

---

## Architecture & Performance

- **Core Bundle**: `89.64 kB` gzipped JS + `2.06 kB` gzipped CSS.
- **Storage**: `idb-keyval` (IndexedDB) for zero-latency persistence across thousands of notes and tasks.
- **Cross-Device Sync (No Backend)**: Export/Import `.json` backups anywhere, or link a local file via the **File System Access API** (e.g. inside iCloud Drive, Google Drive, or Dropbox) for automatic local sync.
- **Offline PWA**: Powered by `vite-plugin-pwa` (Workbox) with local `Geist` and `Geist Mono` variable fonts precached for instant offline startup.
- **2D Eco Mode**: Disable WebGL completely via `Cmd / Ctrl + K` for maximum battery life.

---

## Quick Start

```bash
git clone https://github.com/QuantumTechCoder/AetherisForx.git
cd AetherisForx
npm install
npm run dev
```

### Build & Test

```bash
npm test        # Run Vitest unit tests
npm run build   # Type-check and build production PWA in dist/
npm run preview # Preview production build locally
```

---

## License

[MIT](LICENSE)
