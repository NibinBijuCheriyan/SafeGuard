const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// List of special folders with categorization, descriptions, and safety status
const SPECIAL_FOLDERS = {
  'node_modules': {
    category: 'Dependencies',
    description: 'Node.js external packages. Can consume substantial disk space and are easily reinstalled via "npm install".',
    cleanupStatus: 'safe'
  },
  '.git': {
    category: 'Version Control',
    description: 'Git history and repository metadata. Deleting this will remove your ability to track changes or push/pull from remote repos.',
    cleanupStatus: 'warning'
  },
  'dist': {
    category: 'Build Artifacts',
    description: 'Production-ready build outputs. Regenerated automatically when running build scripts.',
    cleanupStatus: 'safe'
  },
  'build': {
    category: 'Build Artifacts',
    description: 'Compiled build outputs. Safe to delete as they are regenerated on build.',
    cleanupStatus: 'safe'
  },
  'out': {
    category: 'Build Artifacts',
    description: 'Output directory for builds or compiler outputs. Safe to delete.',
    cleanupStatus: 'safe'
  },
  '.next': {
    category: 'Build Cache',
    description: 'Next.js build cache and page builds. Safe to delete, will be regenerated on npm run build/dev.',
    cleanupStatus: 'safe'
  },
  '.nuxt': {
    category: 'Build Cache',
    description: 'Nuxt.js build files. Safe to delete.',
    cleanupStatus: 'safe'
  },
  '__pycache__': {
    category: 'Compiler Cache',
    description: 'Python compiled bytecode files. Deletion is completely safe and python will regenerate them.',
    cleanupStatus: 'safe'
  },
  '.pytest_cache': {
    category: 'Testing Cache',
    description: 'Python testing cache files. Safe to delete.',
    cleanupStatus: 'safe'
  },
  '.idea': {
    category: 'IDE Settings',
    description: 'IntelliJ IDEA workspace configuration files. Specific to this environment.',
    cleanupStatus: 'review'
  },
  '.vscode': {
    category: 'IDE Settings',
    description: 'VS Code workspace configuration and task setups.',
    cleanupStatus: 'review'
  },
  '.gradle': {
    category: 'Build Cache',
    description: 'Gradle build cache and wrappers. Safe to delete but will cause longer build times for Java projects.',
    cleanupStatus: 'review'
  },
  '.m2': {
    category: 'Build Cache',
    description: 'Maven dependencies cache directory. Safe to delete but requires downloading dependencies again.',
    cleanupStatus: 'review'
  },
  'vendor': {
    category: 'Dependencies',
    description: 'Composer or local project dependency binaries. Usually recommended to manage via package manager.',
    cleanupStatus: 'review'
  },
  'temp': {
    category: 'Temporary Files',
    description: 'Temporary files created by programs. Safe to delete.',
    cleanupStatus: 'safe'
  },
  'tmp': {
    category: 'Temporary Files',
    description: 'Temporary files created by programs. Safe to delete.',
    cleanupStatus: 'safe'
  },
  'logs': {
    category: 'Log Files',
    description: 'Application activity logs. Safe to delete if you do not need to debug past events.',
    cleanupStatus: 'safe'
  },
  'log': {
    category: 'Log Files',
    description: 'Application activity logs. Safe to delete.',
    cleanupStatus: 'safe'
  },
  '.sass-cache': {
    category: 'Styles Cache',
    description: 'Sass compilation cache. Safe to delete.',
    cleanupStatus: 'safe'
  },
  'bower_components': {
    category: 'Dependencies',
    description: 'Bower package manager dependencies. Usually safe to delete.',
    cleanupStatus: 'safe'
  }
};

