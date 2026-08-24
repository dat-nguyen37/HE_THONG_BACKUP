import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { sshApi, SshServer } from '../../../services/sshApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'

export default function ServersPage() {
  const navigate = useNavigate()
  const [servers, setServers] = useState<SshServer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; latencyMs?: number; serverInfo?: any } | null>(null)

  // Form state
  const [form, setForm] = useState({
    name: '',
    host: '',
    port: 22,
    username: '',
    auth_type: 'password' as 'password' | 'key',
    password: '',
    private_key: '',
    passphrase: '',
  })

  useEffect(() => {
    loadServers()
  }, [])

  async function loadServers() {
    setIsLoading(true)
    try {
      const data = await sshApi.getServers()
      setServers(data)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleTestConnection() {
    setIsTesting(true)
    setTestResult(null)
    try {
      const result = await sshApi.testConnection(form)
      setTestResult(result)
    } catch (err) {
      if (err instanceof ApiError) setTestResult({ success: false, message: err.message })
    } finally {
      setIsTesting(false)
    }
  }

  async function handleCreate() {
    try {
      await sshApi.createServer(form)
      setShowForm(false)
      setForm({ name: '', host: '', port: 22, username: '', auth_type: 'password', password: '', private_key: '', passphrase: '' })
      setTestResult(null)
      loadServers()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Xóa server này?')) return
    try {
      await sshApi.deleteServer(id)
      loadServers()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'connected': return 'bg-green-500'
      case 'error': return 'bg-red-500'
      default: return 'bg-gray-400'
    }
  }

  return (
    <DashboardLayout title="Máy chủ SSH">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-on-surface text-lg font-semibold">Quản lý máy chủ</h2>
            <p className="text-on-surface-variant text-sm">Quản lý kết nối SSH đến các máy chủ Ubuntu</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Thêm server
          </button>
        </div>

        {error && (
          <div className="bg-error/10 border border-error/20 rounded-xl p-4 text-error text-sm">{error}</div>
        )}

        {/* Server List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <svg className="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        ) : servers.length === 0 ? (
          <div className="text-center py-12 bg-surface-container rounded-xl border border-outline-variant">
            <span className="material-symbols-outlined text-6xl text-on-surface-variant/30 mb-4">dns</span>
            <h3 className="text-on-surface font-medium mb-2">Chưa có server nào</h3>
            <p className="text-on-surface-variant text-sm mb-4">Thêm server SSH để bắt đầu quản lý containers</p>
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90"
            >
              Thêm server đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {servers.map((server) => (
              <div
                key={server.id}
                className="bg-surface-container border border-outline-variant rounded-xl p-5 hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() => navigate(`/servers/${server.id}`)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary">dns</span>
                    </div>
                    <div>
                      <h3 className="text-on-surface font-medium">{server.name}</h3>
                      <p className="text-on-surface-variant text-xs">{server.host}:{server.port}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${getStatusColor(server.status)}`} />
                    <span className="text-xs text-on-surface-variant capitalize">{server.status === 'connected' ? 'Đã kết nối' : server.status === 'error' ? 'Lỗi' : 'Mất kết nối'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-on-surface-variant mb-3">
                  <span className="material-symbols-outlined text-[14px]">person</span>
                  {server.username}
                  <span className="ml-2 px-1.5 py-0.5 bg-surface-container-highest rounded text-[10px]">
                    {server.auth_type === 'password' ? 'Mật khẩu' : 'Khóa'}
                  </span>
                </div>

                {server.last_connected_at && (
                  <p className="text-xs text-on-surface-variant/60">
                    Kết nối lần cuối: {new Date(server.last_connected_at).toLocaleString()}
                  </p>
                )}

                <div className="flex gap-2 mt-3 pt-3 border-t border-outline-variant" onClick={(e) => e.stopPropagation()}>
                  <Link
                    to={`/servers/${server.id}`}
                    className="flex-1 text-center py-1.5 text-xs text-primary hover:bg-primary/10 rounded transition-colors"
                  >
                    Quản lý
                  </Link>
                  <button
                    onClick={() => handleDelete(server.id)}
                    className="px-3 py-1.5 text-xs text-error hover:bg-error/10 rounded transition-colors"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Server Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50" onClick={() => { setShowForm(false); setTestResult(null) }} />
            <div className="relative bg-surface-container rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-4 border-b border-outline-variant">
                <h2 className="text-lg font-semibold text-on-surface">Thêm SSH Server</h2>
                <button onClick={() => { setShowForm(false); setTestResult(null) }} className="p-1 rounded-full hover:bg-on-surface/10">
                  <span className="material-symbols-outlined text-on-surface-variant">close</span>
                </button>
              </div>

              <div className="p-4 space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-on-surface-variant mb-1">Tên server</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Production Server"
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-on-surface text-sm focus:border-primary outline-none"
                  />
                </div>

                {/* Host + Port */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-on-surface-variant mb-1">Host / IP</label>
                    <input
                      type="text"
                      value={form.host}
                      onChange={(e) => setForm({ ...form, host: e.target.value })}
                      placeholder="192.168.1.100"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-on-surface text-sm focus:border-primary outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-on-surface-variant mb-1">Cổng</label>
                    <input
                      type="number"
                      value={form.port}
                      onChange={(e) => setForm({ ...form, port: parseInt(e.target.value) || 22 })}
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-on-surface text-sm focus:border-primary outline-none"
                    />
                  </div>
                </div>

                {/* Username */}
                <div>
                  <label className="block text-sm font-medium text-on-surface-variant mb-1">Tài khoản</label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="root"
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-on-surface text-sm focus:border-primary outline-none"
                  />
                </div>

                {/* Auth Type */}
                <div>
                  <label className="block text-sm font-medium text-on-surface-variant mb-1">Xác thực</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setForm({ ...form, auth_type: 'password' })}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        form.auth_type === 'password'
                          ? 'bg-primary/10 border-primary text-primary'
                          : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      Mật khẩu
                    </button>
                    <button
                      onClick={() => setForm({ ...form, auth_type: 'key' })}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        form.auth_type === 'key'
                          ? 'bg-primary/10 border-primary text-primary'
                          : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      Private Key
                    </button>
                  </div>
                </div>

                {/* Password or Key */}
                {form.auth_type === 'password' ? (
                  <div>
                    <label className="block text-sm font-medium text-on-surface-variant mb-1">Mật khẩu</label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="********"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-on-surface text-sm focus:border-primary outline-none"
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-on-surface-variant mb-1">Private Key</label>
                      <textarea
                        value={form.private_key}
                        onChange={(e) => setForm({ ...form, private_key: e.target.value })}
                        placeholder="-----BEGIN OPENSSH PRIVATE KEY-----&#10;...&#10;-----END OPENSSH PRIVATE KEY-----"
                        rows={5}
                        className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-on-surface text-sm font-mono focus:border-primary outline-none resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-on-surface-variant mb-1">Passphrase (tùy chọn)</label>
                      <input
                        type="password"
                        value={form.passphrase}
                        onChange={(e) => setForm({ ...form, passphrase: e.target.value })}
                        placeholder="Passphrase cho key (nếu có)"
                        className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-on-surface text-sm focus:border-primary outline-none"
                      />
                    </div>
                  </>
                )}

                {/* Test Result */}
                {testResult && (
                  <div className={`p-3 rounded-lg text-sm ${
                    testResult.success
                      ? 'bg-green-500/10 border border-green-500/20 text-green-500'
                      : 'bg-error/10 border border-error/20 text-error'
                  }`}>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">
                        {testResult.success ? 'check_circle' : 'error'}
                      </span>
                      {testResult.message}
                      {testResult.latencyMs && <span className="text-xs opacity-70">({testResult.latencyMs}ms)</span>}
                    </div>
                    {testResult.serverInfo && (
                      <div className="mt-2 text-xs opacity-70">
                        <p>Hệ điều hành: {testResult.serverInfo.os}</p>
                        <p>Thời gian hoạt động: {testResult.serverInfo.uptime}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={handleTestConnection}
                    disabled={isTesting || !form.host || !form.username}
                    className="flex-1 py-2.5 border border-outline-variant text-on-surface rounded-lg text-sm font-medium hover:bg-surface-container-high disabled:opacity-50 transition-colors"
                  >
                    {isTesting ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}
                  </button>
                  <button
                    onClick={handleCreate}
                    disabled={!form.name || !form.host || !form.username || (form.auth_type === 'password' && !form.password) || (form.auth_type === 'key' && !form.private_key)}
                    className="flex-1 py-2.5 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
                  >
                    Lưu server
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
