import { useState, useEffect } from 'react'
import { filesyncApi, Destination, DestinationType, ConflictStrategy, SyncRule, TestConnectionResult, SyncResult, Job, JobFile } from '../../../services/filesyncApi'
import { ApiError } from '../../../services/api'

export default function DestinationsTab() {
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [latestJobs, setLatestJobs] = useState<Record<string, Job>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingDest, setEditingDest] = useState<Destination | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestConnectionResult | null>(null)
  const [selectedDest, setSelectedDest] = useState<Destination | null>(null)
  const [rules, setRules] = useState<SyncRule[]>([])
  const [showRules, setShowRules] = useState(false)
  const [showRuleForm, setShowRuleForm] = useState(false)
  const [ruleForm, setRuleForm] = useState({ name: '', file_pattern: '*', sub_directory: '', priority: 0 })
  const [syncing, setSyncing] = useState<string | null>(null)
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null)
  const [showSyncLogs, setShowSyncLogs] = useState(false)
  const [form, setForm] = useState({ name: '', type: 'sftp' as DestinationType, host: '', port: 22, username: '', password: '', private_key: '', base_path: '/upload', conflict_strategy: 'skip' as ConflictStrategy })

  // Jobs modal state
  const [showJobs, setShowJobs] = useState(false)
  const [jobsDest, setJobsDest] = useState<Destination | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [jobsLoading, setJobsLoading] = useState(false)

  // Job detail modal state
  const [showJobDetail, setShowJobDetail] = useState(false)
  const [selectedJob, setSelectedJob] = useState<(Job & { files: JobFile[] }) | null>(null)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    setIsLoading(true)
    try {
      const dests = await filesyncApi.getDestinations()
      setDestinations(dests)

      // Fetch latest job for each destination
      const jobsMap: Record<string, Job> = {}
      for (const dest of dests) {
        try {
          const result = await filesyncApi.getJobsByDestination(dest.id, 1, 1)
          if (result.data && result.data.length > 0) {
            jobsMap[dest.id] = result.data[0]
          }
        } catch (err) {
          // Ignore errors for individual destinations
        }
      }
      setLatestJobs(jobsMap)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  function openCreateForm() {
    setEditingDest(null)
    setForm({ name: '', type: 'sftp', host: '', port: 22, username: '', password: '', private_key: '', base_path: '/upload', conflict_strategy: 'skip' })
    setTestResult(null); setShowForm(true)
  }

  function openEditForm(dest: Destination) {
    setEditingDest(dest)
    setForm({ name: dest.name, type: dest.type, host: dest.host, port: dest.port, username: dest.username, password: '', private_key: '', base_path: dest.base_path, conflict_strategy: dest.conflict_strategy })
    setTestResult(null); setShowForm(true)
  }

  async function handleTestConnection() {
    setIsTesting(true); setTestResult(null)
    try {
      const data = { ...form }
      if (!data.private_key) delete data.private_key
      const result = await filesyncApi.testDestinationConnection(data)
      setTestResult(result)
    }
    catch (err) { if (err instanceof ApiError) setTestResult({ success: false, latency_ms: 0, message: err.message }) }
    finally { setIsTesting(false) }
  }

  async function handleCreate() {
    try {
      const data = { ...form }
      if (!data.private_key) delete data.private_key
      await filesyncApi.createDestination(data)
      setShowForm(false); loadData()
    }
    catch (err) { if (err instanceof ApiError) setError(err.message) }
  }

  async function handleUpdate() {
    if (!editingDest) return
    try {
      const data = { ...form }
      if (!data.private_key) delete data.private_key
      await filesyncApi.updateDestination(editingDest.id, data)
      setShowForm(false); setEditingDest(null); loadData()
    }
    catch (err) { if (err instanceof ApiError) setError(err.message) }
  }

  async function handleDelete(id: string) {
    if (!confirm('Xóa máy đích và tất cả quy tắc?')) return
    try { await filesyncApi.deleteDestination(id); loadData() }
    catch (err) { if (err instanceof ApiError) setError(err.message) }
  }

  async function handleSync(destId: string) {
    setSyncing(destId); setSyncResult(null)
    try {
      const result = await filesyncApi.syncDestination(destId)
      setSyncResult(result)
      // Refresh latest job
      const jobResult = await filesyncApi.getJobsByDestination(destId, 1, 1)
      if (jobResult.data && jobResult.data.length > 0) {
        setLatestJobs(prev => ({ ...prev, [destId]: jobResult.data[0] }))
      }
      loadData()
    }
    catch (err) { if (err instanceof ApiError) setError(err.message) }
    finally { setSyncing(null) }
  }

  async function openRules(dest: Destination) {
    setSelectedDest(dest)
    try { const data = await filesyncApi.getRules(dest.id); setRules(data) }
    catch (err) { if (err instanceof ApiError) setError(err.message) }
    setShowRules(true)
  }

  async function handleCreateRule() {
    if (!selectedDest) return
    try {
      await filesyncApi.createRule(selectedDest.id, ruleForm)
      setShowRuleForm(false); setRuleForm({ name: '', file_pattern: '*', sub_directory: '', priority: 0 })
      const data = await filesyncApi.getRules(selectedDest.id); setRules(data)
    } catch (err) { if (err instanceof ApiError) setError(err.message) }
  }

  async function handleDeleteRule(id: string) {
    if (!confirm('Xóa quy tắc này?')) return
    try {
      await filesyncApi.deleteRule(id)
      if (selectedDest) { const data = await filesyncApi.getRules(selectedDest.id); setRules(data) }
    } catch (err) { if (err instanceof ApiError) setError(err.message) }
  }

  async function openJobs(dest: Destination) {
    setJobsDest(dest); setJobsLoading(true); setShowJobs(true)
    try {
      const result = await filesyncApi.getJobsByDestination(dest.id, 1, 50)
      setJobs(result.data)
    } catch (err) { if (err instanceof ApiError) setError(err.message) }
    finally { setJobsLoading(false) }
  }

  async function openJobDetail(jobId: string) {
    try {
      const job = await filesyncApi.getJob(jobId)
      setSelectedJob(job); setShowJobDetail(true)
    } catch (err) { if (err instanceof ApiError) setError(err.message) }
  }

  function getStatusIcon(job: Job | undefined) {
    if (!job) return { icon: 'help', color: 'text-gray-400', bg: 'bg-gray-500/10' }
    switch (job.status) {
      case 'completed': return { icon: 'check_circle', color: 'text-green-500', bg: 'bg-green-500/10' }
      case 'failed': return { icon: 'error', color: 'text-red-500', bg: 'bg-red-500/10' }
      case 'partial': return { icon: 'warning', color: 'text-yellow-500', bg: 'bg-yellow-500/10' }
      case 'running': return { icon: 'sync', color: 'text-blue-500', bg: 'bg-blue-500/10' }
      default: return { icon: 'help', color: 'text-gray-400', bg: 'bg-gray-500/10' }
    }
  }

  function getStatusLabel(status: string) {
    switch (status) {
      case 'completed': return 'Thành công'
      case 'failed': return 'Thất bại'
      case 'partial': return 'Một phần'
      case 'running': return 'Đang chạy'
      default: return status
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-on-surface-variant text-sm">Quản lý máy đích nhận file</p>
        <button onClick={openCreateForm} className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90">
          <span className="material-symbols-outlined text-[18px]">add</span> Thêm máy đích
        </button>
      </div>

      {syncResult && (
        <div className={`p-4 rounded-lg border ${syncResult.status === 'completed' ? 'bg-green-500/10 border-green-500/20 text-green-500' : syncResult.status === 'failed' ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">{syncResult.status === 'completed' ? 'check_circle' : 'error'}</span>
              <span className="font-medium">Đồng bộ {syncResult.status === 'completed' ? 'thành công' : 'thất bại'}</span>
            </div>
            <button onClick={() => setShowSyncLogs(!showSyncLogs)} className="text-sm underline">
              {showSyncLogs ? 'Ẩn log' : 'Xem log'}
            </button>
          </div>
          <p className="mt-1 text-sm">{syncResult.successFiles}/{syncResult.totalFiles} file đã đồng bộ{syncResult.failedFiles > 0 && ` (${syncResult.failedFiles} lỗi)`}</p>
          {syncResult.duration && <p className="text-xs opacity-70">Thời gian: {syncResult.duration}s</p>}
          {showSyncLogs && syncResult.logs && (
            <div className="mt-3 p-3 bg-surface-container rounded-lg max-h-64 overflow-y-auto">
              <pre className="text-xs font-mono whitespace-pre-wrap text-on-surface">
                {syncResult.logs.join('\n')}
              </pre>
            </div>
          )}
        </div>
      )}

      {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">{error}</div>}

      {isLoading ? (
        <div className="flex items-center justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
      ) : destinations.length === 0 ? (
        <div className="text-center py-12 bg-surface-container rounded-xl">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant">inventory_2</span>
          <h3 className="mt-4 text-on-surface font-medium">Chưa có máy đích nào</h3>
          <p className="mt-2 text-on-surface-variant text-sm">Thêm máy đích để bắt đầu đồng bộ file</p>
          <button onClick={openCreateForm} className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90">Thêm máy đích</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {destinations.map((dest) => {
            const latestJob = latestJobs[dest.id]
            const status = getStatusIcon(latestJob)

            return (
              <div key={dest.id} className="bg-surface-container rounded-xl border border-outline-variant p-4 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-purple-500"><span className="material-symbols-outlined text-white text-[20px]">dns</span></div>
                    <div><h3 className="text-on-surface font-medium">{dest.name}</h3><p className="text-on-surface-variant text-sm uppercase">{dest.type}</p></div>
                  </div>
                  {/* Status indicator - clickable */}
                  <button
                    onClick={() => latestJob && openJobDetail(latestJob.id)}
                    className={`p-1.5 rounded-full ${status.bg} hover:opacity-80 transition-opacity`}
                    title={latestJob ? `Lần sync cuối: ${getStatusLabel(latestJob.status)}` : 'Chưa có lịch sử sync'}
                  >
                    <span className={`material-symbols-outlined text-[18px] ${status.color}`}>{status.icon}</span>
                  </button>
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-on-surface-variant">Máy chủ</span><span className="text-on-surface">{dest.host}:{dest.port}</span></div>
                  <div className="flex justify-between"><span className="text-on-surface-variant">Đường dẫn</span><span className="text-on-surface font-mono text-xs">{dest.base_path}</span></div>
                  <div className="flex justify-between"><span className="text-on-surface-variant">Trùng tên</span><span className="text-on-surface capitalize">{dest.conflict_strategy === 'skip' ? 'Bỏ qua' : dest.conflict_strategy === 'overwrite' ? 'Ghi đè' : 'Đổi tên'}</span></div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Lần sync cuối</span>
                    <span className="text-on-surface">{dest.last_synced_at ? new Date(dest.last_synced_at).toLocaleDateString() : 'Chưa có'}</span>
                  </div>
                  {latestJob && (
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">Kết quả</span>
                      <span className={status.color}>{latestJob.success_files}/{latestJob.total_files} file</span>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex gap-2">
                  <button onClick={() => handleSync(dest.id)} disabled={syncing === dest.id} className="flex-1 px-3 py-2 text-sm bg-primary/10 text-primary rounded-lg hover:bg-primary/20 disabled:opacity-50">{syncing === dest.id ? 'Đang sync...' : 'Đồng bộ ngay'}</button>
                  <button onClick={() => openRules(dest)} className="px-3 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80">Quy tắc</button>
                  <button onClick={() => openJobs(dest)} className="px-3 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80">Jobs</button>
                  <button onClick={() => openEditForm(dest)} className="px-3 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80">Sửa</button>
                  <button onClick={() => handleDelete(dest.id)} className="px-3 py-2 text-sm bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20"><span className="material-symbols-outlined text-[18px]">delete</span></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Destination Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-on-surface text-lg font-semibold mb-4">{editingDest ? 'Sửa máy đích' : 'Thêm máy đích'}</h3>
              <div className="space-y-4">
                <div><label className="block text-on-surface-variant text-sm mb-1">Tên</label><input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary" /></div>
                <div><label className="block text-on-surface-variant text-sm mb-1">Loại</label><select value={form.type} onChange={(e) => { const type = e.target.value as DestinationType; setForm({ ...form, type, port: type === 'sftp' ? 22 : 21 }) }} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"><option value="sftp">SFTP</option><option value="ftp">FTP</option></select></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-on-surface-variant text-sm mb-1">Máy chủ</label><input type="text" value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary" /></div>
                  <div><label className="block text-on-surface-variant text-sm mb-1">Cổng</label><input type="number" value={form.port} onChange={(e) => setForm({ ...form, port: parseInt(e.target.value) || 22 })} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary" /></div>
                </div>
                <div><label className="block text-on-surface-variant text-sm mb-1">Tài khoản</label><input type="text" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary" /></div>
                <div><label className="block text-on-surface-variant text-sm mb-1">Mật khẩu</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary" placeholder={editingDest ? 'Để trống giữ nguyên' : ''} /></div>
                <div><label className="block text-on-surface-variant text-sm mb-1">Đường dẫn gốc</label><input type="text" value={form.base_path} onChange={(e) => setForm({ ...form, base_path: e.target.value })} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface font-mono text-sm focus:outline-none focus:border-primary" /></div>
                <div><label className="block text-on-surface-variant text-sm mb-1">Xử lý trùng tên</label><select value={form.conflict_strategy} onChange={(e) => setForm({ ...form, conflict_strategy: e.target.value as ConflictStrategy })} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"><option value="skip">Bỏ qua (không ghi đè)</option><option value="overwrite">Ghi đè</option><option value="rename">Đổi tên (thêm timestamp)</option></select></div>
                <div className="flex items-center gap-2">
                  <button onClick={handleTestConnection} disabled={isTesting} className="px-4 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80 disabled:opacity-50">{isTesting ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}</button>
                  {testResult && <span className={`text-sm ${testResult.success ? 'text-green-500' : 'text-red-500'}`}>{testResult.message}</span>}
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 text-on-surface-variant hover:text-on-surface">Hủy</button>
                <button onClick={editingDest ? handleUpdate : handleCreate} className="px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90">{editingDest ? 'Cập nhật' : 'Tạo'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rules Modal */}
      {showRules && selectedDest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-on-surface text-lg font-semibold">Quy tắc - {selectedDest.name}</h3>
                <button onClick={() => setShowRules(false)} className="text-on-surface-variant hover:text-on-surface"><span className="material-symbols-outlined">close</span></button>
              </div>
              {showRuleForm ? (
                <div className="bg-surface-container-high rounded-lg p-4 mb-4">
                  <h4 className="text-on-surface font-medium mb-3">Thêm quy tắc</h4>
                  <div className="space-y-3">
                    <div><label className="block text-on-surface-variant text-sm mb-1">Tên</label><input type="text" value={ruleForm.name} onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })} className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary" placeholder="File PDF" /></div>
                    <div><label className="block text-on-surface-variant text-sm mb-1">Pattern file</label><input type="text" value={ruleForm.file_pattern} onChange={(e) => setRuleForm({ ...ruleForm, file_pattern: e.target.value })} className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg text-on-surface font-mono text-sm focus:outline-none focus:border-primary" placeholder="*.pdf" /></div>
                    <div><label className="block text-on-surface-variant text-sm mb-1">Thư mục con (tùy chọn)</label><input type="text" value={ruleForm.sub_directory} onChange={(e) => setRuleForm({ ...ruleForm, sub_directory: e.target.value })} className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg text-on-surface font-mono text-sm focus:outline-none focus:border-primary" placeholder="{source_name}/{yyyy}/{mm}/{dd}" /></div>
                    <div className="flex gap-2">
                      <button onClick={handleCreateRule} className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90">Thêm</button>
                      <button onClick={() => setShowRuleForm(false)} className="px-4 py-2 text-on-surface-variant hover:text-on-surface text-sm">Hủy</button>
                    </div>
                  </div>
                </div>
              ) : (
                <button onClick={() => setShowRuleForm(true)} className="w-full p-3 border-2 border-dashed border-outline-variant rounded-lg text-on-surface-variant hover:border-primary hover:text-primary transition-colors mb-4">+ Thêm quy tắc</button>
              )}
              {rules.length === 0 ? (
                <div className="text-center py-8 text-on-surface-variant">Chưa có quy tắc nào. Thêm quy tắc để lọc file cần đồng bộ.</div>
              ) : (
                <div className="space-y-2">
                  {rules.map((rule) => (
                    <div key={rule.id} className="flex items-center justify-between p-3 bg-surface-container-high rounded-lg">
                      <div>
                        <div className="text-on-surface font-medium">{rule.name}</div>
                        <div className="text-on-surface-variant text-sm font-mono">{rule.file_pattern}</div>
                        {rule.sub_directory && <div className="text-on-surface-variant text-xs mt-1">→ {rule.sub_directory}</div>}
                      </div>
                      <button onClick={() => handleDeleteRule(rule.id)} className="text-red-500 hover:text-red-600"><span className="material-symbols-outlined text-[18px]">delete</span></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Jobs List Modal */}
      {showJobs && jobsDest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-on-surface text-lg font-semibold">Jobs - {jobsDest.name}</h3>
                <button onClick={() => setShowJobs(false)} className="text-on-surface-variant hover:text-on-surface"><span className="material-symbols-outlined">close</span></button>
              </div>
              {jobsLoading ? (
                <div className="flex items-center justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
              ) : jobs.length === 0 ? (
                <div className="text-center py-8 text-on-surface-variant">Chưa có job nào. Chạy sync để xem lịch sử.</div>
              ) : (
                <div className="space-y-2">
                  {jobs.map((job) => {
                    const status = getStatusIcon(job)
                    return (
                      <div key={job.id} className="flex items-center justify-between p-3 bg-surface-container-high rounded-lg hover:bg-surface-container-highest cursor-pointer" onClick={() => openJobDetail(job.id)}>
                        <div className="flex items-center gap-3">
                          <span className={`material-symbols-outlined text-[20px] ${status.color}`}>{status.icon}</span>
                          <div>
                            <div className="text-on-surface font-medium">{getStatusLabel(job.status)}</div>
                            <div className="text-on-surface-variant text-xs">{new Date(job.started_at).toLocaleString()}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="text-green-500">{job.success_files} thành công</span>
                          {job.failed_files > 0 && <span className="text-red-500">{job.failed_files} lỗi</span>}
                          <span className="text-on-surface-variant">/ {job.total_files} tổng</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Job Detail Modal */}
      {showJobDetail && selectedJob && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-on-surface text-lg font-semibold">Chi tiết Job</h3>
                <button onClick={() => setShowJobDetail(false)} className="text-on-surface-variant hover:text-on-surface"><span className="material-symbols-outlined">close</span></button>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div><div className="text-on-surface-variant text-sm">Trạng thái</div><div className="flex items-center gap-2 mt-1"><span className={`material-symbols-outlined text-[20px] ${getStatusIcon(selectedJob).color}`}>{getStatusIcon(selectedJob).icon}</span><span className="text-on-surface">{getStatusLabel(selectedJob.status)}</span></div></div>
                <div><div className="text-on-surface-variant text-sm">Bắt đầu</div><div className="text-on-surface mt-1">{new Date(selectedJob.started_at).toLocaleString()}</div></div>
                <div><div className="text-on-surface-variant text-sm">Thời gian</div><div className="text-on-surface mt-1">{selectedJob.completed_at ? `${Math.round((new Date(selectedJob.completed_at).getTime() - new Date(selectedJob.started_at).getTime()) / 1000)}s` : 'Đang chạy'}</div></div>
              </div>
              <div className="flex gap-4 mb-6">
                <div className="flex-1 bg-green-500/10 rounded-lg p-3 text-center"><div className="text-green-500 text-2xl font-bold">{selectedJob.success_files}</div><div className="text-on-surface-variant text-sm">Thành công</div></div>
                <div className="flex-1 bg-red-500/10 rounded-lg p-3 text-center"><div className="text-red-500 text-2xl font-bold">{selectedJob.failed_files}</div><div className="text-on-surface-variant text-sm">Lỗi</div></div>
                <div className="flex-1 bg-surface-container-high rounded-lg p-3 text-center"><div className="text-on-surface text-2xl font-bold">{selectedJob.total_files}</div><div className="text-on-surface-variant text-sm">Tổng</div></div>
              </div>
              <div>
                <h4 className="text-on-surface font-medium mb-3">Files</h4>
                {selectedJob.files.length === 0 ? <div className="text-on-surface-variant text-sm text-center py-4">Chưa có file nào</div> : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {selectedJob.files.map((file) => (
                      <div key={file.id} className="flex items-center justify-between p-2 bg-surface-container-high rounded-lg text-sm">
                        <div className="flex items-center gap-2"><span className={`material-symbols-outlined text-[16px] ${file.status === 'completed' ? 'text-green-500' : 'text-red-500'}`}>{file.status === 'completed' ? 'check_circle' : 'error'}</span><span className="text-on-surface">{file.file_name}</span></div>
                        <div className="flex items-center gap-4 text-on-surface-variant"><span>{(file.file_size / 1024).toFixed(1)} KB</span>{file.error_message && <span className="text-red-500 text-xs max-w-[200px] truncate" title={file.error_message}>{file.error_message}</span>}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Logs */}
              {selectedJob.logs && selectedJob.logs.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-on-surface font-medium mb-3">Nhật ký đồng bộ</h4>
                  <div className="p-3 bg-surface-container-high rounded-lg max-h-64 overflow-y-auto">
                    <pre className="text-xs font-mono whitespace-pre-wrap text-on-surface-variant">
                      {selectedJob.logs.join('\n')}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