// Map file extensions to categories
const EXTENSION_CATEGORIES = {
  // Temp/Log
  '.log': { category: 'Logs', status: 'safe', label: 'Log File' },
  '.tmp': { category: 'Temporary', status: 'safe', label: 'Temporary File' },
  '.temp': { category: 'Temporary', status: 'safe', label: 'Temporary File' },
  '.bak': { category: 'Backup', status: 'safe', label: 'Backup File' },
  '.old': { category: 'Backup', status: 'safe', label: 'Backup File' },
  '.cache': { category: 'Cache', status: 'safe', label: 'Cache File' },
  // Archives
  '.zip': { category: 'Archives', status: 'review', label: 'ZIP Archive' },
  '.rar': { category: 'Archives', status: 'review', label: 'RAR Archive' },
  '.tar': { category: 'Archives', status: 'review', label: 'TAR Archive' },
  '.gz': { category: 'Archives', status: 'review', label: 'GZIP Archive' },
  '.7z': { category: 'Archives', status: 'review', label: '7-Zip Archive' },
  // Installers
  '.exe': { category: 'Installers', status: 'review', label: 'Windows Executable' },
  '.msi': { category: 'Installers', status: 'review', label: 'Windows Installer' },
  '.dmg': { category: 'Installers', status: 'review', label: 'macOS Installer' },
  '.pkg': { category: 'Installers', status: 'review', label: 'Installer Package' },
  // Media
  '.mp4': { category: 'Media', status: 'review', label: 'Video File' },
  '.mp3': { category: 'Media', status: 'review', label: 'Audio File' },
  '.wav': { category: 'Media', status: 'review', label: 'Audio File' },
  '.mov': { category: 'Media', status: 'review', label: 'Video File' },
  '.avi': { category: 'Media', status: 'review', label: 'Video File' },
  '.png': { category: 'Media', status: 'review', label: 'PNG Image' },
  '.jpg': { category: 'Media', status: 'review', label: 'JPEG Image' },
  '.jpeg': { category: 'Media', status: 'review', label: 'JPEG Image' },
  '.gif': { category: 'Media', status: 'review', label: 'GIF Image' },
  '.svg': { category: 'Media', status: 'review', label: 'Vector Graphic' },
  // Code
  '.js': { category: 'Code', status: 'review', label: 'JavaScript' },
  '.jsx': { category: 'Code', status: 'review', label: 'React JS' },
  '.ts': { category: 'Code', status: 'review', label: 'TypeScript' },
  '.tsx': { category: 'Code', status: 'review', label: 'React TS' },
  '.py': { category: 'Code', status: 'review', label: 'Python Script' },
  '.cpp': { category: 'Code', status: 'review', label: 'C++ Code' },
  '.c': { category: 'Code', status: 'review', label: 'C Code' },
  '.java': { category: 'Code', status: 'review', label: 'Java Code' },
  '.html': { category: 'Code', status: 'review', label: 'HTML Page' },
  '.css': { category: 'Code', status: 'review', label: 'Stylesheet' },
  '.json': { category: 'Code', status: 'review', label: 'JSON Data' },
  // Documents
  '.pdf': { category: 'Documents', status: 'review', label: 'PDF Document' },
  '.docx': { category: 'Documents', status: 'review', label: 'Word Document' },
  '.xlsx': { category: 'Documents', status: 'review', label: 'Excel Spreadsheet' },
  '.pptx': { category: 'Documents', status: 'review', label: 'PowerPoint Presentation' },
  '.txt': { category: 'Documents', status: 'review', label: 'Text File' },
  '.md': { category: 'Documents', status: 'review', label: 'Markdown Document' }
};

// Recursive function to calculate directory size with a limit to avoid lockups
async function getFolderSizeRecursive(dirPath, limit = { count: 0, max: 8000 }) {
  let size = 0;
  let fileCount = 0;
  let folderCount = 0;
  let isEstimate = false;

  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (limit.count >= limit.max) {
        isEstimate = true;
        break;
      }
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        folderCount++;
        const subResult = await getFolderSizeRecursive(fullPath, limit);
        size += subResult.size;
        fileCount += subResult.fileCount;
        folderCount += subResult.folderCount;
        if (subResult.isEstimate) {
          isEstimate = true;
        }
      } else if (entry.isFile()) {
        try {
          const stats = await fs.promises.stat(fullPath);
          size += stats.size;
          fileCount++;
          limit.count++;
        } catch (e) {
          // File might be locked or inaccessible
        }
      }
    }
  } catch (err) {
    // Directory might be locked or inaccessible
  }

  return { size, fileCount, folderCount, isEstimate };
}

