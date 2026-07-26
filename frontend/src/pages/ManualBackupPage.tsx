import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { backupsApi, Backup, formatFileSize, formatTimestamp } from '../services/backupsApi'
import { connectionsApi, Connection } from '../services/connectionsApi'
import { ApiError } from '../services/api'
import DashboardLayout from '../components/DashboardLayout'

const STATUS_MAP: Record<string, { label: string; color: string; dotColor: string }> = {
  completed: { label: 'Success', color: 'text-green-500', dotColor: 'bg-green-500' },
  failed: { label: 'Failed', color: 'text-error', dotColor: 'bg-error' },
}

const DB_TYPE_ICONS: Record<string, { icon: string; color: string }> = {
  postgresql: { icon: 'pets', color: '#336791' },
  mysql: { icon: 'water_drop', color: '#00758f' },
  mongodb: { icon: 'eco', color: '#47a248' },
  mssql: { icon: 'storage', color: '#cc2927' },
}

export default function ManualBackupPage() {
  const navigate = useNavigate()
  const [connections, setConnections] = useState<Connection[]>([])
  const [selectedConnection, setSelectedConnection] = useState<Connection | null>(null)
  const [recentBackups, setRecentBackups] = useState<Backup[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isStarting, setIsStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [connsRes, backupsRes] = await Promise.all([
        connectionsApi.getAll(),
        backupsApi.getAll(1, 10),
      ])
      setConnections(connsRes)
      setRecentBackups(backupsRes)
      if (connsRes.length > 0) setSelectedConnection(connsRes[0])
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleStartBackup() {
    if (!selectedConnection) return
    setIsStarting(true)
    try {
      const res = await backupsApi.create(selectedConnection.id)
      navigate(`/backups/${res.id}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to start backup')
    } finally {
      setIsStarting(false)
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout title="Manual Backup">
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50">
            <circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" />
          </svg>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Manual Backup">
      <p className="text-on-surface-variant text-sm mb-6">Create an immediate backup of your database</p>

      <div className="max-w-4xl">
        {/* Select Database Card */}
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 mb-8">
          <h2 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest mb-4">Select Database *</h2>

          {connections.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-on-surface-variant mb-4">No connections available</p>
              <Link to="/connections/new" className="text-primary hover:underline">Add a connection</Link>
            </div>
          ) : (
            <>
              <select
                value={selectedConnection?.id || ''}
                onChange={(e) => setSelectedConnection(connections.find(c => c.id === e.target.value) || null)}
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all appearance-none mb-5"
              >
                {connections.map(conn => (
                  <option key={conn.id} value={conn.id}>{conn.name} ({conn.type}) - {conn.host}</option>
                ))}
              </select>

              {selectedConnection && (
                <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-primary text-[20px]">info</span>
                    <span className="font-label-md text-label-md text-on-surface-variant">Database Info</span>
                  </div>
                  <div className="grid grid-cols-4 gap-6">
                    <div>
                      <span className="text-on-surface-variant text-xs font-medium">Type</span>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="material-symbols-outlined text-[16px]" style={{ color: DB_TYPE_ICONS[selectedConnection.type]?.color }}>
                          {DB_TYPE_ICONS[selectedConnection.type]?.icon || 'database'}
                        </span>
                        <span className="text-on-surface text-sm capitalize">{selectedConnection.type}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-on-surface-variant text-xs font-medium">Host</span>
                      <p className="text-on-surface text-sm mt-1.5 font-mono">{selectedConnection.host}:{selectedConnection.port}</p>
                    </div>
                    <div>
                      <span className="text-on-surface-variant text-xs font-medium">Database</span>
                      <p className="text-on-surface text-sm mt-1.5">{selectedConnection.databaseName}</p>
                    </div>
                    <div>
                      <span className="text-on-surface-variant text-xs font-medium">Status</span>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <div className={`w-2 h-2 rounded-full ${selectedConnection.status === 'connected' ? 'bg-green-500' : 'bg-error'}`} />
                        <span className="text-sm capitalize">{selectedConnection.status}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end mt-5">
                <button
                  onClick={handleStartBackup}
                  disabled={isStarting || !selectedConnection || selectedConnection.status !== 'connected'}
                  className="bg-primary text-on-primary px-6 py-2.5 rounded-lg font-headline-sm flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[20px]">play_arrow</span>
                  Start Backup
                </button>
              </div>
            </>
          )}

          {error && (
            <div className="mt-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">{error}</div>
          )}
        </div>

        {/* Recent Backups */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Recent Manual Backups</h2>
            <Link to="/backups" className="text-primary text-sm hover:underline">View All History</Link>
          </div>

          {recentBackups.length === 0 ? (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-8 text-center">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant/30 mb-2">backup</span>
              <p className="text-on-surface-variant">No backups yet</p>
            </div>
          ) : (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant text-[11px] font-medium uppercase tracking-wider">
                    <th className="text-left px-6 py-3">Timestamp</th>
                    <th className="text-left px-6 py-3">Target</th>
                    <th className="text-left px-6 py-3">Status</th>
                    <th className="text-right px-6 py-3">Size</th>
                  </tr>
                </thead>
                <tbody>
                  {recentBackups.map(backup => {
                    const statusInfo = STATUS_MAP[backup.status] || { label: backup.status, color: 'text-on-surface-variant', dotColor: 'bg-on-surface-variant' }
                    return (
                      <tr
                        key={backup.id}
                        onClick={() => navigate(`/backups/${backup.id}`)}
                        className="border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-4 text-on-surface text-sm">{formatTimestamp(backup.createdAt)}</td>
                        <td className="px-6 py-4 text-on-surface text-sm">{backup.connectionName}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${statusInfo.dotColor}`} />
                            <span className={`text-sm ${statusInfo.color}`}>{statusInfo.label}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-on-surface text-sm text-right">
                          {backup.status === 'failed' ? (
                            <span className="text-error text-xs">{backup.errorMessage || 'Error'}</span>
                          ) : backup.fileSize ? (
                            formatFileSize(backup.fileSize)
                          ) : 'N/A'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
