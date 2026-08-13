import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { connectionsApi } from '../../../services/connectionsApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'
import { Connection, ConnectionHealth, CreateConnectionDTO, DatabaseType } from '../../../shared/types'

const DB_TYPE_ICONS: Record<string, { icon: string; color: string; borderColor: string }> = {
  postgresql: { icon: 'pets', color: '#336791', borderColor: '#336791' },
  mysql: { icon: 'water_drop', color: '#00758f', borderColor: '#00758f' },
  mongodb: { icon: 'eco', color: '#47a248', borderColor: '#47a248' },
  mssql: { icon: 'storage', color: '#cc2927', borderColor: '#cc2927' },
}

const STATUS_MAP: Record<string, { label: string; color: string; dotColor: string }> = {
  connected: { label: 'Connected', color: 'text-green-500', dotColor: 'bg-green-500' },
  error: { label: 'Error', color: 'text-error', dotColor: 'bg-error' },
  disconnected: { label: 'Disconnected', color: 'text-on-surface-variant', dotColor: 'bg-on-surface-variant' },
  testing: { label: 'Testing...', color: 'text-primary', dotColor: 'bg-primary' },
}

const DB_TYPES: { value: DatabaseType; label: string; defaultPort: number }[] = [
  { value: 'postgresql', label: 'PostgreSQL', defaultPort: 5432 },
  { value: 'mysql', label: 'MySQL', defaultPort: 3306 },
  { value: 'mongodb', label: 'MongoDB', defaultPort: 27017 },
  { value: 'mssql', label: 'MS SQL Server', defaultPort: 1433 },
]

const EMPTY_FORM: CreateConnectionDTO = {
  name: '',
  type: 'postgresql',
  host: 'localhost',
  port: 5432,
  username: '',
  password: '',
  databaseName: '',
  uri: '',
}

