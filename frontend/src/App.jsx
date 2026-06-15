import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  File, 
  Trash2, 
  ExternalLink, 
  Search, 
  Sparkles, 
  HardDrive, 
  Database, 
  Cpu, 
  Home, 
  FolderOpen, 
  ChevronRight, 
  CheckCircle2, 
  AlertTriangle,
  Info,
  Clock,
  Layers,
  X
} from 'lucide-react';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [defaults, setDefaults] = useState({
    home: '',
    desktop: '',
    downloads: '',
    documents: '',
    workspace: ''
  });
  
  // Scanning State
  const [scanPath, setScanPath] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  
  // App Footprint State
  const [appsList, setAppsList] = useState([]);
  const [isLoadingApps, setIsLoadingApps] = useState(false);

  // Global Info alerts / Toast
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // Load defaults and initial scan of workspace
  useEffect(() => {
    fetchDefaults();
    fetchAppsFootprint();
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  const fetchDefaults = async () => {
    try {
      const response = await fetch('/api/defaults');
      const data = await response.json();
      setDefaults(data);
      setScanPath(data.workspace || data.home);
      // Run initial scan of workspace/home
      performScan(data.workspace || data.home);
    } catch (err) {
      console.error("Failed to load defaults", err);
    }
  };

  const fetchAppsFootprint = async () => {
    setIsLoadingApps(true);
    try {
      const response = await fetch('/api/apps');
      const data = await response.json();
      setAppsList(data);
    } catch (err) {
      console.error("Failed to fetch apps footprint", err);
    } finally {
      setIsLoadingApps(false);
    }
  };

  const performScan = async (pathTarget) => {
    if (!pathTarget) return;
    setIsScanning(true);
    setScanError('');
    try {
      const response = await fetch(`/api/scan?path=${encodeURIComponent(pathTarget)}`);
      const data = await response.json();
      if (response.ok) {
        setScanResult(data);
        setScanPath(data.currentPath);
      } else {
        setScanError(data.error || 'Failed to complete scan.');
      }
    } catch (err) {
      setScanError('Server communication error during scan.');
    } finally {
      setIsScanning(false);
    }
  };

  // One-click path finder
  const openInExplorer = async (folderPath) => {
    try {
      const response = await fetch('/api/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderPath })
      });
      const data = await response.json();
      if (response.ok) {
        showToast('Opened folder in system Explorer!', 'success');
      } else {
        showToast(data.error || 'Failed to open folder.', 'error');
      }
    } catch (err) {
      showToast('Error sending open request.', 'error');
    }
  };

  // Safe delete
  const deletePath = async (targetPath) => {
    const filename = targetPath.split(/[\\/]/).pop();
    if (!window.confirm(`Are you absolutely sure you want to permanently delete "${filename}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch('/api/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetPath })
      });
      const data = await response.json();
      if (response.ok) {
        showToast(data.message || 'Item deleted successfully.', 'success');
        // Re-scan current folder to update sizes
        performScan(scanPath);
        // Re-scan apps in case app cache was deleted
        fetchAppsFootprint();
      } else {
        showToast(data.error || 'Deletion failed.', 'error');
      }
    } catch (err) {
      showToast('Error sending delete request.', 'error');
    }
  };

  const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0 || !bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  // Calculate cleanable candidates in scan results
  const getCleanableStats = () => {
    if (!scanResult) return { totalSize: 0, count: 0 };
    let size = 0;
    let count = 0;
    
    scanResult.folders.forEach(f => {
      if (f.cleanupStatus === 'safe') {
        size += f.size;
        count++;
      }
    });

    scanResult.files.forEach(f => {
      if (f.cleanupStatus === 'safe') {
        size += f.size;
        count++;
      }
    });

    return { totalSize: size, count };
  };

  const cleanable = getCleanableStats();

  // Calculate global application cache totals
  const getAppsCacheTotal = () => {
    return appsList.reduce((acc, app) => acc + app.totalSize, 0);
  };

  const appsCacheTotal = getAppsCacheTotal();

  // Combine categories dynamically for stats
  const getMergedCategoryTotals = () => {
    if (!scanResult) return {};
    const categories = { ...scanResult.stats.categoryTotals };
    
    // Add App scan totals if present
    appsList.forEach(app => {
      if (categories['Temporary / Cache'] !== undefined) {
        categories['Temporary / Cache'] += app.totalSize;
      }
    });
    
    return categories;
  };

  const mergedCategories = getMergedCategoryTotals();

  // Get color for categories
  const getCategoryColor = (catName) => {
    switch (catName) {
      case 'Dependencies': return '#8b5cf6'; // Purple
      case 'Build Artifacts': return '#3b82f6'; // Blue
      case 'Version Control': return '#f59e0b'; // Amber
      case 'Temporary / Cache': return '#ef4444'; // Red
      case 'Media': return '#10b981'; // Green
      case 'Code': return '#06b6d4'; // Cyan
      case 'Documents': return '#ec4899'; // Pink
      case 'Archives': return '#84cc16'; // Lime
      case 'Installers': return '#14b8a6'; // Teal
      case 'Logs': return '#64748b'; // Slate
      default: return '#6b7280';
    }
  };

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {toast.show && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          padding: '16px 24px',
          borderRadius: '12px',
          background: toast.type === 'success' ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)',
          color: 'white',
          boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          zIndex: 9999,
          backdropFilter: 'blur(8px)',
          fontWeight: 600,
          animation: 'slideUp 0.3s ease-out'
        }}>
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="logo-container">
          <div className="logo-icon">
            <HardDrive size={22} />
          </div>
          <span className="logo-text">SpaceGuard</span>
        </div>

        <nav className="nav-menu">
          <button 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <Home size={18} />
            <span>Dashboard</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'scanner' ? 'active' : ''}`}
            onClick={() => setActiveTab('scanner')}
          >
            <Search size={18} />
            <span>Folder Scanner</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'apps' ? 'active' : ''}`}
            onClick={() => setActiveTab('apps')}
          >
            <Cpu size={18} />
            <span>App Analyzer</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'clean' ? 'active' : ''}`}
            onClick={() => setActiveTab('clean')}
          >
            <Trash2 size={18} />
            <span>Quick Clean</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div>SpaceGuard v1.0.0</div>
          <div>Pair Programming Mode</div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="main-content">
        
        {/* HEADER SECTION */}
        <header className="page-header">
          {activeTab === 'dashboard' && (
            <>
              <h1 className="page-title">Workspace Dashboard</h1>
              <p className="page-description">High-level review of storage footprint, cleanable bloatware, and scanned files.</p>
            </>
          )}
          {activeTab === 'scanner' && (
            <>
              <h1 className="page-title">Local Folder Scanner</h1>
              <p className="page-description">Drill down into any directory path. Identify what folders do and locate unwanted items.</p>
            </>
          )}
          {activeTab === 'apps' && (
            <>
              <h1 className="page-title">Program Footprint Explorer</h1>
              <p className="page-description">Inspect caches and local footprints of desktop applications installed on your PC.</p>
            </>
          )}
          {activeTab === 'clean' && (
            <>
              <h1 className="page-title">Quick System Clean</h1>
              <p className="page-description">Instantly wipe safe-to-delete caches, node_modules, temp files, and compiled targets.</p>
            </>
          )}
        </header>

        {/* ========================================================================= */}
        {/* DASHBOARD TAB */}
        {/* ========================================================================= */}
        {activeTab === 'dashboard' && (
          <div>
            {/* Storage Cards Grid */}
            <div className="dashboard-grid">
              <div className="glass-panel stat-card">
                <div className="stat-info">
                  <h4>Total Scanned Space</h4>
                  <div className="stat-value">{formatBytes((scanResult?.stats.totalSize || 0) + appsCacheTotal)}</div>
                </div>
                <div className="stat-icon-wrapper" style={{ background: 'var(--primary-gradient)' }}>
                  <HardDrive size={24} />
                </div>
              </div>

              <div className="glass-panel stat-card">
                <div className="stat-info">
                  <h4>Bloat & Temp Candidates</h4>
                  <div className="stat-value" style={{ color: '#fbbf24' }}>
                    {formatBytes(cleanable.totalSize + appsCacheTotal)}
                  </div>
                </div>
                <div className="stat-icon-wrapper" style={{ background: 'var(--orange-gradient)' }}>
                  <Trash2 size={24} />
                </div>
              </div>

              <div className="glass-panel stat-card">
                <div className="stat-info">
                  <h4>Scanned Applications</h4>
                  <div className="stat-value">{appsList.length}</div>
                </div>
                <div className="stat-icon-wrapper" style={{ background: 'var(--blue-gradient)' }}>
                  <Cpu size={24} />
                </div>
              </div>
            </div>

            {/* Storage Distribution Chart */}
            <div className="glass-panel storage-chart-container">
              <div className="chart-title">
                <span>Storage Category Distribution</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Scanned + App Cache Combined</span>
              </div>
              
              {/* Custom segmented progress bar */}
              {scanResult ? (
                <>
                  <div className="progress-bar-container">
                    {Object.entries(mergedCategories).map(([catName, bytes]) => {
                      const percentage = ((bytes / ((scanResult?.stats.totalSize || 1) + appsCacheTotal)) * 100).toFixed(1);
                      if (parseFloat(percentage) === 0) return null;
                      return (
                        <div 
                          key={catName} 
                          className="progress-segment" 
                          style={{ 
                            width: `${percentage}%`, 
                            backgroundColor: getCategoryColor(catName) 
                          }}
                          title={`${catName}: ${formatBytes(bytes)} (${percentage}%)`}
                        />
                      );
                    })}
                  </div>

                  <div className="legend-grid">
                    {Object.entries(mergedCategories).map(([catName, bytes]) => {
                      if (bytes === 0) return null;
                      return (
                        <div key={catName} className="legend-item">
                          <div className="legend-color" style={{ backgroundColor: getCategoryColor(catName) }} />
                          <span className="legend-label">{catName}</span>
                          <span className="legend-val">{formatBytes(bytes)}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="empty-state">
                  <Layers size={32} className="empty-state-icon" />
                  <p>Scan a folder to see category distribution.</p>
                </div>
              )}
            </div>

            {/* Quick Actions Panel */}
            <div className="dashboard-grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
              {/* Largest space eaters */}
              <div className="glass-panel" style={{ padding: '24px' }}>
                <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={18} style={{ color: '#fbbf24' }} />
                  Largest Folders to Review
                </h3>
                {scanResult && scanResult.folders.length > 0 ? (
                  <div className="data-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Folder</th>
                          <th>Size</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scanResult.folders.slice(0, 5).map((folder, idx) => (
                          <tr key={idx}>
                            <td>
                              <div className="item-name-col">
                                <div className="item-icon folder-theme-icon">
                                  <Folder size={16} />
                                </div>
                                <div>
                                  <span style={{ fontSize: '0.9rem' }}>{folder.name}</span>
                                  <span className="item-meta">{folder.category}</span>
                                </div>
                              </div>
                            </td>
                            <td style={{ fontWeight: 600 }}>{formatBytes(folder.size)}</td>
                            <td>
                              <span className={`badge badge-${folder.cleanupStatus}`}>
                                {folder.cleanupStatus === 'safe' ? 'Cleanable' : folder.cleanupStatus}
                              </span>
                            </td>
                            <td>
                              <div className="table-actions">
                                <button 
                                  className="action-btn btn-open" 
                                  title="Open in Explorer"
                                  onClick={() => openInExplorer(folder.path)}
                                >
                                  <FolderOpen size={14} />
                                </button>
                                {folder.cleanupStatus === 'safe' && (
                                  <button 
                                    className="action-btn btn-trash" 
                                    title="Delete Folder"
                                    onClick={() => deletePath(folder.path)}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state">
                    <p>No folder details scanned yet.</p>
                  </div>
                )}
              </div>

              {/* Action shortcuts */}
              <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <h3 style={{ marginBottom: '4px' }}>System Shortcuts</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Jump straight into scanning common workspace locations or app files.</p>
                
                <button 
                  className="btn btn-secondary" 
                  style={{ width: '100%', justifyContent: 'flex-start' }}
                  onClick={() => { setActiveTab('scanner'); performScan(defaults.workspace); }}
                >
                  <Search size={16} />
                  <span>Scan Workspace</span>
                </button>

                <button 
                  className="btn btn-secondary" 
                  style={{ width: '100%', justifyContent: 'flex-start' }}
                  onClick={() => { setActiveTab('scanner'); performScan(defaults.downloads); }}
                >
                  <FolderOpen size={16} />
                  <span>Scan Downloads</span>
                </button>

                <button 
                  className="btn btn-secondary" 
                  style={{ width: '100%', justifyContent: 'flex-start' }}
                  onClick={() => setActiveTab('apps')}
                >
                  <Cpu size={16} />
                  <span>Scan App Caches</span>
                </button>

                <button 
                  className="btn btn-primary" 
                  style={{ width: '100%', marginTop: 'auto' }}
                  onClick={() => setActiveTab('clean')}
                >
                  <Sparkles size={16} />
                  <span>Quick Clean wizard</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* FOLDER SCANNER TAB */}
        {/* ========================================================================= */}
        {activeTab === 'scanner' && (
          <div>
            {/* Input Controls */}
            <div className="glass-panel" style={{ padding: '24px', marginBottom: '32px' }}>
              <div className="scanner-controls">
                <div className="path-input-wrapper">
                  <input 
                    type="text" 
                    className="path-input" 
                    placeholder="Enter directory path (e.g. C:\Projects\MyApps)" 
                    value={scanPath}
                    onChange={(e) => setScanPath(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') performScan(scanPath); }}
                  />
                  <Search className="path-icon" size={18} />
                </div>
                <button 
                  className="btn btn-primary" 
                  onClick={() => performScan(scanPath)}
                  disabled={isScanning || !scanPath}
                >
                  {isScanning ? 'Scanning...' : 'Scan Path'}
                </button>
              </div>

              {/* Quick Paths shortcuts */}
              <div className="quick-paths">
                <span className="quick-path-label">Quick Links:</span>
                {defaults.workspace && (
                  <button className="quick-path-tag" onClick={() => { setScanPath(defaults.workspace); performScan(defaults.workspace); }}>
                    Workspace (hahfun)
                  </button>
                )}
                <button className="quick-path-tag" onClick={() => { setScanPath(defaults.home); performScan(defaults.home); }}>
                  Home Directory
                </button>
                <button className="quick-path-tag" onClick={() => { setScanPath(defaults.desktop); performScan(defaults.desktop); }}>
                  Desktop
                </button>
                <button className="quick-path-tag" onClick={() => { setScanPath(defaults.downloads); performScan(defaults.downloads); }}>
                  Downloads
                </button>
                <button className="quick-path-tag" onClick={() => { setScanPath(defaults.documents); performScan(defaults.documents); }}>
                  Documents
                </button>
              </div>

              {/* Breadcrumb navigator */}
              {scanResult && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', flexWrap: 'wrap', marginTop: '12px', padding: '10px 14px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Location:</span>
                  {scanResult.currentPath.split(/[\\/]/).map((segment, index, arr) => {
                    if (!segment && index === 0) return null; // Win drive slash handling
                    
                    // Construct path up to this breadcrumb
                    let assembledPath = arr.slice(0, index + 1).join('\\');
                    if (arr[0] === '') assembledPath = '/' + assembledPath; // Unix path support
                    if (segment.endsWith(':')) assembledPath += '\\'; // Win drive support
                    
                    return (
                      <React.Fragment key={index}>
                        {index > 0 && <ChevronRight size={12} style={{ color: 'var(--text-muted)' }} />}
                        <span 
                          style={{ color: index === arr.length - 1 ? 'white' : 'var(--primary)', cursor: 'pointer', fontWeight: index === arr.length - 1 ? 600 : 400 }}
                          onClick={() => { setScanPath(assembledPath); performScan(assembledPath); }}
                        >
                          {segment || 'Root'}
                        </span>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </div>

            {scanError && (
              <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', padding: '16px', color: '#f87171', marginBottom: '24px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <AlertTriangle size={20} />
                <div>{scanError}</div>
              </div>
            )}

            {/* SCAN RESULTS */}
            {isScanning ? (
              <div className="loader">
                <div className="spinner"></div>
                <p style={{ fontWeight: 500 }}>Scanning filesystem contents recursively...</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Evaluating folder files, sizes, and application types.</p>
              </div>
            ) : scanResult ? (
              <div>
                {/* List of sub-directories */}
                <div className="glass-panel" style={{ padding: '24px', marginBottom: '32px' }}>
                  <h3 style={{ marginBottom: '16px' }}>Folders in directory ({scanResult.folders.length})</h3>
                  {scanResult.folders.length > 0 ? (
                    <div className="data-table-container">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Folder Name</th>
                            <th>Size</th>
                            <th>Items</th>
                            <th>Category</th>
                            <th>Details & Purpose</th>
                            <th>Status</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {scanResult.folders.map((folder, idx) => (
                            <tr key={idx}>
                              <td>
                                <div className="item-name-col">
                                  <div className="item-icon folder-theme-icon" style={{ cursor: 'pointer' }} onClick={() => { setScanPath(folder.path); performScan(folder.path); }}>
                                    <Folder size={16} />
                                  </div>
                                  <div>
                                    <span 
                                      style={{ cursor: 'pointer', color: 'var(--text-primary)' }}
                                      className="hover-underline"
                                      onClick={() => { setScanPath(folder.path); performScan(folder.path); }}
                                    >
                                      {folder.name}
                                    </span>
                                    {folder.isEstimate && (
                                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: '6px', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>
                                        Est.
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td style={{ fontWeight: 600 }}>{formatBytes(folder.size)}</td>
                              <td>{folder.fileCount} files</td>
                              <td>
                                <span className="legend-color" style={{ display: 'inline-block', backgroundColor: getCategoryColor(folder.category), width: '8px', height: '8px', borderRadius: '50%', marginRight: '6px' }} />
                                <span style={{ fontSize: '0.85rem' }}>{folder.category}</span>
                              </td>
                              <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: '280px' }}>
                                {folder.description}
                              </td>
                              <td>
                                <span className={`badge badge-${folder.cleanupStatus}`}>
                                  {folder.cleanupStatus === 'safe' ? 'Safe to clean' : folder.cleanupStatus}
                                </span>
                              </td>
                              <td>
                                <div className="table-actions">
                                  <button 
                                    className="action-btn btn-open" 
                                    title="Open Folder Location"
                                    onClick={() => openInExplorer(folder.path)}
                                  >
                                    <FolderOpen size={14} />
                                  </button>
                                  {folder.cleanupStatus === 'safe' && (
                                    <button 
                                      className="action-btn btn-trash" 
                                      title="Delete Folder"
                                      onClick={() => deletePath(folder.path)}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="empty-state">
                      <p>No subfolders found in this directory.</p>
                    </div>
                  )}
                </div>

                {/* List of files */}
                <div className="glass-panel" style={{ padding: '24px' }}>
                  <h3 style={{ marginBottom: '16px' }}>Files in directory ({scanResult.files.length})</h3>
                  {scanResult.files.length > 0 ? (
                    <div className="data-table-container">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>File Name</th>
                            <th>Size</th>
                            <th>Category</th>
                            <th>Status</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {scanResult.files.map((file, idx) => (
                            <tr key={idx}>
                              <td>
                                <div className="item-name-col">
                                  <div className="item-icon file-theme-icon">
                                    <File size={16} />
                                  </div>
                                  <div>
                                    <span>{file.name}</span>
                                    <span className="item-meta">{file.path}</span>
                                  </div>
                                </div>
                              </td>
                              <td style={{ fontWeight: 600 }}>{formatBytes(file.size)}</td>
                              <td>{file.label}</td>
                              <td>
                                <span className={`badge badge-${file.cleanupStatus}`}>
                                  {file.cleanupStatus === 'safe' ? 'Cleanable' : file.cleanupStatus}
                                </span>
                              </td>
                              <td>
                                <div className="table-actions">
                                  <button 
                                    className="action-btn btn-open" 
                                    title="Open File Directory"
                                    onClick={() => openInExplorer(scanResult.currentPath)}
                                  >
                                    <FolderOpen size={14} />
                                  </button>
                                  <button 
                                    className="action-btn btn-trash" 
                                    title="Delete File"
                                    onClick={() => deletePath(file.path)}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="empty-state">
                      <p>No standalone files in this directory.</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '80px 0' }}>
                <Search size={48} className="empty-state-icon" />
                <h2>Select a target folder and start analysis.</h2>
                <p style={{ marginTop: '8px' }}>Use the quick links or enter a path above to inspect file footprint sizes and safety details.</p>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* APP FOOTPRINT EXPLORER TAB */}
        {/* ========================================================================= */}
        {activeTab === 'apps' && (
          <div>
            {isLoadingApps ? (
              <div className="loader">
                <div className="spinner"></div>
                <p>Detecting installed programs and scanning AppData footprint...</p>
              </div>
            ) : appsList.length > 0 ? (
              <div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '0.95rem' }}>
                  The following programs were detected with active local caches or installation footprints. You can open their locations or wipe cache files to free space.
                </p>

                {appsList.map((app, idx) => (
                  <div key={idx} className="glass-panel app-card">
                    <div className="app-card-header">
                      <div className="app-card-title">
                        <div className="item-icon folder-theme-icon">
                          <Cpu size={20} />
                        </div>
                        <div>
                          <div className="app-card-name">{app.name}</div>
                          <div className="app-card-desc">{app.description}</div>
                        </div>
                      </div>
                      <div className="app-card-size">
                        {formatBytes(app.totalSize)}
                      </div>
                    </div>

                    <div className="app-paths-list">
                      {app.folders.map((folder, fIdx) => (
                        <div key={fIdx} className="app-path-item">
                          <div className="app-path-info">
                            <div className="app-path-rel">{folder.relative}</div>
                            <div className="app-path-desc">{folder.description || 'Application metadata or transient cache storage.'}</div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>{folder.absolute}</span>
                          </div>
                          
                          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <span style={{ fontWeight: 600, fontSize: '0.95rem', marginRight: '10px' }}>
                              {formatBytes(folder.size)}
                            </span>
                            <button 
                              className="btn btn-secondary" 
                              style={{ padding: '8px 14px', borderRadius: '8px', fontSize: '0.8rem' }}
                              onClick={() => openInExplorer(folder.absolute)}
                              title="Locate folder on disk"
                            >
                              <FolderOpen size={14} />
                              <span>Locate</span>
                            </button>
                            {folder.cleanupStatus === 'safe' && (
                              <button 
                                className="btn btn-danger" 
                                style={{ padding: '8px 14px', borderRadius: '8px', fontSize: '0.8rem' }}
                                onClick={() => deletePath(folder.absolute)}
                                title="Wipe cache folder"
                              >
                                <Trash2 size={14} />
                                <span>Wipe Cache</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Cpu size={48} className="empty-state-icon" />
                <h2>No registered applications detected.</h2>
                <p>Ensure standard applications (Chrome, Spotify, VS Code, npm etc.) are installed on this system.</p>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* QUICK CLEAN TAB */}
        {/* ========================================================================= */}
        {activeTab === 'clean' && (
          <div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '0.95rem' }}>
              Select safe categories of temporary or compiled files to clean instantly. Deleting these files does not impact application functionality or lose personal data.
            </p>

            <div className="glass-panel" style={{ padding: '24px' }}>
              {/* Category 1: Windows Temp Files */}
              {(() => {
                const tempApp = appsList.find(app => app.name === 'Windows System Temp');
                const tempSize = tempApp ? tempApp.totalSize : 0;
                const tempPath = tempApp?.folders[0]?.absolute;

                return (
                  <div className="clean-category-card glass-card">
                    <div className="clean-info">
                      <div className="clean-icon" style={{ background: 'var(--red-gradient)' }}>
                        <Clock size={20} />
                      </div>
                      <div>
                        <div className="clean-title">Windows Temporary Cache</div>
                        <div className="clean-desc">Temporary files leftover by old installers and Windows system processes. Safe to wipe.</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div className="clean-space">{formatBytes(tempSize)}</div>
                      <button 
                        className="btn btn-danger" 
                        disabled={tempSize === 0}
                        onClick={() => deletePath(tempPath)}
                      >
                        <Trash2 size={14} />
                        <span>Wipe Temp</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Category 2: Node dependencies in workspace */}
              {(() => {
                let nodeModulesSize = 0;
                let nodeModulesPaths = [];
                
                // Find inside scanned directory
                if (scanResult) {
                  scanResult.folders.forEach(f => {
                    if (f.name.toLowerCase() === 'node_modules' && f.cleanupStatus === 'safe') {
                      nodeModulesSize += f.size;
                      nodeModulesPaths.push(f.path);
                    }
                  });
                }

                const handleCleanNodeModules = async () => {
                  if (nodeModulesPaths.length === 0) return;
                  for (const p of nodeModulesPaths) {
                    await deletePath(p);
                  }
                };

                return (
                  <div className="clean-category-card glass-card">
                    <div className="clean-info">
                      <div className="clean-icon" style={{ background: 'var(--primary-gradient)' }}>
                        <Layers size={20} />
                      </div>
                      <div>
                        <div className="clean-title">Inactive node_modules</div>
                        <div className="clean-desc">Node package folders in the currently scanned workspace folder. Recreatable via "npm install".</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div className="clean-space">{formatBytes(nodeModulesSize)}</div>
                      <button 
                        className="btn btn-secondary"
                        style={{ border: '1px solid #7c3aed', color: '#a78bfa' }}
                        disabled={nodeModulesSize === 0}
                        onClick={handleCleanNodeModules}
                      >
                        <Trash2 size={14} />
                        <span>Clean node_modules</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Category 3: Google Chrome Cache */}
              {(() => {
                const chromeApp = appsList.find(app => app.name === 'Google Chrome');
                const chromeSize = chromeApp ? chromeApp.totalSize : 0;
                
                const handleCleanChrome = async () => {
                  if (!chromeApp) return;
                  for (const f of chromeApp.folders) {
                    if (f.cleanupStatus === 'safe') {
                      await deletePath(f.absolute);
                    }
                  }
                };

                return (
                  <div className="clean-category-card glass-card">
                    <div className="clean-info">
                      <div className="clean-icon" style={{ background: 'var(--blue-gradient)' }}>
                        <Database size={20} />
                      </div>
                      <div>
                        <div className="clean-title">Chrome Browser Cache</div>
                        <div className="clean-desc">Browsing caches. Clearing will not remove bookmarks, history, or saved logins.</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div className="clean-space">{formatBytes(chromeSize)}</div>
                      <button 
                        className="btn btn-danger" 
                        disabled={chromeSize === 0}
                        onClick={handleCleanChrome}
                      >
                        <Trash2 size={14} />
                        <span>Wipe Browser Cache</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Category 4: Spotify Storage */}
              {(() => {
                const spotifyApp = appsList.find(app => app.name === 'Spotify');
                const spotifySize = spotifyApp ? spotifyApp.totalSize : 0;
                const spotifyPath = spotifyApp?.folders[0]?.absolute;

                return (
                  <div className="clean-category-card glass-card">
                    <div className="clean-info">
                      <div className="clean-icon" style={{ background: 'var(--green-gradient)' }}>
                        <HardDrive size={20} />
                      </div>
                      <div>
                        <div className="clean-title">Spotify Offline Stream Cache</div>
                        <div className="clean-desc">Local cached audio tracks from streaming sessions. Spotify will pull them again when online.</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div className="clean-space">{formatBytes(spotifySize)}</div>
                      <button 
                        className="btn btn-danger" 
                        disabled={spotifySize === 0}
                        onClick={() => deletePath(spotifyPath)}
                      >
                        <Trash2 size={14} />
                        <span>Clear Cache</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
