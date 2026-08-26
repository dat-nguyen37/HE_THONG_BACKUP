import { useState, useEffect } from 'react'
import { filesyncApi, Job, JobFile, JobStatus } from '../../../services/filesyncApi'
import { ApiError } from '../../../services/api'

function formatBytes(bytes: number): string {
  if (!bytes || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function formatDuration(ms?: number): string {
  if (!ms && ms !== 0) return 'N/A'
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

export default function JobsTab() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedJob, setSelectedJob] = useState<(Job & { files?: JobFile[] }) | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  useEffect(() => {
    loadData()
  }, [page])

  async function loadData(showLoading = true) {
    if (showLoading) setIsLoading(true)
    setIsRefreshing(true)
    setError(null)
    try {
      const jobsData = await filesyncApi.getRuns(page, 20)
      setJobs(jobsData.data || [])
      setTotalPages(jobsData.pagination?.total_pages || 1)
      setTotalCount(jobsData.pagination?.total || (jobsData.data || []).length)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
      else setError('Không thể tải lịch sử đồng bộ')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  async function viewJobDetail(id: string) {
    try {
      const job = await filesyncApi.getRun(id)
      setSelectedJob(job)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
      else setError('Không thể tải chi tiết lần đồng bộ')
    }
  }

  function getStatusBadge(status: JobStatus) {
    switch (status) {
      case 'completed':
        return {
          icon: 'check_circle',
          label: 'Thành công',
          color: 'text-green-500',
          bg: 'bg-green-500/10 border-green-500/20 text-green-500',
          dot: 'bg-green-500',
        }
      case 'failed':
        return {
          icon: 'error',
          label: 'Thất bại',
          color: 'text-red-500',
          bg: 'bg-red-500/10 border-red-500/20 text-red-500',
          dot: 'bg-red-500',
        }
      case 'partial':
        return {
          icon: 'warning',
          label: 'Một phần',
          color: 'text-yellow-500',
          bg: 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500',
          dot: 'bg-yellow-500',
        }
      case 'running':
        return {
          icon: 'sync',
          label: 'Đang chạy',
          color: 'text-blue-500',
          bg: 'bg-blue-500/10 border-blue-500/20 text-blue-500',
          dot: 'bg-blue-500 animate-pulse',
        }
      default:
        return {
          icon: 'schedule',
          label: status,
          color: 'text-gray-400',
          bg: 'bg-gray-500/10 border-gray-500/20 text-gray-400',
          dot: 'bg-gray-400',
        }
    }
  }

  return (
    <div className="space-y-4">
      {/* Header with Refresh button */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-on-surface font-medium">Lịch sử đồng bộ file</h3>
          <p className="text-on-surface-variant text-xs mt-0.5">
            {totalCount > 0 ? `Tổng cộng ${totalCount} lần đồng bộ` : 'Xem chi tiết nhật ký và trạng thái các lần chạy'}
          </p>
        </div>
        <button
          onClick={() => loadData(false)}
          disabled={isRefreshing}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-surface-container border border-outline-variant hover:bg-surface-container-high rounded-lg text-on-surface transition-all disabled:opacity-50"
          title="Tải lại lịch sử"
        >
          <span className={`material-symbols-outlined text-[18px] ${isRefreshing ? 'animate-spin' : ''}`}>
            refresh
          </span>
          <span>Làm mới</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-400">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16 bg-surface-container rounded-xl border border-outline-variant">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
            history
          </span>
          <h3 className="mt-3 text-on-surface font-medium">Chưa có lịch sử đồng bộ nào</h3>
          <p className="mt-1 text-on-surface-variant text-sm">
            Khi chạy đồng bộ file từ tab "Công việc" hoặc theo lịch tự động, lịch sử sẽ xuất hiện tại đây.
          </p>
        </div>
      ) : (
        <div className="bg-surface-container rounded-xl border border-outline-variant overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-high/50 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  <th className="text-left px-4 py-3">Trạng thái</th>
                  <th className="text-left px-4 py-3">Công việc / Đường dẫn</th>
                  <th className="text-left px-4 py-3">Files</th>
                  <th className="text-left px-4 py-3">Thời gian chạy</th>
                  <th className="text-left px-4 py-3">Thời điểm bắt đầu</th>
                  <th className="text-right px-4 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {jobs.map((job) => {
                  const badge = getStatusBadge(job.status)
                  return (
                    <tr
                      key={job.id}
                      className="hover:bg-surface-container-high/60 transition-colors"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${badge.dot}`} />
                          <span className="text-on-surface text-sm font-medium">
                            {badge.label}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div>
                          <p className="text-on-surface font-medium text-sm">
                            {job.job_name || 'Đồng bộ file'}
                          </p>
                          <p className="text-on-surface-variant text-xs mt-0.5">
                            <span className="text-primary">{job.source_name || 'Nguồn'}</span>
                            <span className="mx-1">→</span>
                            <span className="text-primary">{job.dest_name || 'Máy đích'}</span>
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm">
                        <span className="font-semibold text-green-500">{job.success_files}</span>
                        {job.failed_files > 0 && (
                          <span className="text-red-500 font-semibold ml-1">
                            ({job.failed_files} lỗi)
                          </span>
                        )}
                        <span className="text-on-surface-variant"> / {job.total_files} file</span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-on-surface-variant">
                        {formatDuration(job.duration)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-on-surface-variant">
                        {job.started_at ? new Date(job.started_at).toLocaleString() : 'N/A'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <button
                          onClick={() => viewJobDetail(job.id)}
                          className="px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 rounded-lg transition-colors inline-flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[15px]">visibility</span>
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-outline-variant bg-surface-container-high/30">
              <span className="text-on-surface-variant text-sm">
                Trang {page} / {totalPages} ({totalCount} lần chạy)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm bg-surface-container border border-outline-variant text-on-surface rounded-lg hover:bg-surface-container-high disabled:opacity-50 transition-colors"
                >
                  ← Trước
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-sm bg-surface-container border border-outline-variant text-on-surface rounded-lg hover:bg-surface-container-high disabled:opacity-50 transition-colors"
                >
                  Sau →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {selectedJob && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-surface-container rounded-2xl border border-outline-variant shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 space-y-5">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-outline-variant/60 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-[22px]">
                      history
                    </span>
                  </div>
                  <div>
                    <h3 className="text-on-surface text-lg font-semibold">
                      {selectedJob.job_name || 'Chi tiết đồng bộ file'}
                    </h3>
                    <p className="text-on-surface-variant text-xs mt-0.5">
                      ID: {selectedJob.id}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedJob(null)}
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              {/* Status Banner */}
              {(() => {
                const badge = getStatusBadge(selectedJob.status)
                return (
                  <div className={`p-4 rounded-xl border flex items-center justify-between ${badge.bg}`}>
                    <div className="flex items-center gap-2.5">
                      <span className={`material-symbols-outlined text-[24px] ${badge.color}`}>
                        {badge.icon}
                      </span>
                      <span className="font-semibold text-sm">{badge.label}</span>
                    </div>
                    <div className="text-xs opacity-90">
                      Thời gian: {formatDuration(selectedJob.duration)}
                    </div>
                  </div>
                )
              })()}

              {/* Overview Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-surface-container-high/40 p-4 rounded-xl border border-outline-variant/50 text-sm">
                <div>
                  <span className="text-on-surface-variant text-xs">Nguồn</span>
                  <p className="text-on-surface font-medium mt-0.5">
                    {selectedJob.source_name || 'N/A'} ({selectedJob.source_path || '/'})
                  </p>
                </div>
                <div>
                  <span className="text-on-surface-variant text-xs">Máy đích</span>
                  <p className="text-on-surface font-medium mt-0.5">
                    {selectedJob.dest_name || 'N/A'} ({selectedJob.dest_path || '/'})
                  </p>
                </div>
                <div>
                  <span className="text-on-surface-variant text-xs">Thời điểm bắt đầu</span>
                  <p className="text-on-surface mt-0.5">
                    {selectedJob.started_at ? new Date(selectedJob.started_at).toLocaleString() : 'N/A'}
                  </p>
                </div>
                <div>
                  <span className="text-on-surface-variant text-xs">Thời điểm hoàn thành</span>
                  <p className="text-on-surface mt-0.5">
                    {selectedJob.completed_at ? new Date(selectedJob.completed_at).toLocaleString() : 'Đang chạy...'}
                  </p>
                </div>
              </div>

              {/* 3 Metric Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3.5 text-center">
                  <div className="text-green-500 text-2xl font-bold">
                    {selectedJob.success_files}
                  </div>
                  <div className="text-on-surface-variant text-xs mt-0.5">Thành công</div>
                </div>
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3.5 text-center">
                  <div className="text-red-500 text-2xl font-bold">
                    {selectedJob.failed_files}
                  </div>
                  <div className="text-on-surface-variant text-xs mt-0.5">Thất bại</div>
                </div>
                <div className="bg-surface-container-high border border-outline-variant/60 rounded-xl p-3.5 text-center">
                  <div className="text-on-surface text-2xl font-bold">
                    {selectedJob.total_files}
                  </div>
                  <div className="text-on-surface-variant text-xs mt-0.5">Tổng số file</div>
                </div>
              </div>

              {/* Errors section if any */}
              {selectedJob.errors && selectedJob.errors.length > 0 && (
                <div>
                  <h4 className="text-red-500 font-medium text-sm mb-2 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]">error</span>
                    Lỗi phát sinh:
                  </h4>
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 max-h-36 overflow-y-auto space-y-1">
                    {selectedJob.errors.map((err, i) => (
                      <p key={i} className="text-red-400 text-xs font-mono">
                        • {err}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Detailed Files List */}
              {selectedJob.files && selectedJob.files.length > 0 && (
                <div>
                  <h4 className="text-on-surface font-medium text-sm mb-2.5 flex items-center justify-between">
                    <span>Danh sách file đã xử lý ({selectedJob.files.length}):</span>
                  </h4>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {selectedJob.files.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center justify-between p-2.5 bg-surface-container-high/60 rounded-lg text-xs border border-outline-variant/40 hover:bg-surface-container-high transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-2">
                          <span
                            className={`material-symbols-outlined text-[16px] flex-shrink-0 ${
                              file.status === 'completed' ? 'text-green-500' : 'text-red-500'
                            }`}
                          >
                            {file.status === 'completed' ? 'check_circle' : 'error'}
                          </span>
                          <span className="text-on-surface font-mono truncate" title={file.file_name}>
                            {file.file_name}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0 text-on-surface-variant">
                          <span className="font-mono">{formatBytes(file.file_size)}</span>
                          {file.error_message && (
                            <span
                              className="text-red-400 text-[11px] max-w-[180px] truncate"
                              title={file.error_message}
                            >
                              {file.error_message}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sync Logs */}
              {selectedJob.logs && selectedJob.logs.length > 0 && (
                <div>
                  <h4 className="text-on-surface font-medium text-sm mb-2 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]">terminal</span>
                    Nhật ký đồng bộ:
                  </h4>
                  <pre className="bg-surface-container-highest border border-outline-variant/60 rounded-xl p-3.5 max-h-56 overflow-y-auto text-xs font-mono text-on-surface leading-relaxed whitespace-pre-wrap">
                    {selectedJob.logs.join('\n')}
                  </pre>
                </div>
              )}

              {/* Footer */}
              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedJob(null)}
                  className="px-4 py-2 bg-surface-container-high text-on-surface hover:bg-surface-container-highest rounded-lg text-sm transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