// Map a folder name and details to category and info
function analyzeFolderType(folderName, parentPath) {
  const normalizedName = folderName.toLowerCase();
  
  if (SPECIAL_FOLDERS[normalizedName]) {
    return SPECIAL_FOLDERS[normalizedName];
  }

  // Check some dynamic folder name rules
  if (normalizedName.startsWith('temp') || normalizedName.endsWith('cache')) {
    return {
      category: 'Temporary / Cache',
      description: 'Likely contains cached or temporary program files.',
      cleanupStatus: 'safe'
    };
  }

  if (normalizedName === 'bin' || normalizedName === 'obj') {
    return {
      category: 'Build Artifacts',
      description: 'Compiled program binaries or object files. Usually safe to delete if rebuilt.',
      cleanupStatus: 'safe'
    };
  }

  return {
    category: 'Folder',
    description: 'Generic folder or project resources.',
    cleanupStatus: 'review'
  };
}

// Get details for files
function analyzeFileType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (EXTENSION_CATEGORIES[ext]) {
    return EXTENSION_CATEGORIES[ext];
  }
  return {
    category: 'Other',
    status: 'review',
    label: ext ? `${ext.toUpperCase().substring(1)} File` : 'Unknown File'
  };
}

// API endpoint to get details of a specific path
app.get('/api/scan', async (req, res) => {
  let targetPath = req.query.path || os.homedir();
  
  try {
    targetPath = path.resolve(targetPath);
    
    // Check if path exists and is a directory
    const pathStats = await fs.promises.stat(targetPath);
    if (!pathStats.isDirectory()) {
      return res.status(400).json({ error: 'Selected path is not a directory.' });
    }

    const entries = await fs.promises.readdir(targetPath, { withFileTypes: true });
    
    const folders = [];
    const files = [];
    
    let totalScanSize = 0;
    const categoryTotals = {
      'Dependencies': 0,
      'Build Artifacts': 0,
      'Version Control': 0,
      'Temporary / Cache': 0,
      'Media': 0,
      'Code': 0,
      'Documents': 0,
      'Archives': 0,
      'Installers': 0,
      'Logs': 0,
      'Other': 0
    };

    for (const entry of entries) {
      const fullPath = path.join(targetPath, entry.name);
      
      if (entry.isDirectory()) {
        // Run size calculation
        const sizeInfo = await getFolderSizeRecursive(fullPath);
        const folderAnalysis = analyzeFolderType(entry.name, targetPath);
        
        folders.push({
          name: entry.name,
          path: fullPath,
          size: sizeInfo.size,
          fileCount: sizeInfo.fileCount,
          folderCount: sizeInfo.folderCount,
          isEstimate: sizeInfo.isEstimate,
          category: folderAnalysis.category,
          description: folderAnalysis.description,
          cleanupStatus: folderAnalysis.cleanupStatus
        });

        totalScanSize += sizeInfo.size;
        
        // Add to statistics
        const mainCat = folderAnalysis.category;
        if (categoryTotals[mainCat] !== undefined) {
          categoryTotals[mainCat] += sizeInfo.size;
        } else {
          categoryTotals['Other'] += sizeInfo.size;
        }

      } else if (entry.isFile()) {
        try {
          const stats = await fs.promises.stat(fullPath);
          const fileAnalysis = analyzeFileType(entry.name);
          
          files.push({
            name: entry.name,
            path: fullPath,
            size: stats.size,
            category: fileAnalysis.category,
            label: fileAnalysis.label,
            cleanupStatus: fileAnalysis.status
          });

          totalScanSize += stats.size;
          
          const fileCat = fileAnalysis.category;
          // Map sub-categories (Logs, Temp etc) into root categories
          let mappedCat = 'Other';
          if (fileCat === 'Logs' || fileCat === 'Temporary' || fileCat === 'Cache') {
            mappedCat = 'Temporary / Cache';
          } else if (['Media', 'Code', 'Documents', 'Archives', 'Installers'].includes(fileCat)) {
            mappedCat = fileCat;
          }
          
          if (categoryTotals[mappedCat] !== undefined) {
            categoryTotals[mappedCat] += stats.size;
          } else {
            categoryTotals['Other'] += stats.size;
          }

        } catch (e) {
          // File might be locked
        }
      }
    }

    // Sort folders by size descending
    folders.sort((a, b) => b.size - a.size);
    files.sort((a, b) => b.size - a.size);

    const parentPath = path.dirname(targetPath) === targetPath ? null : path.dirname(targetPath);

    res.json({
      currentPath: targetPath,
      parentPath: parentPath,
      folders,
      files,
      stats: {
        totalSize: totalScanSize,
        categoryTotals
      }
    });

  } catch (error) {
    res.status(500).json({ error: `Failed to scan directory: ${error.message}` });
  }
});

