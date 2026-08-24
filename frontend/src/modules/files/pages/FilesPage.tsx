import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { filesApi } from '../../../services/filesApi'
import { connectionsApi } from '../../../services/connectionsApi'
import { retentionApi } from '../../../services/retentionApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'
import { FileItem, StorageStats, ConnectionTree, Connection, RetentionConfig, FILE_TYPE_OPTIONS } from '../../../shared/types'
import { formatFileSize, formatRelativeTime, getDbIcon } from '../../../shared/utils/format'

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
  const [stats, setStats] = useState<StorageStats | null>(null)
  const [connections, setConnections] = useState<Connection[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Directories state (paginated)
  const [directories, setDirectories] = useState<ConnectionTree[]>([])
  const [dirPage, setDirPage] = useState(1)
  const [dirTotalPages, setDirTotalPages] = useState(1)
  const [dirTotal, setDirTotal] = useState(0)
  const dirLimit = 10

  // Files state (paginated, per connection)
  const [expandedConnection, setExpandedConnection] = useState<string | null>(null)
  const [connectionFiles, setConnectionFiles] = useState<FileItem[]>([])
  const [filePage, setFilePage] = useState(1)
  const [fileTotalPages, setFileTotalPages] = useState(1)
  const [fileTotal, setFileTotal] = useState(0)
  const [loadingFiles, setLoadingFiles] = useState(false)
  const fileLimit = 10

  // Retention state
  const [retentions, setRetentions] = useState<RetentionConfig[]>([])
  const [retPage, setRetPage] = useState(1)
  const [retTotalPages, setRetTotalPages] = useState(1)
  const retLimit = 10

  // Retention modal
  const [showRetentionModal, setShowRetentionModal] = useState(false)
  const [editingRetention, setEditingRetention] = useState<RetentionConfig | null>(null)
  const [retentionForm, setRetentionForm] = useState({ connectionId: '', name: '', retentionDays: 30, fileTypes: ['*'] })
  const [isSavingRetention, setIsSavingRetention] = useState(false)

  useEffect(() => { loadInitialData() }, [])
  useEffect(() => { loadDirectories() }, [dirPage])
  useEffect(() => { loadRetentions() }, [retPage])

  async function loadInitialData() {
    try {
      setIsLoading(true)
      const [statsRes, connsRes] = await Promise.all([
        filesApi.getStats(),
        connectionsApi.getAll(),
      ])
      setStats(statsRes)
      setConnections(connsRes)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function loadDirectories() {
    try {
      const result = await filesApi.getDirectories(dirPage, dirLimit)
      setDirectories(result.directories)
      setDirTotalPages(result.totalPages)
      setDirTotal(result.total)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function loadFilesByConnection(connectionId: string) {
    setLoadingFiles(true)
    try {
      const result = await filesApi.getFilesByConnection(connectionId, filePage, fileLimit)
      setConnectionFiles(result.files)
      setFileTotalPages(result.totalPages)
      setFileTotal(result.total)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setLoadingFiles(false)
    }
  }

  async function loadRetentions() {
    try {
      // For now, load all and paginate client-side
      const allRetentions = await retentionApi.getAll()
      const start = (retPage - 1) * retLimit
      const end = start + retLimit
      setRetentions(allRetentions.slice(start, end))
      setRetTotalPages(Math.ceil(allRetentions.length / retLimit))
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  function toggleConnection(connectionId: string) {
    if (expandedConnection === connectionId) {
      setExpandedConnection(null)
      setConnectionFiles([])
    } else {
      setExpandedConnection(connectionId)
      setFilePage(1)
      loadFilesByConnection(connectionId)
    }
  }

  async function handleDeleteFile(fileId: string) {
    if (!confirm('Are you sure you want to delete this file?')) return
    setDeletingId(fileId)
    try {
      await filesApi.delete(fileId)
      if (expandedConnection) {
        loadFilesByConnection(expandedConnection)
      }
      loadDirectories()
      if (stats) {
        const newStats = await filesApi.getStats()
        setStats(newStats)
      }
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
      setExpandedConnection(null)
      setConnectionFiles([])
      loadDirectories()
      if (stats) {
        const newStats = await filesApi.getStats()
        setStats(newStats)
      }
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
      loadRetentions()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsSavingRetention(false)
    }
  }

  async function handleToggleRetention(id: string) {
    try {
      await retentionApi.toggle(id)
      loadRetentions()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleDeleteRetention(id: string) {
    if (!confirm('Xóa cấu hình retention này?')) return
    try {
      await retentionApi.delete(id)
      loadRetentions()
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
      <DashboardLayout title="Kho lưu trữ">
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50"><circle className="path" cx="25" cy="25" fill="none" r="20" strokeWidth="5" /></svg>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Kho lưu trữ">
      {/* Storage Stats */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          <div className="lg:col-span-2 bg-surface-container-low border border-outline-variant rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-on-surface-variant text-xs uppercase tracking-wider font-medium">Dung lượng đã dùng</span>
            </div>
            <div className="flex items-end gap-3 mb-4">
              <span className="font-headline-lg text-headline-lg text-on-surface">{formatFileSize(stats.totalOriginalSize)}</span>
              <span className="text-on-surface-variant text-sm mb-1">/ {stats.capacityGB || 100} GB dung lượng</span>
            </div>
            <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden mb-4">
              <div className="h-full bg-primary rounded-full" style={{ width: `${stats.usedPercent || 0}%` }} />
            </div>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 flex flex-col items-center justify-center">
            <span className="material-symbols-outlined text-primary text-4xl mb-3">folder</span>
            <span className="text-on-surface-variant text-xs uppercase tracking-wider font-medium mb-1">Tổng số file</span>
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
          Tự động xóa
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">{error}</div>
      )}

      {/* Files Tab */}
      {activeTab === 'files' && (
        <div>
          {directories.length === 0 ? (
            <div className="text-center py-20 bg-surface-container-low border border-outline-variant rounded-xl">
              <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">folder_off</span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">Chưa có file nào</h2>
              <p className="text-on-surface-variant">Tạo bản sao lưu để xem file tại đây.</p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {directories.map(dir => {
                  const isExpanded = expandedConnection === dir.connectionId
                  const dbColor = DB_TYPE_COLORS[dir.connectionType] || '#666'

                  return (
                    <div key={dir.connectionId} className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
                      <div
                        onClick={() => toggleConnection(dir.connectionId)}
                        className="flex items-center justify-between p-4 cursor-pointer hover:bg-surface-container-high transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`material-symbols-outlined text-on-surface-variant transition-transform ${isExpanded ? 'rotate-90' : ''}`}>chevron_right</span>
                          <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-surface-container-highest" style={{ borderLeft: `4px solid ${dbColor}` }}>
                            <span className="material-symbols-outlined" style={{ color: dbColor }}>{getDbIcon(dir.connectionType)}</span>
                          </div>
                          <div>
                            <h3 className="font-headline-sm text-headline-sm text-on-surface">{dir.connectionName}</h3>
                            <p className="text-on-surface-variant text-xs">{dir.databaseName} • {dir.fileCount} files • Giữ: {dir.retentionDays} ngày</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-on-surface font-medium text-sm">{formatFileSize(dir.totalSize)}</span>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteAllFiles(dir.connectionId, dir.connectionName) }}
                            className="material-symbols-outlined text-on-surface-variant hover:text-error text-[18px] p-1 rounded transition-colors"
                            title="Delete all files"
                          >delete_sweep</button>
                        </div>
                      </div>

                      {/* Files (loaded on demand) */}
                      {isExpanded && (
                        <div className="border-t border-outline-variant">
                          {loadingFiles ? (
                            <div className="flex items-center justify-center py-8">
                              <svg className="spinner" viewBox="0 0 50 50"><circle className="path" cx="25" cy="25" fill="none" r="20" strokeWidth="5" /></svg>
                            </div>
                          ) : connectionFiles.length === 0 ? (
                            <div className="py-8 text-center text-on-surface-variant text-sm">Không có file trong kết nối này</div>
                          ) : (
                            <>
                              {connectionFiles.map(file => (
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

                              {/* File Pagination */}
                              {fileTotalPages > 1 && (
                                <div className="flex items-center justify-between px-6 py-3 bg-surface-container-highest/50">
                                  <span className="text-on-surface-variant text-xs">
                                    Trang {filePage} / {fileTotalPages} ({fileTotal} files)
                                  </span>
                                  <div className="flex gap-1">
                                    <button
                                      onClick={() => { setFilePage(p => Math.max(1, p - 1)); loadFilesByConnection(dir.connectionId) }}
                                      disabled={filePage === 1}
                                      className="px-3 py-1 rounded text-xs bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                                    >
                                      Trước
                                    </button>
                                    <button
                                      onClick={() => { setFilePage(p => Math.min(fileTotalPages, p + 1)); loadFilesByConnection(dir.connectionId) }}
                                      disabled={filePage === fileTotalPages}
                                      className="px-3 py-1 rounded text-xs bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                                    >
                                      Sau
                                    </button>
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Directory Pagination */}
              {dirTotalPages > 1 && (
                <div className="flex items-center justify-between mt-4 p-4 bg-surface-container-low border border-outline-variant rounded-xl">
                  <span className="text-on-surface-variant text-sm">
                    Trang {dirPage} / {dirTotalPages} ({dirTotal} thư mục)
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setDirPage(p => Math.max(1, p - 1))}
                      disabled={dirPage === 1}
                      className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                    >
                      ← Trước
                    </button>
                    <button
                      onClick={() => setDirPage(p => Math.min(dirTotalPages, p + 1))}
                      disabled={dirPage === dirTotalPages}
                      className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                    >
                      Sau →
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Retention Tab */}
      {activeTab === 'retention' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-on-surface-variant text-sm">Tự động xóa file cũ hơn số ngày cấu hình</p>
            <button
              onClick={openAddRetention}
              className="bg-primary text-on-primary px-4 py-2 rounded-lg font-label-md text-label-md flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Thêm quy tắc
            </button>
          </div>

          {retentions.length === 0 ? (
            <div className="text-center py-16 bg-surface-container-low border border-outline-variant rounded-xl">
              <span className="material-symbols-outlined text-6xl text-on-surface-variant/30 mb-4">schedule</span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">Chưa có quy tắc retention</h2>
              <p className="text-on-surface-variant">Thêm quy tắc để tự động xóa file cũ.</p>
            </div>
          ) : (
            <>
              <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-outline-variant text-on-surface-variant text-[11px] font-medium uppercase tracking-wider">
                      <th className="text-left px-6 py-3">Tên</th>
                      <th className="text-left px-6 py-3">Kết nối</th>
                      <th className="text-left px-6 py-3">Giữ (ngày)</th>
                      <th className="text-left px-6 py-3">Loại file</th>
                      <th className="text-left px-6 py-3">Lần chạy cuối</th>
                      <th className="text-left px-6 py-3">Kích hoạt</th>
                      <th className="text-right px-6 py-3">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {retentions.map(ret => (
                      <tr key={ret.id} className="border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high transition-colors">
                        <td className="px-6 py-3.5 text-on-surface text-sm font-medium">{ret.name}</td>
                        <td className="px-6 py-3.5 text-on-surface-variant text-sm">{ret.connectionName || 'N/A'}</td>
                        <td className="px-6 py-3.5 text-on-surface text-sm">{ret.retentionDays} ngày</td>
                        <td className="px-6 py-3.5">
                          <span className="text-xs px-2 py-1 rounded bg-surface-container-highest text-on-surface-variant">
                            {ret.fileTypes.includes('*') ? 'Tất cả' : ret.fileTypes.join(', ')}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-on-surface-variant text-sm">
                          {ret.lastRunAt ? formatRelativeTime(ret.lastRunAt) : 'Chưa chạy'}
                        </td>
                        <td className="px-6 py-3.5">
                          <button
                            onClick={() => handleToggleRetention(ret.id)}
                            className={`w-10 h-5 rounded-full transition-colors ${ret.isActive ? 'bg-primary' : 'bg-surface-container-highest'}`}
                          >
                            <div className={`w-4 h-4 rounded-full bg-white transition-transform ${ret.isActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
                          </button>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEditRetention(ret)}
                              className="material-symbols-outlined text-on-surface-variant hover:text-primary text-[18px] p-1 rounded transition-colors"
                            >edit</button>
                            <button
                              onClick={() => handleDeleteRetention(ret.id)}
                              className="material-symbols-outlined text-on-surface-variant hover:text-error text-[18px] p-1 rounded transition-colors"
                            >delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Retention Pagination */}
              {retTotalPages > 1 && (
                <div className="flex items-center justify-between mt-4 p-4 bg-surface-container-low border border-outline-variant rounded-xl">
                  <span className="text-on-surface-variant text-sm">
                    Page {retPage} of {retTotalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setRetPage(p => Math.max(1, p - 1))}
                      disabled={retPage === 1}
                      className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                    >
                      ← Previous
                    </button>
                    <button
                      onClick={() => setRetPage(p => Math.min(retTotalPages, p + 1))}
                      disabled={retPage === retTotalPages}
                      className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                    >
                      Next →
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Retention Modal */}
      {showRetentionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 w-full max-w-lg mx-4 shadow-2xl">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-5">
              {editingRetention ? 'Edit Retention Rule' : 'New Retention Rule'}
            </h2>

            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Name</label>
                <input
                  type="text"
                  value={retentionForm.name}
                  onChange={(e) => setRetentionForm({ ...retentionForm, name: e.target.value })}
                  placeholder="e.g., Daily cleanup"
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Connection</label>
                <select
                  value={retentionForm.connectionId}
                  onChange={(e) => setRetentionForm({ ...retentionForm, connectionId: e.target.value })}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                >
                  <option value="">Select connection</option>
                  {connections.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Retention Days</label>
                <input
                  type="number"
                  value={retentionForm.retentionDays}
                  onChange={(e) => setRetentionForm({ ...retentionForm, retentionDays: parseInt(e.target.value) || 30 })}
                  min="1"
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
                      className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                        retentionForm.fileTypes.includes(opt.value)
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-highest text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowRetentionModal(false)}
                className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveRetention}
                disabled={isSavingRetention || !retentionForm.connectionId || !retentionForm.name}
                className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
              >
                {isSavingRetention ? 'Saving...' : editingRetention ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
