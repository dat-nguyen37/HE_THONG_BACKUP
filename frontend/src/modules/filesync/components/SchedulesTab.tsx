import { useState, useEffect } from 'react'
import { filesyncApi, Schedule, Destination, SyncResult } from '../../../services/filesyncApi'
import { ApiError } from '../../../services/api'

export default function SchedulesTab() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [running, setRunning] = useState<string | null>(null)
  const [runResult, setRunResult] = useState<SyncResult | null>(null)
  const [form, setForm] = useState({ destination_id: '', cron_expression: '0 */6 * * *' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    setIsLoading(true)
    try {
      const [schedulesData, destinationsData] = await Promise.all([filesyncApi.getSchedules(), filesyncApi.getDestinations()])
      setSchedules(schedulesData); setDestinations(destinationsData)
    } catch (err) { if (err instanceof ApiError) setError(err.message) }
    finally { setIsLoading(false) }
  }

  async function handleCreate() {
    try { await filesyncApi.createSchedule(form); setShowForm(false); setForm({ destination_id: '', cron_expression: '0 */6 * * *' }); loadData() }
    catch (err) { if (err instanceof ApiError) setError(err.message) }
  }

  async function handleDelete(id: string) {
    if (!confirm('Xóa lịch này?')) return
    try { await filesyncApi.deleteSchedule(id); loadData() }
    catch (err) { if (err instanceof ApiError) setError(err.message) }
  }

  async function handleRunNow(id: string) {
    setRunning(id); setRunResult(null)
    try { const result = await filesyncApi.runSchedule(id); setRunResult(result); loadData() }
    catch (err) { if (err instanceof ApiError) setError(err.message) }
    finally { setRunning(null) }
  }

  function getDestinationName(id: string) { return destinations.find(d => d.id === id)?.name || id }

  function formatCron(expression: string) {
    const parts = expression.split(' ')
    if (parts.length >= 5) {
      const [min, hour] = parts
      if (min.startsWith('*/')) return `Mỗi ${min.slice(2)} phút`
      if (hour.startsWith('*/')) return `Mỗi ${hour.slice(2)} giờ`
      if (min !== '*' && hour !== '*') return `Lúc ${hour}:${min.padStart(2, '0')}`
    }
    return expression
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-on-surface-variant text-sm">Lên lịch đồng bộ file tự động</p>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90">
          <span className="material-symbols-outlined text-[18px]">add</span> Thêm lịch
        </button>
      </div>

      {runResult && (
        <div className={`p-4 rounded-lg border ${runResult.status === 'completed' ? 'bg-green-500/10 border-green-500/20 text-green-500' : 'bg-red-500/10 border-red-500/20 text-red-500'}`}>
          <div className="flex items-center gap-2"><span className="material-symbols-outlined text-[20px]">{runResult.status === 'completed' ? 'check_circle' : 'error'}</span><span className="font-medium">Đồng bộ {runResult.status === 'completed' ? 'thành công' : 'thất bại'}</span></div>
          <p className="mt-1 text-sm">{runResult.successFiles}/{runResult.totalFiles} file đã đồng bộ</p>
        </div>
      )}

      {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">{error}</div>}

      {isLoading ? (
        <div className="flex items-center justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
      ) : schedules.length === 0 ? (
        <div className="text-center py-12 bg-surface-container rounded-xl">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant">schedule</span>
          <h3 className="mt-4 text-on-surface font-medium">Chưa có lịch nào</h3>
          <p className="mt-2 text-on-surface-variant text-sm">Thêm lịch để đồng bộ file tự động</p>
          <button onClick={() => setShowForm(true)} className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90">Thêm lịch</button>
        </div>
      ) : (
        <div className="bg-surface-container rounded-xl border border-outline-variant overflow-hidden">
          <table className="w-full">
            <thead><tr className="border-b border-outline-variant">
              <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Máy đích</th>
              <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Lịch</th>
              <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Lần chạy cuối</th>
              <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Lần chạy kế tiếp</th>
              <th className="text-right px-4 py-3 text-on-surface-variant text-sm font-medium">Thao tác</th>
            </tr></thead>
            <tbody>
              {schedules.map((schedule) => (
                <tr key={schedule.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-container-high">
                  <td className="px-4 py-3 text-on-surface font-medium">{getDestinationName(schedule.destination_id)}</td>
                  <td className="px-4 py-3"><div className="text-on-surface font-mono text-sm">{schedule.cron_expression}</div><div className="text-on-surface-variant text-xs">{formatCron(schedule.cron_expression)}</div></td>
                  <td className="px-4 py-3 text-on-surface-variant text-sm">{schedule.last_run_at ? new Date(schedule.last_run_at).toLocaleString() : 'Chưa chạy'}</td>
                  <td className="px-4 py-3 text-on-surface-variant text-sm">{schedule.next_run_at ? new Date(schedule.next_run_at).toLocaleString() : '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => handleRunNow(schedule.id)} disabled={running === schedule.id} className="px-3 py-1 text-sm bg-primary/10 text-primary rounded-lg hover:bg-primary/20 disabled:opacity-50">{running === schedule.id ? 'Đang chạy...' : 'Chạy ngay'}</button>
                      <button onClick={() => handleDelete(schedule.id)} className="px-3 py-1 text-sm bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20">Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6">
              <h3 className="text-on-surface text-lg font-semibold mb-4">Thêm lịch</h3>
              <div className="space-y-4">
                <div><label className="block text-on-surface-variant text-sm mb-1">Máy đích</label><select value={form.destination_id} onChange={(e) => setForm({ ...form, destination_id: e.target.value })} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"><option value="">Chọn máy đích...</option>{destinations.map((dest) => (<option key={dest.id} value={dest.id}>{dest.name}</option>))}</select></div>
                <div><label className="block text-on-surface-variant text-sm mb-1">Biểu thức Cron</label><input type="text" value={form.cron_expression} onChange={(e) => setForm({ ...form, cron_expression: e.target.value })} className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface font-mono text-sm focus:outline-none focus:border-primary" /><p className="mt-1 text-on-surface-variant text-xs">{formatCron(form.cron_expression)}</p></div>
                <div className="bg-surface-container-high rounded-lg p-3 text-sm text-on-surface-variant">
                  <div className="font-medium text-on-surface mb-2">Mẫu phổ biến:</div>
                  <div className="space-y-1 font-mono text-xs">
                    <div><span className="text-primary">0 */1 * * *</span> - Mỗi giờ</div>
                    <div><span className="text-primary">0 */6 * * *</span> - Mỗi 6 giờ</div>
                    <div><span className="text-primary">0 2 * * *</span> - Hàng ngày lúc 2:00 sáng</div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 text-on-surface-variant hover:text-on-surface">Hủy</button>
                <button onClick={handleCreate} disabled={!form.destination_id} className="px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 disabled:opacity-50">Tạo</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
