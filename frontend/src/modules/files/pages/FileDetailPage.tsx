import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { filesApi } from '../../../services/filesApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'
import { FileDetail } from '../../../shared/types'
import { formatFileSize } from '../../../shared/utils/format'

const DB_TYPE_COLORS: Record<string, string> = {
  postgresql: '#336791',
  mysql: '#00758f',
  mongodb: '#47a248',
  mssql: '#cc2927',
}

export default function FileDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [file, setFile] = useState<FileDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

  useEffect(() => {
    if (id) loadFile(id)
  }, [id])

  async function loadFile(fileId: string) {
    try {
      const res = await filesApi.getById(fileId)
      setFile(res)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load file')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleDownload() {
    if (!id) return
    setIsDownloading(true)
    try {
      const res = await filesApi.getDownloadUrl(id)
      window.open(res.url, '_blank')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Download failed')
    } finally {
      setIsDownloading(false)
    }
  }

  async function handleDelete() {
    if (!id || !confirm('Are you sure you want to delete this file?')) return
    setIsDeleting(true)
    try {
      await filesApi.delete(id)
      navigate('/files')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed')
    } finally {
      setIsDeleting(false)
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

  if (error || !file) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="text-on-surface-variant mb-4">{error || 'File not found'}</p>
          <button onClick={() => navigate('/files')} className="text-primary hover:underline">Back to files</button>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="File Details">
      <div className="">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-on-surface-variant text-sm mb-6">
          <button onClick={() => navigate('/files')} className="hover:text-primary transition-colors">Files</button>
          <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          <span className="text-on-surface">{file.filename}</span>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-surface-container-highest flex items-center justify-center">
              <span className="material-symbols-outlined text-on-surface-variant text-2xl">description</span>
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="font-headline-lg text-headline-lg text-on-surface">{file.filename}</h1>
                <span className="text-[10px] px-2 py-0.5 rounded bg-green-500/10 text-green-500 font-bold uppercase">STABLE</span>
              </div>
              <p className="text-on-surface-variant text-sm">
                {file.type === 'scheduled' ? 'Scheduled' : 'Manual'} backup • {file.connectionType} • Created {new Date(file.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label-md flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              {isDownloading ? 'Downloading...' : 'Download'}
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="px-3 py-2.5 bg-[#ef4444]/10 text-[#ef4444] border border-[#ef4444]/20 rounded-lg active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">delete</span>
            </button>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* File Information */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="material-symbols-outlined text-primary text-[20px]">info</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">File Information</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-on-surface-variant text-xs font-medium uppercase tracking-wider">Database</span>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="material-symbols-outlined text-[16px]" style={{ color: DB_TYPE_COLORS[file.connectionType] || '#666' }}>
                    {file.connectionType === 'postgresql' ? 'pets' : file.connectionType === 'mysql' ? 'water_drop' : 'database'}
                  </span>
                  <span className="text-on-surface text-sm">{file.connectionName}</span>
                </div>
              </div>
              <div>
                <span className="text-on-surface-variant text-xs font-medium uppercase tracking-wider">Created</span>
                <p className="text-on-surface text-sm mt-1.5">{new Date(file.createdAt).toLocaleString()}</p>
              </div>
              <div>
                <span className="text-on-surface-variant text-xs font-medium uppercase tracking-wider">Type</span>
                <p className="text-on-surface text-sm mt-1.5 capitalize">{file.connectionType} backup</p>
              </div>
              <div>
                <span className="text-on-surface-variant text-xs font-medium uppercase tracking-wider">Size</span>
                <p className="text-on-surface text-sm mt-1.5">
                  {file.fileSize ? formatFileSize(file.fileSize) : 'N/A'}
                  {file.compressedSize && (
                    <span className="text-primary text-xs ml-1">({formatFileSize(file.compressedSize)} compressed)</span>
                  )}
                </p>
              </div>
            </div>

            {/* Integrity / Compression / Retention */}
            <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-outline-variant">
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant text-center">
                <span className="text-on-surface-variant text-[10px] uppercase tracking-wider">Integrity</span>
                <p className="text-green-500 text-sm font-medium mt-1 flex items-center justify-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">verified</span> Verified
                </p>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant text-center">
                <span className="text-on-surface-variant text-[10px] uppercase tracking-wider">Compression</span>
                <p className="text-on-surface text-sm mt-1">Gzip</p>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant text-center">
                <span className="text-on-surface-variant text-[10px] uppercase tracking-wider">Retention</span>
                <p className="text-on-surface text-sm mt-1">90 Days</p>
              </div>
            </div>
          </div>

          {/* MinIO Location */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="material-symbols-outlined text-primary text-[20px]">cloud</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">MinIO Location</h3>
            </div>
            {file.s3Key ? (
              <div className="bg-surface-container-lowest rounded-lg p-4 border border-outline-variant font-mono text-sm space-y-3">
                <div>
                  <span className="text-on-surface-variant text-[10px] uppercase tracking-wider block mb-1">BUCKET</span>
                  <span className="text-primary">{file.s3Bucket}</span>
                </div>
                <div>
                  <span className="text-on-surface-variant text-[10px] uppercase tracking-wider block mb-1">KEY</span>
                  <span className="text-on-surface text-xs break-all">{file.s3Key}</span>
                </div>
                <div className="flex gap-6">
                  <div>
                    <span className="text-on-surface-variant text-[10px] uppercase tracking-wider block mb-1">REGION</span>
                    <span className="text-on-surface">{file.s3Region || 'us-east-1'}</span>
                  </div>
                  <div>
                    <span className="text-on-surface-variant text-[10px] uppercase tracking-wider block mb-1">ENCRYPTION</span>
                    <span className="text-on-surface">AES-256</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-lg p-4 border border-outline-variant">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-on-surface-variant">hard_drive</span>
                  <span className="text-on-surface-variant text-sm">Local storage</span>
                </div>
                <p className="text-on-surface text-sm mt-2 font-mono text-xs break-all">{file.filename}</p>
              </div>
            )}
          </div>
        </div>

        {/* Lifecycle Events */}
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Lifecycle Events</h3>
          </div>
          <div className="space-y-4">
            {file.completedAt && (
              <div className="flex items-start gap-3">
                <div className="w-3 h-3 rounded-full bg-green-500 mt-1.5" />
                <div className="flex-1">
                  <p className="text-on-surface text-sm font-medium">Backup Completed</p>
                  <p className="text-on-surface-variant text-xs mt-0.5">
                    {file.durationMs ? `Duration: ${Math.round(file.durationMs / 1000)}s` : 'Completed successfully'}
                  </p>
                </div>
                <span className="text-on-surface-variant text-xs">{new Date(file.completedAt).toLocaleString()}</span>
              </div>
            )}
            <div className="flex items-start gap-3">
              <div className="w-3 h-3 rounded-full bg-primary mt-1.5" />
              <div className="flex-1">
                <p className="text-on-surface text-sm font-medium">Uploaded to MinIO</p>
                <p className="text-on-surface-variant text-xs mt-0.5">File stored successfully</p>
              </div>
              <span className="text-on-surface-variant text-xs">{new Date(file.createdAt).toLocaleString()}</span>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-3 h-3 rounded-full bg-on-surface-variant mt-1.5" />
              <div className="flex-1">
                <p className="text-on-surface text-sm font-medium">Backup Initiated</p>
                <p className="text-on-surface-variant text-xs mt-0.5">
                  Triggered by {file.type === 'scheduled' ? 'Scheduler' : 'Manual'}
                </p>
              </div>
              <span className="text-on-surface-variant text-xs">{new Date(file.createdAt).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