// App definitions for finding connected applications cache/data
const CONCURRENT_APPS = [
  {
    name: 'Google Chrome',
    description: 'Web Browser Cache. safe to clear browser cache when Chrome is closed.',
    paths: [
      {
        path: 'AppData/Local/Google/Chrome/User Data/Default/Cache/Cache_Data',
        category: 'Cache',
        cleanupStatus: 'safe'
      },
      {
        path: 'AppData/Local/Google/Chrome/User Data/Default/Code Cache',
        category: 'Cache',
        cleanupStatus: 'safe'
      }
    ]
  },
  {
    name: 'Visual Studio Code',
    description: 'VS Code developer ecosystem (cached files, workspaces, extensions).',
    paths: [
      {
        path: '.vscode/extensions',
        category: 'Extensions',
        cleanupStatus: 'review',
        description: 'Installed VS Code extensions. Removing them will require reinstalling through VS Code.'
      },
      {
        path: 'AppData/Roaming/Code/CachedData',
        category: 'Cache',
        cleanupStatus: 'safe',
        description: 'JavaScript compilation cache. VS Code will regenerate these automatically.'
      },
      {
        path: 'AppData/Roaming/Code/logs',
        category: 'Logs',
        cleanupStatus: 'safe'
      }
    ]
  },
  {
    name: 'Discord',
    description: 'Chat and collaboration cache footprint.',
    paths: [
      {
        path: 'AppData/Roaming/discord/Cache/Cache_Data',
        category: 'Cache',
        cleanupStatus: 'safe'
      },
      {
        path: 'AppData/Roaming/discord/Code Cache',
        category: 'Cache',
        cleanupStatus: 'safe'
      }
    ]
  },
  {
    name: 'Spotify',
    description: 'Music streaming local storage and offline cache.',
    paths: [
      {
        path: 'AppData/Local/Spotify/Storage',
        category: 'Offline Storage',
        cleanupStatus: 'safe',
        description: 'Cached tracks and player history. Clearing this frees up storage without breaking Spotify.'
      }
    ]
  },
  {
    name: 'NPM (Node Package Manager)',
    description: 'Global package installation cache.',
    paths: [
      {
        path: 'AppData/Local/npm-cache',
        category: 'Package Cache',
        cleanupStatus: 'safe',
        description: 'Local packages cache. Running "npm cache clean --force" or deleting this folder is safe.'
      }
    ]
  },
  {
    name: 'Python (PIP)',
    description: 'Python package download cache.',
    paths: [
      {
        path: 'AppData/Local/pip/cache',
        category: 'Package Cache',
        cleanupStatus: 'safe',
        description: 'Downloaded wheels and archive cache. Safe to delete.'
      }
    ]
  },
  {
    name: 'Windows System Temp',
    description: 'Windows temporary folders used by setup files and application installers.',
    paths: [
      {
        path: 'AppData/Local/Temp',
        category: 'Temp Files',
        cleanupStatus: 'safe',
        description: 'User temporary files. Safe to delete.'
      }
    ]
  }
];

