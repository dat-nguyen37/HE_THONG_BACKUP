import { useState, useEffect } from 'react'
import { filesyncApi, CloudSource, CloudSourceType, TestConnectionResult } from '../../../services/filesyncApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'

export default function SourcesPage() {
  const [sources, setSources] = useState<CloudSource[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingSource, setEditingSource] = useState<CloudSource | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestConnectionResult | null>(null)

  // Form state
  const [form, setForm] = useState({
    name: '',
    type: 'sftp' as CloudSourceType,
    host: '',
    port: 22,
    username: '',
    password: '',
    private_key: '',
    bucket: '',
    region: '',
    endpoint: '',
    access_key: '',
    secret_key: '',
    base_path: '/',
  })

  useEffect(() => {
    loadSources()
  }, [])

  async function loadSources() {
    setIsLoading(true)
    try {
      const data = await filesyncApi.getSources()
      setSources(data)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  function openCreateForm() {
    setEditingSource(null)
    setForm({
      name: '',
      type: 'sftp',
      host: '',
      port: 22,
      username: '',
      password: '',
      private_key: '',
      bucket: '',
      region: '',
      endpoint: '',
      access_key: '',
      secret_key: '',
      base_path: '/',
    })
    setTestResult(null)
    setShowForm(true)
  }

  function openEditForm(source: CloudSource) {
    setEditingSource(source)
    setForm({
      name: source.name,
      type: source.type,
      host: source.host || '',
      port: source.port || 22,
      username: source.username || '',
      password: '',
      private_key: '',
      bucket: source.bucket || '',
      region: source.region || '',
      endpoint: source.endpoint || '',
      access_key: '',
      secret_key: '',
      base_path: (source as any).base_path || '/',
    })
    setTestResult(null)
    setShowForm(true)
  }

  async function handleTestConnection() {
    setIsTesting(true)
    setTestResult(null)
    try {
      const result = await filesyncApi.testSourceConnection(form)
      setTestResult(result)
    } catch (err) {
      if (err instanceof ApiError) setTestResult({ success: false, latency_ms: 0, message: err.message })
    } finally {
      setIsTesting(false)
    }
  }

  async function handleCreate() {
    try {
      await filesyncApi.createSource(form)
      setShowForm(false)
      loadSources()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleUpdate() {
    if (!editingSource) return
    try {
      await filesyncApi.updateSource(editingSource.id, form)
      setShowForm(false)
      setEditingSource(null)
      loadSources()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this source?')) return
    try {
      await filesyncApi.deleteSource(id)
      loadSources()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  function getTypeIcon(type: CloudSourceType) {
    switch (type) {
      case 'sftp': return 'folder_open'
      case 'ftp': return 'cloud_upload'
      case 's3': return 'storage'
      default: return 'help'
    }
  }

  function getTypeColor(type: CloudSourceType) {
    switch (type) {
      case 'sftp': return 'bg-blue-500'
      case 'ftp': return 'bg-green-500'
      case 's3': return 'bg-orange-500'
      default: return 'bg-gray-500'
    }
  }

  return (
    <DashboardLayout title="Cloud Sources">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-on-surface text-lg font-semibold">Cloud Sources</h2>
            <p className="text-on-surface-variant text-sm">Manage storage sources (SFTP, FTP, S3)</p>
          </div>
          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Add Source
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">
            {error}
          </div>
        )}

        {/* Loading */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : sources.length === 0 ? (
          /* Empty state */
          <div className="text-center py-12">
            <span className="material-symbols-outlined text-[48px] text-on-surface-variant">cloud_off</span>
            <h3 className="mt-4 text-on-surface font-medium">No sources configured</h3>
            <p className="mt-2 text-on-surface-variant text-sm">Add a cloud source to get started</p>
            <button
              onClick={openCreateForm}
              className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
            >
              Add Source
            </button>
          </div>
        ) : (
          /* Source list */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sources.map((source) => (
              <div
                key={source.id}
                className="bg-surface-container rounded-xl border border-outline-variant p-4 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${getTypeColor(source.type)}`}>
                      <span className="material-symbols-outlined text-white text-[20px]">
                        {getTypeIcon(source.type)}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-on-surface font-medium">{source.name}</h3>
                      <p className="text-on-surface-variant text-sm uppercase">{source.type}</p>
                    </div>
                  </div>
                  <div className={`w-2 h-2 rounded-full ${source.is_active ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                </div>

                <div className="mt-4 space-y-2 text-sm">
                  {source.type === 's3' ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">Bucket</span>
                        <span className="text-on-surface">{source.bucket}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">Region</span>
                        <span className="text-on-surface">{source.region}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">Host</span>
                        <span className="text-on-surface">{source.host}:{source.port}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">Username</span>
                        <span className="text-on-surface">{source.username}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Base Path</span>
                    <span className="text-on-surface font-mono text-xs">{(source as any).base_path}</span>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => openEditForm(source)}
                    className="flex-1 px-3 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(source.id)}
                    className="px-3 py-2 text-sm bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h3 className="text-on-surface text-lg font-semibold mb-4">
                  {editingSource ? 'Edit Source' : 'Add Source'}
                </h3>

                <div className="space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Name</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                      placeholder="My SFTP Server"
                    />
                  </div>

                  {/* Type */}
                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Type</label>
                    <select
                      value={form.type}
                      onChange={(e) => {
                        const type = e.target.value as CloudSourceType
                        setForm({
                          ...form,
                          type,
                          port: type === 'sftp' ? 22 : type === 'ftp' ? 21 : 0,
                        })
                      }}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="sftp">SFTP</option>
                      <option value="ftp">FTP</option>
                      <option value="s3">S3 / S3-compatible</option>
                    </select>
                  </div>

                  {/* SFTP/FTP fields */}
                  {form.type !== 's3' && (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-on-surface-variant text-sm mb-1">Host</label>
                          <input
                            type="text"
                            value={form.host}
                            onChange={(e) => setForm({ ...form, host: e.target.value })}
                            className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                            placeholder="192.168.1.100"
                          />
                        </div>
                        <div>
                          <label className="block text-on-surface-variant text-sm mb-1">Port</label>
                          <input
                            type="number"
                            value={form.port}
                            onChange={(e) => setForm({ ...form, port: parseInt(e.target.value) || 22 })}
                            className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">Username</label>
                        <input
                          type="text"
                          value={form.username}
                          onChange={(e) => setForm({ ...form, username: e.target.value })}
                          className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">Password</label>
                        <input
                          type="password"
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                          placeholder={editingSource ? 'Leave empty to keep current' : ''}
                        />
                      </div>
                    </>
                  )}

                  {/* S3 fields */}
                  {form.type === 's3' && (
                    <>
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">Bucket</label>
                        <input
                          type="text"
                          value={form.bucket}
                          onChange={(e) => setForm({ ...form, bucket: e.target.value })}
                          className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">Region</label>
                        <input
                          type="text"
                          value={form.region}
                          onChange={(e) => setForm({ ...form, region: e.target.value })}
                          className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                          placeholder="us-east-1"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">Endpoint (optional, for S3-compatible)</label>
                        <input
                          type="text"
                          value={form.endpoint}
                          onChange={(e) => setForm({ ...form, endpoint: e.target.value })}
                          className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                          placeholder="https://minio.example.com"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">Access Key</label>
                        <input
                          type="text"
                          value={form.access_key}
                          onChange={(e) => setForm({ ...form, access_key: e.target.value })}
                          className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">Secret Key</label>
                        <input
                          type="password"
                          value={form.secret_key}
                          onChange={(e) => setForm({ ...form, secret_key: e.target.value })}
                          className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                          placeholder={editingSource ? 'Leave empty to keep current' : ''}
                        />
                      </div>
                    </>
                  )}

                  {/* Base Path */}
                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Base Path</label>
                    <input
                      type="text"
                      value={form.base_path}
                      onChange={(e) => setForm({ ...form, base_path: e.target.value })}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface font-mono text-sm focus:outline-none focus:border-primary"
                      placeholder="/"
                    />
                  </div>

                  {/* Test Connection */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleTestConnection}
                      disabled={isTesting}
                      className="px-4 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80 disabled:opacity-50"
                    >
                      {isTesting ? 'Testing...' : 'Test Connection'}
                    </button>
                    {testResult && (
                      <span className={`text-sm ${testResult.success ? 'text-green-500' : 'text-red-500'}`}>
                        {testResult.message}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 mt-6">
                  <button
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 text-on-surface-variant hover:text-on-surface"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={editingSource ? handleUpdate : handleCreate}
                    className="px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
                  >
                    {editingSource ? 'Update' : 'Create'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
