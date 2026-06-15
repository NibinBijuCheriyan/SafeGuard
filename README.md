# SpaceGuard 🛡️ — Folder & Program Footprint Analyzer

SpaceGuard is a local, lightweight desktop-web utility designed to help users scan, analyze, and optimize their storage footprint. By combining a Node.js Express backend (to interface with the operating system) and a sleek glassmorphic React frontend, SpaceGuard allows you to identify what folders do, inspect application cache directories, and safely clean up junk files with one-click path locating.

---

## 🚀 Key Features

*   **Deep Folder Scanning**: Recursively scans any custom directory path, calculates size distributions, and displays child directories sorted by their storage impact.
*   **Contextual Explanations**: Tells you exactly what standard project files and directories (like `.git`, `node_modules`, `.next`, `dist`, `__pycache__`) are used for and whether they are safe to delete.
*   **Connected App footprinting**: Detects installed applications (Google Chrome, VS Code, Discord, Spotify, NPM cache, Python PIP) and reports their hidden AppData/cache footprint.
*   **One-Click Path Finder**: Launch native Windows Explorer (or macOS Finder / Linux file managers) exactly at the target file or folder's directory with a single click.
*   **Quick Clean Center**: A single panel to instantly wipe safe-to-delete caches, temp files, or build directories to reclaim gigabytes of storage.
*   **System Protection Safeguards**: Prevents accidental deletion of critical directories (such as `C:\`, `C:\Windows`, system folders, or the user's primary folders).

---

## 🛠️ Architecture & Tech Stack

```
   ┌──────────────────────────────┐
   │        React Client          │  <-- styled with CSS Glassmorphism
   │      (localhost:3000)        │
   └──────────────┬───────────────┘
                  │  HTTP / REST APIs
                  ▼
   ┌──────────────────────────────┐
   │    Express Node.js Server    │
   │      (localhost:5000)        │
   └──────┬───────────────┬───────┘
          │               │
          │ fs / path     │ child_process (explorer.exe / rm)
          ▼               ▼
   ┌──────────────┐┌──────────────┐
   │ File System  ││ OS Utilities │
   └──────────────┘└──────────────┘
```

*   **Frontend**: React, Vite, Lucide Icons, and Vanilla CSS Grid/Flexbox styling.
*   **Backend**: Node.js, Express, CORS, and child process execution.
*   **OS Integrations**: Shell/Registry command execution for opening directory locations natively.

---

## 📂 Project Structure

```text
hahfun/
├── backend/                  # Node.js backend directory
│   ├── package.json          # Express server configuration
│   └── server.js             # OS APIs, File scanning, Explorer launchers
├── frontend/                 # React frontend directory
│   ├── src/
│   │   ├── App.jsx           # Main Dashboard and state controller
│   │   ├── index.css         # Modern glassmorphism design tokens
│   │   └── main.jsx          # React entry point
│   ├── index.html            # Webpage container loading Google Fonts
│   ├── vite.config.js        # Vite runner + backend API Proxy configuration
│   └── package.json          # React dev packages
├── package.json              # Workspace root coordinator (Concurrent running)
└── README.md                 # Project documentation
```

---

## 💻 Getting Started

### Prerequisites

*   [Node.js](https://nodejs.org/) (version 18+ recommended)
*   [NPM](https://www.npmjs.com/)

### Installation

1.  Clone or download this repository.
2.  Open your terminal inside the project root directory (`hahfun/`) and run the setup script to install dependencies for the root, frontend, and backend environments:

    ```bash
    npm run install-all
    ```

### Running the Application

Start both the API server and the React frontend concurrently:

```bash
npm run dev
```

*   **Frontend Client**: [http://localhost:3000](http://localhost:3000)
*   **Express API Server**: [http://localhost:5000](http://localhost:5000)

---

## 🛡️ Safety & Policies

SpaceGuard prioritizes file safety and security:
*   **Safe-to-Wipe Labels**: Folders are evaluated using pre-defined file/folder dictionaries. Only transient logs, caches, and build targets are labeled **"Safe to clean"**.
*   **System Exclusions**: The deletion endpoint automatically denies commands targeting critical drives, directories (e.g. `C:\Windows`), or root profile pages.
*   **No Auto-Deletion**: Cleanup operations are only executed at your explicit command. SpaceGuard defaults to opening folders in File Explorer so you can manually review files.
