# SafeGuard 🛡️

**A local, privacy-first storage analyzer and cleaner for developers.**

SafeGuard helps you understand exactly what's consuming your disk space — from bloated `node_modules` trees to hidden app caches — and safely reclaim it, all without sending a single byte to the cloud.

---

## Why SafeGuard?

Developer machines accumulate gigabytes of invisible clutter: build artifacts, framework caches, dependency trees, and application logs that silently pile up over time. Standard OS tools tell you *how much* space is used. SafeGuard tells you *why* — and what you can safely remove.

---

## Features

### 🔍 Deep Folder Scanning
Recursively traverses any directory path, calculates size distributions, and presents child directories ranked by storage impact. Instantly surface the heaviest offenders in any project.

### 💡 Contextual Explanations
SafeGuard doesn't just show sizes — it explains what each directory *is*. Standard folders like `.git`, `node_modules`, `.next`, `dist`, and `__pycache__` are identified with plain-English descriptions and a clear safe-to-delete assessment.

### 📱 Connected App Footprinting
Detects installed applications (Google Chrome, VS Code, Discord, Spotify, NPM, Python pip) and surfaces their hidden `AppData` and cache footprints — the ones that never show up in "Add or Remove Programs."

### 📂 One-Click Path Finder
Opens your native file manager (Windows Explorer, macOS Finder, or Linux file manager) directly at any scanned folder — no manual navigation required.

### 🧹 Quick Clean Center
A dedicated panel to wipe safe-to-delete caches, temp files, and build artifacts in a single action. Reclaim gigabytes in seconds.

### 🛡️ System Protection Safeguards
Deletion operations are protected by a hard exclusion list. Critical paths — `C:\`, `C:\Windows`, system directories, and root user folders — are blocked at the API level, not just the UI.

---

## Tech Stack

```
┌──────────────────────────────┐
│        React Frontend        │  ← Vite + Glassmorphic CSS
│       (localhost:3000)       │
└──────────────┬───────────────┘
               │  HTTP / REST
               ▼
┌──────────────────────────────┐
│    Express / Node.js API     │
│       (localhost:5000)       │
└──────┬───────────────┬───────┘
       │               │
  fs / path     child_process
       │               │
       ▼               ▼
 File System      OS Utilities
                (Explorer / Finder / rm)
```

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Lucide Icons, CSS Grid / Flexbox |
| Backend | Node.js, Express, CORS |
| OS Integration | `child_process` — native file manager launchers, safe delete |

---

## Project Structure

```
safeguard/
├── backend/
│   ├── server.js          # Core API — scanning, cleaning, OS integrations
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Main dashboard and state controller
│   │   ├── index.css      # Glassmorphic design tokens
│   │   └── main.jsx       # React entry point
│   ├── index.html
│   ├── vite.config.js     # Dev server + API proxy config
│   └── package.json
├── package.json           # Workspace root — concurrent dev runner
└── README.md
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- npm

### Installation

Clone the repository and install all dependencies in one command:

```bash
git clone https://github.com/NibinBijuCheriyan/SafeGuard.git
cd SafeGuard
npm run install-all
```

### Running Locally

```bash
npm run dev
```

This starts both servers concurrently:

| Service | URL |
|---|---|
| React Frontend | http://localhost:3000 |
| Express API | http://localhost:5000 |

---

## Safety & Privacy

SafeGuard is built with a safety-first philosophy.

- **No network requests.** Everything runs locally on your machine. No telemetry, no analytics, no external API calls.
- **Safe-to-wipe classification.** Folders are evaluated against a curated dictionary. Only transient caches, build outputs, and log directories are ever labeled *"Safe to clean."*
- **Hard system exclusions.** The delete endpoint rejects any request targeting critical system paths at the server level — independently of the UI state.
- **Manual review by default.** Cleanup operations open folders in your native file manager so you can inspect before committing. Auto-deletion is never the default.

---

## Roadmap

- [ ] macOS and Linux app cache detection
- [ ] Scheduled scan reports
- [ ] Visual treemap for storage breakdown
- [ ] `.safeguardignore` support for custom exclusions
- [ ] Electron wrapper for standalone desktop distribution

---

## Contributing

Contributions are welcome. Please open an issue to discuss any significant changes before submitting a pull request.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m 'Add your feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">
  Built by <a href="https://github.com/NibinBijuCheriyan">Nibin Biju Cheriyan</a> &nbsp;·&nbsp; Give it a ⭐ if it helped you reclaim your disk!
</div>