// Endpoint to fetch connected applications footprint
app.get('/api/apps', async (req, res) => {
  const home = os.homedir();
  const results = [];

  for (const appDef of CONCURRENT_APPS) {
    let installed = false;
    let appTotalSize = 0;
    const pathsFound = [];

    for (const pDef of appDef.paths) {
      const fullPath = path.join(home, pDef.path);
      try {
        const stat = await fs.promises.stat(fullPath);
        installed = true; // folder exists, so app exists or was once used

        const sizeInfo = await getFolderSizeRecursive(fullPath);
        appTotalSize += sizeInfo.size;
        
        pathsFound.push({
          relative: pDef.path,
          absolute: fullPath,
          size: sizeInfo.size,
          category: pDef.category,
          cleanupStatus: pDef.cleanupStatus,
          description: pDef.description || appDef.description
        });
      } catch (err) {
        // App path not found, skip
      }
    }

    if (installed && pathsFound.length > 0) {
      results.push({
        name: appDef.name,
        description: appDef.description,
        totalSize: appTotalSize,
        folders: pathsFound
      });
    }
  }

  // Query registry or simple powershell to fetch list of other programs (optional addition for general program size discovery)
  res.json(results);
});

// Endpoint: One-click Path Finder - Opens a folder in Windows Explorer
app.post('/api/open', (req, res) => {
  const { folderPath } = req.body;
  if (!folderPath) {
    return res.status(400).json({ error: 'folderPath is required' });
  }

  const normalized = path.normalize(folderPath);

  // Cross platform open command
  let command = '';
  if (process.platform === 'win32') {
    command = `explorer.exe "${normalized}"`;
  } else if (process.platform === 'darwin') {
    command = `open "${normalized}"`;
  } else {
    command = `xdg-open "${normalized}"`;
  }

  exec(command, (err) => {
    if (err) {
      return res.status(500).json({ error: `Failed to open directory: ${err.message}` });
    }
    res.json({ success: true, message: 'Opened folder in system explorer.' });
  });
});

// Endpoint: Safe Deletion
app.post('/api/delete', async (req, res) => {
  const { targetPath } = req.body;
  if (!targetPath) {
    return res.status(400).json({ error: 'targetPath is required' });
  }

  try {
    const resolved = path.resolve(targetPath);

    // Security Checks: Prevent deleting critical system folders
    const homedir = os.homedir();
    const systemDrive = process.env.SystemDrive || 'C:';
    
    const forbiddenPaths = [
      '/',
      systemDrive,
      systemDrive + '\\',
      path.join(systemDrive, 'Windows'),
      path.join(systemDrive, 'Program Files'),
      path.join(systemDrive, 'Program Files (x86)'),
      homedir,
      path.join(homedir, 'Desktop'),
      path.join(homedir, 'Documents'),
      path.join(homedir, 'Downloads')
    ].map(p => path.resolve(p).toLowerCase());

    if (forbiddenPaths.includes(resolved.toLowerCase())) {
      return res.status(403).json({ error: 'Deletion of critical system/root directory is forbidden for safety.' });
    }

    // Check if the target exists
    const stat = await fs.promises.stat(resolved);
    
    // Perform standard recursive delete
    await fs.promises.rm(resolved, { recursive: true, force: true });
    
    res.json({ success: true, message: `Successfully deleted folder/file: ${path.basename(resolved)}` });

  } catch (error) {
    res.status(500).json({ error: `Deletion failed: ${error.message}` });
  }
});

// Default scanner landing page info
app.get('/api/defaults', (req, res) => {
  res.json({
    home: os.homedir(),
    desktop: path.join(os.homedir(), 'Desktop'),
    downloads: path.join(os.homedir(), 'Downloads'),
    documents: path.join(os.homedir(), 'Documents'),
    workspace: 'd:\\hahfun'
  });
});

app.listen(PORT, () => {
  console.log(`SpaceGuard Backend listening on port ${PORT}`);
});
