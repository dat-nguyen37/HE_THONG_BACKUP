import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { restoresApi } from '../../../services/restoresApi'
import { backupsApi } from '../../../services/backupsApi'
import { connectionsApi } from '../../../services/connectionsApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'
import { Restore, Backup, Connection } from '../../../shared/types'
import { getRestoreStatusInfo as getStatusInfo, formatDuration as formatDurationMs } from '../../../shared/utils/format'

export default function RestorePage() {
  const navigate = useNavigate()
  const [restores, setRestores] = useState<Restore[]>([])
  const [backups, setBackups] = useState<Backup[]>([])
  const [connections, setConnections] = useState<Connection[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create form
  const [showCreate, setShowCreate] = useState(false)
  const [selectedBackup, setSelectedBackup] = useState('')
  const [targetConnection, setTargetConnection] = useState('')
  const [targetDbName, setTargetDbName] = useState('')
  const [confirmDbName, setConfirmDbName] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [restoresRes, backupsRes, connectionsRes] = await Promise.all([
        restoresApi.getAll(1, 20),
        backupsApi.getAll(1, 50),
        connectionsApi.getAll(),
      ])
      setRestores(restoresRes)
      setBackups(backupsRes.filter((b: Backup) => b.status === 'completed'))
      setConnections(connectionsRes)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreate() {
    if (!selectedBackup || !targetConnection || !targetDbName || targetDbName !== confirmDbName) return
    setIsCreating(true)
    setError(null)
    try {
      const res = await restoresApi.create({
        backupId: selectedBackup,
        targetConnectionId: targetConnection,
        targetDatabaseName: targetDbName,
        confirmDatabaseName: confirmDbName,
      })
      setShowCreate(false)
      navigate(`/restores/${res.id}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể bắt đầu khôi phục')
    } finally {
      setIsCreating(false)
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout title="Khôi phục">
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50"><circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" /></svg>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Khôi phục">
      <div className="flex items-center justify-between mb-6">
        <p className="text-on-surface-variant text-sm">{restores.length} lượt khôi phục</p>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-primary text-on-primary px-4 py-2.5 rounded-lg font-label-md text-label-md flex items-center gap-1.5 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">history</span>
          Khôi phục mới
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">{error}</div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 w-full max-w-lg mx-4 shadow-2xl">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-5">Khôi phục mới</h2>

            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">File sao lưu</label>
                <select
                  value={selectedBackup}
                  onChange={(e) => setSelectedBackup(e.target.value)}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                >
                  <option value="">Chọn file sao lưu</option>
                  {backups.map(b => (
                    <option key={b.id} value={b.id}>{b.filename} ({b.connectionName})</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Kết nối đích</label>
                <select
                  value={targetConnection}
                  onChange={(e) => setTargetConnection(e.target.value)}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                >
                  <option value="">Chọn kết nối đích</option>
                  {connections.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Tên database đích</label>
                <input
                  type="text"
                  placeholder="Nhập tên database đích"
                  value={targetDbName}
                  onChange={(e) => setTargetDbName(e.target.value)}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Xác nhận tên database</label>
                <input
                  type="text"
                  placeholder="Nhập lại tên database để xác nhận"
                  value={confirmDbName}
                  onChange={(e) => setConfirmDbName(e.target.value)}
                  className={`bg-surface-container-lowest border rounded-lg p-3 text-on-surface focus:border-primary outline-none ${
                    confirmDbName && confirmDbName !== targetDbName ? 'border-[#ef4444]' : 'border-outline-variant'
                  }`}
                />
                {confirmDbName && confirmDbName !== targetDbName && (
                  <p className="text-[#ef4444] text-xs">Tên database không khớp</p>
                )}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowCreate(false)} className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors active:scale-95">Hủy</button>
              <button
                onClick={handleCreate}
                disabled={isCreating || !selectedBackup || !targetConnection || !targetDbName || targetDbName !== confirmDbName}
                className="flex-[2] py-2.5 bg-[#ef4444] text-white rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
              >
                {isCreating ? 'Đang bắt đầu...' : 'Bắt đầu khôi phục'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restores List */}
      {restores.length === 0 ? (
        <div className="text-center py-20 bg-surface-container-low border border-outline-variant rounded-xl">
          <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">history</span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">Chưa có lượt khôi phục nào</h2>
          <p className="text-on-surface-variant">Tạo lượt khôi phục để phục hồi dữ liệu.</p>
        </div>
      ) : (
        <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-outline-variant text-on-surface-variant text-[11px] font-medium uppercase tracking-wider">
                <th className="text-left px-6 py-3">Sao lưu</th>
                <th className="text-left px-6 py-3">Đích</th>
                <th className="text-left px-6 py-3">Trạng thái</th>
                <th className="text-left px-6 py-3">Thời gian</th>
                <th className="text-left px-6 py-3">Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {restores.map(restore => {
                const statusInfo = getStatusInfo(restore.status)
                return (
                  <tr
                    key={restore.id}
                    onClick={() => navigate(`/restores/${restore.id}`)}
                    className="border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-3.5 text-on-surface text-sm">{restore.backupFilename}</td>
                    <td className="px-6 py-3.5 text-on-surface-variant text-sm">{restore.targetConnectionName} → {restore.targetDatabaseName}</td>
                    <td className="px-6 py-3.5">
                      <span className={`text-[11px] px-2 py-1 rounded ${statusInfo.bgColor} ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-on-surface-variant text-sm">{formatDurationMs(restore.durationMs)}</td>
                    <td className="px-6 py-3.5 text-on-surface-variant text-sm">{new Date(restore.createdAt).toLocaleString()}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  )
}
