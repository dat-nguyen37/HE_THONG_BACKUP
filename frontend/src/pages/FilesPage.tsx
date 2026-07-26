import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { filesApi, ConnectionTree, StorageStats, formatFileSize, formatRelativeTime, getDbIcon } from '../services/filesApi'
import { connectionsApi, Connection } from '../services/connectionsApi'
import { retentionApi, RetentionConfig, FILE_TYPE_OPTIONS } from '../services/retentionApi'
import { ApiError } from '../services/api'
import DashboardLayout from '../components/DashboardLayout'

const DB_TYPE_COLORS: Record<string, string> = {
  postgresql: '#336791',
  mysql: '#00758f',
  mongodb: '#47a248',
  mssql: '#cc2927',
}

type TabType = 'files' | 'retention'

export default function FilesPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabType>('files')
  const [tree, setTree] = useState<ConnectionTree[]>([])
  const [stats, setStats] = useState<StorageStats | null>(null)
  const [connections, setConnections] = useState<Connection[]>([])
  const [retentions, setRetentions] = useState<RetentionConfig[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedConnections, setExpandedConnections] = useState<Set<string>>(new Set())
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Retention modal
  const [showRetentionModal, setShowRetentionModal] = useState(false)
  const [editingRetention, setEditingRetention] = useState<RetentionConfig | null>(null)
  const [retentionForm, setRetentionForm] = useState({ connectionId: '', name: '', retentionDays: 30, fileTypes: ['*'] })
  const [isSavingRetention, setIsSavingRetention] = useState(false)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [treeRes, statsRes, connsRes, retRes] = await Promise.all([
        filesApi.getTree(),
        filesApi.getStats(),
        connectionsApi.getAll(),
        retentionApi.getAll(),
      ])
      setTree(treeRes)
      setStats(statsRes)
      setConnections(connsRes)
      setRetentions(retRes)
      setExpandedConnections(new Set(treeRes.map(c => c.connectionId)))
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  function toggleConnection(connectionId: string) {
    setExpandedConnections(prev => {
      const next = new Set(prev)
      if (next.has(connectionId)) next.delete(connectionId)
      else next.add(connectionId)
      return next
    })
  }

  async function handleDeleteFile(fileId: string) {
    if (!confirm('Are you sure you want to delete this file?')) return
    setDeletingId(fileId)
    try {
      await filesApi.delete(fileId)
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  async function handleDeleteAllFiles(connectionId: string, connectionName: string) {
    if (!confirm(`Delete ALL backup files for "${connectionName}"? This cannot be undone.`)) return
    try {
      await filesApi.deleteByConnection(connectionId)
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  // Retention handlers
  function openAddRetention() {
    setEditingRetention(null)
    setRetentionForm({ connectionId: connections[0]?.id || '', name: '', retentionDays: 30, fileTypes: ['*'] })
    setShowRetentionModal(true)
  }

  function openEditRetention(config: RetentionConfig) {
    setEditingRetention(config)
    setRetentionForm({
      connectionId: config.connectionId,
      name: config.name,
      retentionDays: config.retentionDays,
      fileTypes: config.fileTypes,
    })
    setShowRetentionModal(true)
  }

  async function handleSaveRetention() {
    setIsSavingRetention(true)
    try {
      if (editingRetention) {
        await retentionApi.update(editingRetention.id, retentionForm)
      } else {
        await retentionApi.create(retentionForm)
      }
      setShowRetentionModal(false)
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsSavingRetention(false)
    }
  }

  async function handleToggleRetention(id: string) {
    try {
      await retentionApi.toggle(id)
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleDeleteRetention(id: string) {
    if (!confirm('Delete this retention config?')) return
    try {
      await retentionApi.delete(id)
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  function toggleFileType(fileType: string) {
    setRetentionForm(prev => {
      const types = prev.fileTypes.includes(fileType)
        ? prev.fileTypes.filter(t => t !== fileType)
        : [...prev.fileTypes, fileType]
      return { ...prev, fileTypes: types.length > 0 ? types : ['*'] }
    })
  }

  if (isLoading) {
    return (
      <DashboardLayout title="Files">
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50"><circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" /></svg>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Files">
      {/* Storage Stats */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          <div className="lg:col-span-2 bg-surface-container-low border border-outline-variant rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-on-surface-variant text-xs uppercase tracking-wider font-medium">Total Storage Used</span>
            </div>
            <div className="flex items-end gap-3 mb-4">
              <span className="font-headline-lg text-headline-lg text-on-surface">{formatFileSize(stats.totalOriginalSize)}</span>
              <span className="text-on-surface-variant text-sm mb-1">/ {stats.capacityGB || 100} GB capacity</span>
            </div>
            <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden mb-4">
              <div className="h-full bg-primary rounded-full" style={{ width: `${stats.usedPercent || 0}%` }} />
            </div>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 flex flex-col items-center justify-center">
            <span className="material-symbols-outlined text-primary text-4xl mb-3">folder</span>
            <span className="text-on-surface-variant text-xs uppercase tracking-wider font-medium mb-1">Total Files</span>
            <span className="font-headline-lg text-headline-lg text-on-surface">{stats.totalBackups}</span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-surface-container-low border border-outline-variant rounded-lg p-1 w-fit">
        <button
          onClick={() => setActiveTab('files')}
          className={`px-4 py-2 rounded font-label-md text-label-md transition-all ${
            activeTab === 'files' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[16px] mr-1.5 align-middle">folder</span>
          Files
        </button>
        <button
          onClick={() => setActiveTab('retention')}
          className={`px-4 py-2 rounded font-label-md text-label-md transition-all ${
            activeTab === 'retention' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[16px] mr-1.5 align-middle">schedule</span>
          Retention ({retentions.length})
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">{error}</div>
      )}

      {/* Files Tab */}
      {activeTab === 'files' && (
        tree.length === 0 ? (
          <div className="text-center py-20 bg-surface-container-low border border-outline-variant rounded-xl">
            <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">folder_off</span>
            <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">No files found</h2>
            <p className="text-on-surface-variant">Create a backup to see files here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tree.map(conn => {
              const isExpanded = expandedConnections.has(conn.connectionId)
              const dbColor = DB_TYPE_COLORS[conn.connectionType] || '#666'

              return (
                <div key={conn.connectionId} className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
                  <div
                    onClick={() => toggleConnection(conn.connectionId)}
                    className="flex items-center justify-between p-4 cursor-pointer hover:bg-surface-container-high transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`material-symbols-outlined text-on-surface-variant transition-transform ${isExpanded ? 'rotate-90' : ''}`}>chevron_right</span>
                      <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-surface-container-highest" style={{ borderLeft: `4px solid ${dbColor}` }}>
                        <span className="material-symbols-outlined" style={{ color: dbColor }}>{getDbIcon(conn.connectionType)}</span>
                      </div>
                      <div>
                        <h3 className="font-headline-sm text-headline-sm text-on-surface">{conn.connectionName}</h3>
                        <p className="text-on-surface-variant text-xs">{conn.databaseName} • {conn.fileCount} files • Retention: {conn.retentionDays} days</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-on-surface font-medium text-sm">{formatFileSize(conn.totalSize)}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDeleteAllFiles(conn.connectionId, conn.connectionName) }}
                        className="material-symbols-outlined text-on-surface-variant hover:text-error text-[18px] p-1 rounded transition-colors"
                        title="Delete all files"
                      >delete_sweep</button>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="border-t border-outline-variant">
                      {conn.files.map(file => (
                        <div key={file.id} className="flex items-center justify-between px-6 py-3 hover:bg-surface-container-high transition-colors border-b border-outline-variant last:border-b-0">
                          <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => navigate(`/files/${file.id}`)}>
                            <span className="material-symbols-outlined text-on-surface-variant text-[18px]">description</span>
                            <div>
                              <p className="text-on-surface text-sm">{file.filename}</p>
                              <p className="text-on-surface-variant text-xs">{formatRelativeTime(file.createdAt)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-on-surface-variant text-sm">{formatFileSize(file.fileSize)}</span>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDeleteFile(file.id) }}
                              disabled={deletingId === file.id}
                              className="material-symbols-outlined text-on-surface-variant hover:text-error text-[18px] p-1 rounded transition-colors disabled:opacity-50"
                            >{deletingId === file.id ? 'hourglass_empty' : 'delete'}</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )
      )}

      {/* Retention Tab */}
      {activeTab === 'retention' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-on-surface-variant text-sm">Auto-delete files older than configured days</p>
            <button
              onClick={openAddRetention}
              className="bg-primary text-on-primary px-4 py-2 rounded-lg font-label-md text-label-md flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Add Rule
            </button>
          </div>

          {retentions.length === 0 ? (
            <div className="text-center py-16 bg-surface-container-low border border-outline-variant rounded-xl">
              <span className="material-symbols-outlined text-6xl text-on-surface-variant/30 mb-4">schedule</span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">No retention rules</h2>
              <p className="text-on-surface-variant mb-4">Add a rule to automatically delete old backup files.</p>
              <button
                onClick={openAddRetention}
                className="inline-flex items-center gap-2 bg-primary text-on-primary px-5 py-2.5 rounded-lg font-headline-sm active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                Add Rule
              </button>
            </div>
          ) : (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant text-[11px] font-medium uppercase tracking-wider">
                    <th className="text-left px-6 py-3">Name</th>
                    <th className="text-left px-6 py-3">Connection</th>
                    <th className="text-left px-6 py-3">Retention</th>
                    <th className="text-left px-6 py-3">File Types</th>
                    <th className="text-left px-6 py-3">Last Run</th>
                    <th className="text-center px-6 py-3">Active</th>
                    <th className="text-right px-6 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {retentions.map(config => (
                    <tr key={config.id} className="border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high transition-colors">
                      <td className="px-6 py-3.5 text-on-surface text-sm font-medium">{config.name}</td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[16px]" style={{ color: DB_TYPE_COLORS[config.connectionType || ''] || '#666' }}>
                            {getDbIcon(config.connectionType as any || 'postgresql')}
                          </span>
                          <span className="text-on-surface-variant text-sm">{config.connectionName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-on-surface text-sm">{config.retentionDays} days</td>
                      <td className="px-6 py-3.5">
                        <div className="flex gap-1">
                          {config.fileTypes.map(ft => (
                            <span key={ft} className="text-[10px] px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant">
                              {ft === '*' ? 'all' : `.${ft}`}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-on-surface-variant text-sm">
                        {config.lastRunAt ? `${formatRelativeTime(config.lastRunAt)} (${config.lastDeletedCount} deleted)` : 'Never'}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <button
                          onClick={() => handleToggleRetention(config.id)}
                          className={`w-10 h-6 rounded-full transition-colors relative ${config.isActive ? 'bg-primary' : 'bg-surface-container-highest'}`}
                        >
                          <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${config.isActive ? 'translate-x-5' : 'translate-x-1'}`} />
                        </button>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditRetention(config)}
                            className="material-symbols-outlined text-on-surface-variant hover:text-primary text-[18px] p-1 rounded transition-colors"
                          >edit</button>
                          <button
                            onClick={() => handleDeleteRetention(config.id)}
                            className="material-symbols-outlined text-on-surface-variant hover:text-error text-[18px] p-1 rounded transition-colors"
                          >delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Retention Modal */}
      {showRetentionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl w-full max-w-md mx-4 shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-outline-variant">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                {editingRetention ? 'Edit Retention Rule' : 'New Retention Rule'}
              </h2>
              <button onClick={() => setShowRetentionModal(false)} className="material-symbols-outlined text-on-surface-variant hover:text-on-surface p-1 rounded">close</button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Connection</label>
                <select
                  value={retentionForm.connectionId}
                  onChange={(e) => setRetentionForm({ ...retentionForm, connectionId: e.target.value })}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                  disabled={!!editingRetention}
                >
                  <option value="">Select connection</option>
                  {connections.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.databaseName})</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Rule Name</label>
                <input
                  type="text"
                  placeholder="e.g., Delete old dev backups"
                  value={retentionForm.name}
                  onChange={(e) => setRetentionForm({ ...retentionForm, name: e.target.value })}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Delete files older than (days)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={retentionForm.retentionDays}
                  onChange={(e) => setRetentionForm({ ...retentionForm, retentionDays: parseInt(e.target.value) || 30 })}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">File Types</label>
                <div className="flex flex-wrap gap-2">
                  {FILE_TYPE_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => toggleFileType(opt.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        retentionForm.fileTypes.includes(opt.value)
                          ? 'bg-primary/10 border border-primary/30 text-primary'
                          : 'bg-surface-container-highest border border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t border-outline-variant">
              <button onClick={() => setShowRetentionModal(false)} className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface font-headline-sm transition-colors active:scale-95">Cancel</button>
              <button
                onClick={handleSaveRetention}
                disabled={isSavingRetention || !retentionForm.connectionId || !retentionForm.name || retentionForm.retentionDays < 1}
                className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
              >
                {isSavingRetention ? 'Saving...' : editingRetention ? 'Update Rule' : 'Create Rule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
