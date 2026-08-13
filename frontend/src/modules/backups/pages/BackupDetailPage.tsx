import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { backupsApi } from '../../../services/backupsApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'
import { Backup, BackupProgress } from '../../../shared/types'
import { formatFileSize, formatDuration, formatTimestamp } from '../../../shared/utils/format'

const STATUS_MAP: Record<string, { label: string; color: string; bgColor: string; dotColor: string }> = {
  pending: { label: 'Pending', color: 'text-on-surface-variant', bgColor: 'bg-on-surface-variant/10', dotColor: 'bg-on-surface-variant' },
  dumping: { label: 'Dumping data...', color: 'text-primary', bgColor: 'bg-primary/10', dotColor: 'bg-primary' },
  compressing: { label: 'Compressing...', color: 'text-primary', bgColor: 'bg-primary/10', dotColor: 'bg-primary' },
  uploading: { label: 'Uploading...', color: 'text-primary', bgColor: 'bg-primary/10', dotColor: 'bg-primary' },
  completed: { label: 'Completed', color: 'text-green-500', bgColor: 'bg-green-500/10', dotColor: 'bg-green-500' },
  failed: { label: 'Failed', color: 'text-error', bgColor: 'bg-error/10', dotColor: 'bg-error' },
  cancelled: { label: 'Cancelled', color: 'text-on-surface-variant', bgColor: 'bg-on-surface-variant/10', dotColor: 'bg-on-surface-variant' },
}

const STAGES = [
  { key: 'dumping', label: 'Dump data' },
  { key: 'compressing', label: 'Compress file' },
  { key: 'uploading', label: 'Upload to storage' },
]