export default function ConnectionsPage() {
  const navigate = useNavigate()
  const [connections, setConnections] = useState<Connection[]>([])
  const [health, setHealth] = useState<ConnectionHealth | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [editingConnection, setEditingConnection] = useState<Connection | null>(null)
  const [form, setForm] = useState<CreateConnectionDTO>(EMPTY_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [connectionMode, setConnectionMode] = useState<'fields' | 'uri'>('fields')

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [connsRes, healthRes] = await Promise.all([
        connectionsApi.getAll(),
        connectionsApi.getHealth(),
      ])
      setConnections(connsRes)
      setHealth(healthRes)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  function openAddModal() {
    setEditingConnection(null)
    setForm(EMPTY_FORM)
    setTestResult(null)
    setShowPassword(false)
    setConnectionMode('fields')
    setShowModal(true)
  }

  function openEditModal(conn: Connection) {
    setEditingConnection(conn)
    const hasUri = conn.uri && conn.uri.trim() !== ''
    setConnectionMode(hasUri ? 'uri' : 'fields')
    setForm({
      name: conn.name,
      type: conn.type,
      host: conn.host,
      port: conn.port,
      username: conn.username,
      password: '',
      databaseName: conn.databaseName,
      uri: conn.uri || '',
    })
    setTestResult(null)
    setShowPassword(false)
    setShowModal(true)
  }

  function handleTypeChange(type: DatabaseType) {
    const dbType = DB_TYPES.find(d => d.value === type)
    setForm(prev => ({ ...prev, type, port: dbType?.defaultPort || 5432, uri: '' }))
    setConnectionMode('fields')
  }

  async function handleTest() {
    setIsTesting(true)
    setTestResult(null)
    try {
      // Only send uri for MongoDB with URI mode, remove empty password
      const testData: any = {
        ...form,
        uri: form.type === 'mongodb' && connectionMode === 'uri' ? form.uri : undefined,
      }
      if (!testData.password) {
        delete testData.password
      }
      const res = await connectionsApi.testNew(testData)
      setTestResult(res)
    } catch (err) {
      setTestResult({ success: false, message: err instanceof ApiError ? err.message : 'Test failed' })
    } finally {
      setIsTesting(false)
    }
  }

  async function handleSubmit() {
    setIsSubmitting(true)
    setError(null)
    try {
      // Only send uri for MongoDB with URI mode
      const submitData: any = {
        ...form,
        uri: form.type === 'mongodb' && connectionMode === 'uri' ? form.uri : undefined,
      }
      // Don't send empty password (especially for URI mode where password is in URI)
      if (!submitData.password) {
        delete submitData.password
      }
      if (editingConnection) {
        await connectionsApi.update(editingConnection.id, submitData)
      } else {
        await connectionsApi.create(submitData)
      }
      setShowModal(false)
      await loadData()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Operation failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  const filtered = connections.filter(
    c => c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
         c.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
         c.databaseName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (isLoading) {
    return (
      <DashboardLayout title="Connections">
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50"><circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" /></svg>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Database Connections">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
          <input
            type="text"
            placeholder="Search connections..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-surface-container-lowest border border-outline-variant rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-primary transition-all placeholder:text-on-surface-variant/50 w-64"
          />
        </div>
        <button
          onClick={openAddModal}
          className="bg-primary text-on-primary-container px-4 py-2.5 rounded-lg font-label-md text-label-md flex items-center gap-1.5 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Add Connection
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">{error}</div>
      )}

      {/* Empty State */}
      {connections.length === 0 ? (
        <div className="text-center py-20">
          <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">database</span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">No connections yet</h2>
          <p className="text-on-surface-variant mb-6">Add your first database connection to start backing up your data.</p>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-lg font-headline-sm active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Add Connection
          </button>
        </div>
      ) : (
        <>
          {/* Connections Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {filtered.map((conn) => {
              const dbInfo = DB_TYPE_ICONS[conn.type] || DB_TYPE_ICONS.postgresql
              const statusInfo = STATUS_MAP[conn.status] || STATUS_MAP.disconnected

              return (
                <div
                  key={conn.id}
                  className="bg-surface-container-low border border-outline-variant rounded-xl p-5 hover:bg-surface-container-high hover:border-primary/30 transition-all group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => navigate(`/connections/${conn.id}`)}>
                      <div
                        className="w-11 h-11 flex items-center justify-center rounded-lg bg-surface-container-highest shrink-0"
                        style={{ borderLeft: `4px solid ${dbInfo.borderColor}` }}
                      >
                        <span className="material-symbols-outlined" style={{ color: dbInfo.color }}>{dbInfo.icon}</span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors truncate">{conn.name}</h3>
                        <p className="text-on-surface-variant text-sm truncate">{conn.databaseName}</p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); openEditModal(conn) }}
                      className="material-symbols-outlined text-on-surface-variant hover:text-primary p-1 rounded transition-colors"
                    >
                      edit
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-sm cursor-pointer min-w-0" onClick={() => navigate(`/connections/${conn.id}`)}>
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-on-surface-variant text-xs capitalize px-2 py-0.5 rounded bg-surface-container-highest shrink-0">{conn.type}</span>
                      <span className="text-on-surface-variant truncate">{conn.host}:{conn.port}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <div className={`w-2 h-2 rounded-full ${statusInfo.dotColor} ${conn.status === 'connected' ? 'status-pulse' : ''}`} />
                      <span className={`text-xs ${statusInfo.color}`}>{statusInfo.label}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* System Health */}
          {health && health.total > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <span className="material-symbols-outlined text-primary text-[20px]">info</span>
                <span className="font-headline-sm text-headline-sm text-primary">System Health</span>
              </div>
              <p className="text-on-surface-variant text-sm mb-4">
                {health.connected} of {health.total} active database nodes are synchronized.
                {health.errors.length > 0 && ` '${health.errors.join(', ')}' requires attention.`}
              </p>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                  <span className="block text-on-surface-variant text-xs">Uptime</span>
                  <span className="block font-headline-sm text-headline-sm text-on-surface">{health.uptime}%</span>
                </div>
                <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                  <span className="block text-on-surface-variant text-xs">Last Sync</span>
                  <span className="block font-headline-sm text-headline-sm text-on-surface">{health.lastSync}</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl w-full max-w-lg mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-outline-variant">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                {editingConnection ? 'Edit Connection' : 'Add Database Connection'}
              </h2>
              <button onClick={() => setShowModal(false)} className="material-symbols-outlined text-on-surface-variant hover:text-on-surface p-1 rounded">
                close
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Connection Name */}
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Connection Name</label>
                <input
                  type="text"
                  placeholder="e.g., Production Database"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
                />
              </div>

              {/* Database Type */}
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Database Type</label>
                <div className="relative">
                  <select
                    value={form.type}
                    onChange={(e) => handleTypeChange(e.target.value as DatabaseType)}
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all appearance-none"
                  >
                    {DB_TYPES.map(db => (
                      <option key={db.value} value={db.value}>{db.label}</option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">expand_more</span>
                </div>
              </div>

              {/* Connection Mode Toggle for MongoDB */}
              {form.type === 'mongodb' && (
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface-variant">Connection Mode</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConnectionMode('fields')}
                      className={`flex-1 py-2.5 rounded-lg font-label-md text-label-md transition-all ${
                        connectionMode === 'fields'
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container border border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      Host / Port
                    </button>
                    <button
                      type="button"
                      onClick={() => setConnectionMode('uri')}
                      className={`flex-1 py-2.5 rounded-lg font-label-md text-label-md transition-all ${
                        connectionMode === 'uri'
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container border border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      URI (MongoDB Atlas)
                    </button>
                  </div>
                </div>
              )}

              {/* URI Input for MongoDB Atlas */}
              {form.type === 'mongodb' && connectionMode === 'uri' ? (
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface-variant">Connection URI</label>
                  <input
                    type="text"
                    placeholder="mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/databaseName"
                    value={form.uri || ''}
                    onChange={(e) => {
                      const uri = e.target.value
                      // Parse URI to extract host, username, password, databaseName
                      try {
                        if (uri.startsWith('mongodb+srv://') || uri.startsWith('mongodb://')) {
                          const url = new URL(uri)
                          const hostname = url.hostname
                          const databaseName = url.pathname.replace('/', '') || ''
                          const username = decodeURIComponent(url.username)
                          const password = decodeURIComponent(url.password)
                          setForm({
                            ...form,
                            uri,
                            host: hostname,
                            port: 27017,
                            username: username || form.username,
                            password: password || form.password,
                            databaseName: databaseName || form.databaseName,
                          })
                          return
                        }
                      } catch {}
                      setForm({ ...form, uri })
                    }}
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all font-mono text-sm"
                  />
                  <p className="text-xs text-on-surface-variant">Paste your MongoDB Atlas connection string</p>
                </div>
              ) : (
                <>
                  {/* Host + Port */}
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-8 flex flex-col gap-1.5">
                      <label className="font-label-md text-label-md text-on-surface-variant">Host</label>
                      <input
                        type="text"
                        placeholder="localhost"
                        value={form.host}
                        onChange={(e) => setForm({ ...form, host: e.target.value })}
                        className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
                      />
                    </div>
                    <div className="col-span-4 flex flex-col gap-1.5">
                      <label className="font-label-md text-label-md text-on-surface-variant">Port</label>
                      <input
                        type="number"
                        value={form.port}
                        onChange={(e) => setForm({ ...form, port: parseInt(e.target.value) || 5432 })}
                        className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Username - Hidden when using URI mode */}
              {!(form.type === 'mongodb' && connectionMode === 'uri') && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-md text-label-md text-on-surface-variant">Username</label>
                    <input
                      type="text"
                      placeholder="admin"
                      value={form.username}
                      onChange={(e) => setForm({ ...form, username: e.target.value })}
                      className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
                    />
                  </div>

                  {/* Password */}
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-md text-label-md text-on-surface-variant">
                      Password {editingConnection && <span className="text-on-surface-variant/50">(leave blank to keep current)</span>}
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder={editingConnection ? '••••••••' : 'Enter password'}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 pr-10 text-on-surface focus:border-primary outline-none transition-all"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Database Name */}
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-md text-label-md text-on-surface-variant">Database Name</label>
                    <input
                      type="text"
                      placeholder="main_db"
                      value={form.databaseName}
                      onChange={(e) => setForm({ ...form, databaseName: e.target.value })}
                      className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none transition-all"
                    />
                  </div>
                </>
              )}

              {/* Test Connection */}
              <button
                onClick={handleTest}
                disabled={isTesting || (form.type === 'mongodb' && connectionMode === 'uri' ? !form.uri : (!form.host || !form.username)) || !form.databaseName}
                className="w-full py-3 bg-surface-container border border-outline-variant text-on-surface rounded-lg font-headline-sm flex items-center justify-center gap-2 hover:bg-surface-container-high active:scale-[0.99] transition-all disabled:opacity-50"
              >
                {isTesting ? (
                  <>
                    <svg className="spinner" viewBox="0 0 50 50" style={{ width: 18, height: 18 }}>
                      <circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" />
                    </svg>
                    Testing...
                  </>
                ) : testResult ? (
                  <>
                    <span className={`material-symbols-outlined ${testResult.success ? 'text-green-500' : 'text-[#ef4444]'}`}>
                      {testResult.success ? 'check_circle' : 'error'}
                    </span>
                    {testResult.message}
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined">power</span>
                    Test Connection
                  </>
                )}
              </button>
            </div>

            {/* Footer */}
            <div className="flex gap-3 p-5 border-t border-outline-variant">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface font-headline-sm transition-colors active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || !form.name || (form.type === 'mongodb' && connectionMode === 'uri' ? !form.uri : (!form.host || !form.username)) || !form.databaseName || (!editingConnection && !form.password)}
                className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : editingConnection ? 'Update Connection' : 'Save Connection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
