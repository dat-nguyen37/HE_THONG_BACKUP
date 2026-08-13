import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { connectionsApi } from '../../../services/connectionsApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'
import { Connection, TestConnectionResult } from '../../../shared/types'

const DB_TYPE_ICONS: Record<string, { icon: string; color: string }> = {
  postgresql: { icon: 'pets', color: '#336791' },
  mysql: { icon: 'water_drop', color: '#00758f' },
  mongodb: { icon: 'eco', color: '#47a248' },
  mssql: { icon: 'storage', color: '#cc2927' },
}

const STATUS_MAP: Record<string, { label: string; bgColor: string; textColor: string; dotColor: string }> = {
  connected: { label: 'CONNECTED', bgColor: 'bg-green-500/10', textColor: 'text-green-400', dotColor: 'bg-green-400' },
  error: { label: 'ERROR', bgColor: 'bg-error/10', textColor: 'text-error', dotColor: 'bg-error' },
  disconnected: { label: 'DISCONNECTED', bgColor: 'bg-on-surface-variant/10', textColor: 'text-on-surface-variant', dotColor: 'bg-on-surface-variant' },
}

export default function ConnectionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [connection, setConnection] = useState<Connection | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestConnectionResult | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (id) loadConnection(id)
  }, [id])

  async function loadConnection(connId: string) {
    try {
      const res = await connectionsApi.getById(connId)
      setConnection(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load connection')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleTest() {
    if (!id) return
    setIsTesting(true)
    try {
      const res = await connectionsApi.test(id)
      setTestResult(res)
      await loadConnection(id)
    } catch (err) {
      setTestResult({ success: false, message: err instanceof ApiError ? err.message : 'Test failed' })
    } finally {
      setIsTesting(false)
    }
  }

  async function handleDelete() {
    if (!id || !confirm('Are you sure you want to delete this connection?')) return
    setIsDeleting(true)
    try {
      await connectionsApi.delete(id)
      navigate('/connections')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete')
    } finally {
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50">
            <circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" />
          </svg>
        </div>
      </DashboardLayout>
    )
  }

  if (error || !connection) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="text-on-surface-variant mb-4">{error || 'Connection not found'}</p>
          <button onClick={() => navigate('/connections')} className="text-primary hover:underline">Back to connections</button>
        </div>
      </DashboardLayout>
    )
  }

  const dbInfo = DB_TYPE_ICONS[connection.type] || DB_TYPE_ICONS.postgresql
  const statusInfo = STATUS_MAP[connection.status] || STATUS_MAP.disconnected

  return (
    <DashboardLayout title={connection.name}>
      <div className="max-w-4xl">
        {/* Actions */}
        <div className="flex justify-between items-center mb-6">
          <button onClick={() => navigate('/connections')} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors">
            <span className="material-symbols-outlined">arrow_back</span>
            Back to connections
          </button>
          <div className="flex gap-3">
            <button
              onClick={handleTest}
              disabled={isTesting}
              className="px-4 py-2 bg-surface-container-low border border-outline-variant text-on-surface rounded-lg font-label-md flex items-center gap-2 hover:bg-surface-container-high active:scale-95 transition-all disabled:opacity-50"
            >
              {isTesting ? (
                <svg className="spinner" viewBox="0 0 50 50" style={{ width: 16, height: 16 }}>
                  <circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" />
                </svg>
              ) : (
                <span className="material-symbols-outlined text-[18px]">power</span>
              )}
              Test Connection
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="px-4 py-2 bg-[#ef4444]/10 text-[#ef4444] border border-[#ef4444]/20 rounded-lg font-label-md flex items-center gap-2 hover:bg-[#ef4444]/20 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">delete</span>
              Delete
            </button>
          </div>
        </div>

        {/* Connection Info Card */}
        <div
          className="bg-surface-container-low border border-outline-variant rounded-xl p-6 mb-6"
          style={{ borderLeft: `4px solid ${dbInfo.color}` }}
        >
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="font-headline-lg text-headline-lg text-primary mb-1">{connection.name}</h2>
              <p className="text-on-surface-variant capitalize">{connection.type} Database</p>
            </div>
            <div className={`${statusInfo.bgColor} ${statusInfo.textColor} px-3 py-1.5 rounded-full text-[11px] font-bold border border-current/20 flex items-center gap-1.5`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotColor} ${connection.status === 'connected' ? 'animate-pulse' : ''}`} />
              {statusInfo.label}
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <span className="text-on-surface-variant text-xs font-medium">Type</span>
              <div className="flex items-center gap-2 mt-1">
                <span className="material-symbols-outlined text-[18px]" style={{ color: dbInfo.color }}>{dbInfo.icon}</span>
                <span className="text-on-surface text-sm capitalize">{connection.type}</span>
              </div>
            </div>
            <div>
              <span className="text-on-surface-variant text-xs font-medium">Host</span>
              <p className="text-on-surface text-sm mt-1 font-mono">{connection.host}</p>
            </div>
            <div>
              <span className="text-on-surface-variant text-xs font-medium">Port</span>
              <p className="text-on-surface text-sm mt-1 font-mono">{connection.port}</p>
            </div>
            <div>
              <span className="text-on-surface-variant text-xs font-medium">Last Ping</span>
              <p className="text-on-surface text-sm mt-1 font-mono">{connection.lastPingMs ? `${connection.lastPingMs}ms` : 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Test Result */}
        {testResult && (
          <div className={`p-4 rounded-xl border ${testResult.success ? 'bg-green-500/5 border-green-500/20' : 'bg-[#ef4444]/5 border-[#ef4444]/20'}`}>
            <div className="flex items-center gap-2">
              <span className={`material-symbols-outlined ${testResult.success ? 'text-green-500' : 'text-[#ef4444]'}`}>
                {testResult.success ? 'check_circle' : 'error'}
              </span>
              <span className={testResult.success ? 'text-green-500' : 'text-[#ef4444]'}>{testResult.message}</span>
              {testResult.latencyMs && <span className="text-on-surface-variant text-sm ml-auto">{testResult.latencyMs}ms</span>}
            </div>
          </div>
        )}

        {connection.errorMessage && (
          <div className="mt-4 p-4 rounded-xl bg-[#ef4444]/5 border border-[#ef4444]/20">
            <p className="text-[#ef4444] text-sm">{connection.errorMessage}</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