export default function BackupDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [backup, setBackup] = useState<Backup | null>(null)
  const [progress, setProgress] = useState<BackupProgress | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadBackup = useCallback(async () => {
    if (!id) return
    try {
      const res = await backupsApi.getById(id)
      setBackup(res)
      if (['pending', 'dumping', 'compressing', 'uploading'].includes(res.status)) {
        const progRes = await backupsApi.getProgress(id)
        setProgress(progRes)
      }
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [id])

  useEffect(() => { loadBackup() }, [loadBackup])

  useEffect(() => {
    if (!id || !backup || !['pending', 'dumping', 'compressing', 'uploading'].includes(backup.status)) return
    const interval = setInterval(async () => {
      try {
        const progRes = await backupsApi.getProgress(id)
        setProgress(progRes)
        const res = await backupsApi.getById(id)
        setBackup(res)
        if (['completed', 'failed', 'cancelled'].includes(res.status)) clearInterval(interval)
      } catch {}
    }, 2000)
    return () => clearInterval(interval)
  }, [id, backup?.status])

  async function handleCancel() {
    if (!id) return
    try { await backupsApi.cancel(id); await loadBackup() }
    catch (err) { if (err instanceof ApiError) setError(err.message) }
  }

  async function handleRetry() {
    if (!backup) return
    try {
      const res = await backupsApi.create(backup.connectionId)
      navigate(`/backups/${res.id}`)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-20">
          <svg className="spinner" viewBox="0 0 50 50"><circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" /></svg>
        </div>
      </DashboardLayout>
    )
  }

  if (error || !backup) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="text-on-surface-variant mb-4">{error || 'Backup not found'}</p>
          <Link to="/backups" className="text-primary hover:underline">Back to backups</Link>
        </div>
      </DashboardLayout>
    )
  }

  const statusInfo = STATUS_MAP[backup.status] || STATUS_MAP.pending
  const isRunning = ['pending', 'dumping', 'compressing', 'uploading'].includes(backup.status)

  // Running state
  if (isRunning) {
    return (
      <DashboardLayout title={`Backup ${progress?.progress || backup.progress}%`}>
        <div className="max-w-3xl">
          <button onClick={() => navigate('/backups')} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface mb-6 transition-colors">
            <span className="material-symbols-outlined">arrow_back</span> Back to backups
          </button>

          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
            {/* DB Info */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-surface-container-highest flex items-center justify-center">
                  <span className="material-symbols-outlined">database</span>
                </div>
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">{backup.connectionName}</h2>
                  <p className="text-on-surface-variant text-sm">{backup.connectionType} • {progress?.currentStage || 'Starting...'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${statusInfo.dotColor} animate-pulse`} />
                <span className={`text-sm ${statusInfo.color}`}>{statusInfo.label}</span>
              </div>
            </div>

            {/* Progress */}
            <div className="mb-6">
              <div className="flex justify-between items-end mb-2">
                <span className="font-headline-lg text-headline-lg text-on-surface">{progress?.progress || backup.progress}%</span>
                {progress?.dumpSize && progress?.totalSize && (
                  <span className="text-on-surface-variant text-sm">~{formatFileSize(progress.dumpSize)} / {formatFileSize(progress.totalSize)}</span>
                )}
              </div>
              <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progress?.progress || backup.progress}%` }} />
              </div>
            </div>

            {/* Time Info */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                <span className="block text-on-surface-variant text-xs">Current Stage</span>
                <span className="block font-headline-sm text-headline-sm text-on-surface truncate">{progress?.currentStage || 'Starting...'}</span>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                <span className="block text-on-surface-variant text-xs">Elapsed Time</span>
                <span className="block font-headline-sm text-headline-sm text-on-surface">{formatDuration(progress?.elapsedMs || 0)}</span>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                <span className="block text-on-surface-variant text-xs">Estimated Remaining</span>
                <span className="block font-headline-sm text-headline-sm text-on-surface">
                  {progress?.estimatedRemainingMs ? `~${formatDuration(progress.estimatedRemainingMs)}` : 'Calculating...'}
                </span>
              </div>
            </div>

            {/* Sequence */}
            <div className="mb-6">
              <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest mb-3">Backup Sequence</h3>
              <div className="space-y-2">
                {STAGES.map((stage, index) => {
                  const currentStageIndex = STAGES.findIndex(s => s.key === (progress?.status || backup.status))
                  const isCompleted = index < currentStageIndex
                  const isActive = index === currentStageIndex
                  return (
                    <div key={stage.key} className="flex items-center justify-between p-3 bg-surface-container-lowest rounded-lg border border-outline-variant">
                      <div className="flex items-center gap-3">
                        {isCompleted ? <span className="material-symbols-outlined text-green-500">check_circle</span> :
                         isActive ? <svg className="spinner" viewBox="0 0 50 50" style={{ width: 20, height: 20 }}><circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" /></svg> :
                         <span className="material-symbols-outlined text-on-surface-variant">radio_button_unchecked</span>}
                        <span className={`text-sm ${isCompleted || isActive ? 'text-on-surface' : 'text-on-surface-variant'}`}>{stage.label}</span>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded ${isCompleted ? 'bg-green-500/10 text-green-500' : isActive ? 'bg-primary/10 text-primary' : 'bg-surface-container-highest text-on-surface-variant'}`}>
                        {isCompleted ? 'Completed' : isActive ? 'In Progress' : 'Pending'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant text-xs flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[14px]">info</span>
                Your data is encrypted using AES-256 before transit.
              </span>
              <button onClick={handleCancel} className="bg-[#ef4444] text-white px-4 py-2 rounded-lg font-label-md flex items-center gap-2 active:scale-95 transition-all">
                <span className="material-symbols-outlined text-[18px]">cancel</span> Cancel Backup
              </button>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  // Completed / Failed state
  return (
    <DashboardLayout title={backup.status === 'completed' ? 'Backup Successful' : 'Backup Failed'}>
      <div className="max-w-3xl">
        <button onClick={() => navigate('/backups')} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface mb-6 transition-colors">
          <span className="material-symbols-outlined">arrow_back</span> Back to backups
        </button>

        {/* Result Header */}
        <div className="text-center mb-8">
          <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${backup.status === 'completed' ? 'bg-green-500/10' : 'bg-[#ef4444]/10'}`}>
            <span className={`material-symbols-outlined !text-4xl ${backup.status === 'completed' ? 'text-green-500' : 'text-[#ef4444]'}`}>
              {backup.status === 'completed' ? 'check_circle' : 'error'}
            </span>
          </div>
          <h1 className={`font-headline-lg text-headline-lg mb-2 ${backup.status === 'completed' ? 'text-on-surface' : 'text-[#ef4444]'}`}>
            {backup.status === 'completed' ? 'Backup Successful' : 'Backup Failed'}
          </h1>
          <p className="text-on-surface-variant max-w-md mx-auto">
            {backup.status === 'completed' ? 'The database has been securely archived.' : backup.errorMessage || 'An error occurred during backup.'}
          </p>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
            <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest mb-3">Session Identity</h3>
            <div className="space-y-2.5">
              <div className="flex justify-between"><span className="text-on-surface-variant text-sm">Database</span><span className="text-on-surface text-sm font-medium">{backup.connectionName}</span></div>
              <div className="flex justify-between"><span className="text-on-surface-variant text-sm">Type</span><span className="text-on-surface text-sm capitalize">{backup.connectionType}</span></div>
              <div className="flex justify-between"><span className="text-on-surface-variant text-sm">Backup Type</span><span className="text-on-surface text-sm capitalize">{backup.type}</span></div>
            </div>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
            <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest mb-3">Execution Metrics</h3>
            <div className="space-y-2.5">
              <div className="flex justify-between"><span className="text-on-surface-variant text-sm">Started</span><span className="text-on-surface text-sm">{formatTimestamp(backup.startedAt)}</span></div>
              <div className="flex justify-between"><span className="text-on-surface-variant text-sm">Completed</span><span className="text-on-surface text-sm">{formatTimestamp(backup.completedAt)}</span></div>
              <div className="flex justify-between"><span className="text-on-surface-variant text-sm">Duration</span><span className="text-primary text-sm font-medium">{formatDuration(backup.durationMs)}</span></div>
            </div>
          </div>
        </div>

        {/* File Metadata */}
        {backup.status === 'completed' && backup.filename && (
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 mb-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="material-symbols-outlined text-primary text-[20px]">description</span>
              <h3 className="font-label-md text-label-md text-on-surface-variant">File Metadata</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                <span className="block text-on-surface-variant text-xs">Filename</span>
                <span className="block text-on-surface text-sm font-mono mt-1">{backup.filename}</span>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
                <span className="block text-on-surface-variant text-xs">Size</span>
                <span className="block text-on-surface text-sm mt-1">{formatFileSize(backup.fileSize)}</span>
                {backup.compressedSize && <span className="block text-primary text-xs mt-0.5">→ {formatFileSize(backup.compressedSize)} compressed</span>}
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3">
          {backup.status === 'failed' && (
            <button onClick={handleRetry} className="bg-primary text-on-primary px-5 py-2.5 rounded-lg font-label-md flex items-center gap-2 active:scale-95 transition-all">
              <span className="material-symbols-outlined text-[18px]">refresh</span> Retry Backup
            </button>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
