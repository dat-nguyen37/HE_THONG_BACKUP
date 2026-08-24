import { useState, useEffect } from 'react'
import { filesyncApi, Schedule, Destination, SyncResult } from '../../../services/filesyncApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [running, setRunning] = useState<string | null>(null)
  const [runResult, setRunResult] = useState<SyncResult | null>(null)

  // Form state
  const [form, setForm] = useState({
    destination_id: '',
    cron_expression: '0 */6 * * *',
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setIsLoading(true)
    try {
      const [schedulesData, destinationsData] = await Promise.all([
        filesyncApi.getSchedules(),
        filesyncApi.getDestinations(),
      ])
      setSchedules(schedulesData)
      setDestinations(destinationsData)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreate() {
    try {
      await filesyncApi.createSchedule(form)
      setShowForm(false)
      setForm({ destination_id: '', cron_expression: '0 */6 * * *' })
      loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this schedule?')) return
    try {
      await filesyncApi.deleteSchedule(id)
      loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleRunNow(id: string) {
    setRunning(id)
    setRunResult(null)
    try {
      const result = await filesyncApi.runSchedule(id)
      setRunResult(result)
      loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setRunning(null)
    }
  }

  function getDestinationName(id: string) {
    const dest = destinations.find(d => d.id === id)
    return dest?.name || id
  }

  function formatCron(expression: string) {
    // Simple cron explanation
    const parts = expression.split(' ')
    if (parts.length >= 5) {
      const [min, hour, , , dow] = parts
      if (min.startsWith('*/')) return `Every ${min.slice(2)} minutes`
      if (hour.startsWith('*/')) return `Every ${hour.slice(2)} hours`
      if (min !== '*' && hour !== '*') return `At ${hour}:${min.padStart(2, '0')}`
    }
    return expression
  }

  return (
    <DashboardLayout title="Schedules">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-on-surface text-lg font-semibold">Sync Schedules</h2>
            <p className="text-on-surface-variant text-sm">Automated file sync scheduling</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Add Schedule
          </button>
        </div>

        {/* Run Result */}
        {runResult && (
          <div className={`p-4 rounded-lg border ${
            runResult.status === 'completed' ? 'bg-green-500/10 border-green-500/20 text-green-500' :
            runResult.status === 'failed' ? 'bg-red-500/10 border-red-500/20 text-red-500' :
            'bg-yellow-500/10 border-yellow-500/20 text-yellow-500'
          }`}>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">
                {runResult.status === 'completed' ? 'check_circle' : runResult.status === 'failed' ? 'error' : 'warning'}
              </span>
              <span className="font-medium">Sync {runResult.status}</span>
            </div>
            <p className="mt-1 text-sm">
              {runResult.successFiles}/{runResult.totalFiles} files synced
            </p>
          </div>
        )}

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
        ) : schedules.length === 0 ? (
          /* Empty state */
          <div className="text-center py-12">
            <span className="material-symbols-outlined text-[48px] text-on-surface-variant">schedule</span>
            <h3 className="mt-4 text-on-surface font-medium">No schedules configured</h3>
            <p className="mt-2 text-on-surface-variant text-sm">Add a schedule to automate file sync</p>
            <button
              onClick={() => setShowForm(true)}
              className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
            >
              Add Schedule
            </button>
          </div>
        ) : (
          /* Schedule list */
          <div className="bg-surface-container rounded-xl border border-outline-variant overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-outline-variant">
                  <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Destination</th>
                  <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Schedule</th>
                  <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Last Run</th>
                  <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Next Run</th>
                  <th className="text-right px-4 py-3 text-on-surface-variant text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {schedules.map((schedule) => (
                  <tr key={schedule.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-container-high">
                    <td className="px-4 py-3">
                      <div className="text-on-surface font-medium">{getDestinationName(schedule.destination_id)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-on-surface font-mono text-sm">{schedule.cron_expression}</div>
                      <div className="text-on-surface-variant text-xs">{formatCron(schedule.cron_expression)}</div>
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant text-sm">
                      {schedule.last_run_at ? new Date(schedule.last_run_at).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant text-sm">
                      {schedule.next_run_at ? new Date(schedule.next_run_at).toLocaleString() : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleRunNow(schedule.id)}
                          disabled={running === schedule.id}
                          className="px-3 py-1 text-sm bg-primary/10 text-primary rounded-lg hover:bg-primary/20 disabled:opacity-50"
                        >
                          {running === schedule.id ? 'Running...' : 'Run Now'}
                        </button>
                        <button
                          onClick={() => handleDelete(schedule.id)}
                          className="px-3 py-1 text-sm bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-md">
              <div className="p-6">
                <h3 className="text-on-surface text-lg font-semibold mb-4">Add Schedule</h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Destination</label>
                    <select
                      value={form.destination_id}
                      onChange={(e) => setForm({ ...form, destination_id: e.target.value })}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="">Select destination...</option>
                      {destinations.map((dest) => (
                        <option key={dest.id} value={dest.id}>{dest.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Cron Expression</label>
                    <input
                      type="text"
                      value={form.cron_expression}
                      onChange={(e) => setForm({ ...form, cron_expression: e.target.value })}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface font-mono text-sm focus:outline-none focus:border-primary"
                      placeholder="0 */6 * * *"
                    />
                    <p className="mt-1 text-on-surface-variant text-xs">
                      {formatCron(form.cron_expression)}
                    </p>
                  </div>

                  <div className="bg-surface-container-high rounded-lg p-3 text-sm text-on-surface-variant">
                    <div className="font-medium text-on-surface mb-2">Common patterns:</div>
                    <div className="space-y-1 font-mono text-xs">
                      <div><span className="text-primary">0 */1 * * *</span> - Every hour</div>
                      <div><span className="text-primary">0 */6 * * *</span> - Every 6 hours</div>
                      <div><span className="text-primary">0 2 * * *</span> - Daily at 2:00 AM</div>
                      <div><span className="text-primary">0 2 * * 1</span> - Weekly on Monday at 2:00 AM</div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-6">
                  <button
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 text-on-surface-variant hover:text-on-surface"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreate}
                    disabled={!form.destination_id}
                    className="px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
                  >
                    Create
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
