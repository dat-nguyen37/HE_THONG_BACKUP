import { useState, useEffect } from 'react'
import { filesyncApi, Job, JobFile, Destination, JobStatus } from '../../../services/filesyncApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedJob, setSelectedJob] = useState<(Job & { files: JobFile[] }) | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    loadData()
  }, [page])

  async function loadData() {
    setIsLoading(true)
    try {
      const [jobsData, destinationsData] = await Promise.all([
        filesyncApi.getRuns(page, 20),
        filesyncApi.getDestinations(),
      ])
      setJobs(jobsData.data)
      setTotalPages(jobsData.pagination?.total_pages || 1)
      setDestinations(destinationsData)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function viewJobDetail(id: string) {
    try {
      const job = await filesyncApi.getRun(id)
      setSelectedJob(job)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  function getDestinationName(id: string) {
    const dest = destinations.find(d => d.id === id)
    return dest?.name || id
  }

  function getStatusColor(status: JobStatus) {
    switch (status) {
      case 'completed': return 'bg-green-500'
      case 'failed': return 'bg-red-500'
      case 'partial': return 'bg-yellow-500'
      case 'running': return 'bg-blue-500'
      default: return 'bg-gray-400'
    }
  }

  function getStatusLabel(status: JobStatus) {
    switch (status) {
      case 'completed': return 'Completed'
      case 'failed': return 'Failed'
      case 'partial': return 'Partial'
      case 'running': return 'Running'
      default: return status
    }
  }

  function getFileStatusColor(status: string) {
    switch (status) {
      case 'completed': return 'text-green-500'
      case 'failed': return 'text-red-500'
      case 'transferring': return 'text-blue-500'
      default: return 'text-gray-400'
    }
  }

  return (
    <DashboardLayout title="Job History">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h2 className="text-on-surface text-lg font-semibold">Sync Job History</h2>
          <p className="text-on-surface-variant text-sm">View past sync operations</p>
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
        ) : jobs.length === 0 ? (
          /* Empty state */
          <div className="text-center py-12">
            <span className="material-symbols-outlined text-[48px] text-on-surface-variant">history</span>
            <h3 className="mt-4 text-on-surface font-medium">No jobs yet</h3>
            <p className="mt-2 text-on-surface-variant text-sm">Run a sync to see job history</p>
          </div>
        ) : (
          /* Job list */
          <div className="bg-surface-container rounded-xl border border-outline-variant overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-outline-variant">
                  <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Destination</th>
                  <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Files</th>
                  <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Started</th>
                  <th className="text-left px-4 py-3 text-on-surface-variant text-sm font-medium">Duration</th>
                  <th className="text-right px-4 py-3 text-on-surface-variant text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-container-high">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusColor(job.status)}`}></div>
                        <span className="text-on-surface text-sm">{getStatusLabel(job.status)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-on-surface text-sm">
                      {getDestinationName(job.destination_id)}
                    </td>
                    <td className="px-4 py-3 text-on-surface text-sm">
                      <span className="text-green-500">{job.success_files}</span>
                      <span className="text-on-surface-variant"> / </span>
                      <span className="text-on-surface">{job.total_files}</span>
                      {job.failed_files > 0 && (
                        <span className="text-red-500 ml-1">({job.failed_files} failed)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant text-sm">
                      {new Date(job.started_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant text-sm">
                      {job.completed_at
                        ? `${Math.round((new Date(job.completed_at).getTime() - new Date(job.started_at).getTime()) / 1000)}s`
                        : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => viewJobDetail(job.id)}
                        className="px-3 py-1 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 p-4 border-t border-outline-variant">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-on-surface-variant text-sm">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {/* Job Detail Modal */}
        {selectedJob && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-on-surface text-lg font-semibold">Job Details</h3>
                  <button
                    onClick={() => setSelectedJob(null)}
                    className="text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                {/* Job Info */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <div className="text-on-surface-variant text-sm">Status</div>
                    <div className="flex items-center gap-2 mt-1">
                      <div className={`w-2 h-2 rounded-full ${getStatusColor(selectedJob.status)}`}></div>
                      <span className="text-on-surface">{getStatusLabel(selectedJob.status)}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-on-surface-variant text-sm">Destination</div>
                    <div className="text-on-surface mt-1">{getDestinationName(selectedJob.destination_id)}</div>
                  </div>
                  <div>
                    <div className="text-on-surface-variant text-sm">Started</div>
                    <div className="text-on-surface mt-1">{new Date(selectedJob.started_at).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-on-surface-variant text-sm">Duration</div>
                    <div className="text-on-surface mt-1">
                      {selectedJob.completed_at
                        ? `${Math.round((new Date(selectedJob.completed_at).getTime() - new Date(selectedJob.started_at).getTime()) / 1000)}s`
                        : 'In progress'}
                    </div>
                  </div>
                </div>

                {/* File Stats */}
                <div className="flex gap-4 mb-6">
                  <div className="flex-1 bg-green-500/10 rounded-lg p-3 text-center">
                    <div className="text-green-500 text-2xl font-bold">{selectedJob.success_files}</div>
                    <div className="text-on-surface-variant text-sm">Success</div>
                  </div>
                  <div className="flex-1 bg-red-500/10 rounded-lg p-3 text-center">
                    <div className="text-red-500 text-2xl font-bold">{selectedJob.failed_files}</div>
                    <div className="text-on-surface-variant text-sm">Failed</div>
                  </div>
                  <div className="flex-1 bg-surface-container-high rounded-lg p-3 text-center">
                    <div className="text-on-surface text-2xl font-bold">{selectedJob.total_files}</div>
                    <div className="text-on-surface-variant text-sm">Total</div>
                  </div>
                </div>

                {/* Files list */}
                <div>
                  <h4 className="text-on-surface font-medium mb-3">Files</h4>
                  {selectedJob.files.length === 0 ? (
                    <div className="text-on-surface-variant text-sm text-center py-4">
                      No files recorded
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {selectedJob.files.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between p-2 bg-surface-container-high rounded-lg text-sm"
                        >
                          <div className="flex items-center gap-2">
                            <span className={`material-symbols-outlined text-[16px] ${getFileStatusColor(file.status)}`}>
                              {file.status === 'completed' ? 'check_circle' : file.status === 'failed' ? 'error' : 'hourglass_empty'}
                            </span>
                            <span className="text-on-surface">{file.file_name}</span>
                          </div>
                          <div className="flex items-center gap-4 text-on-surface-variant">
                            <span>{(file.file_size / 1024).toFixed(1)} KB</span>
                            {file.error_message && (
                              <span className="text-red-500 text-xs max-w-[200px] truncate" title={file.error_message}>
                                {file.error_message}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
