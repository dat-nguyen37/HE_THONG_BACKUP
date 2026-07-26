import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { connectionsApi, CreateConnectionDTO, DatabaseType } from '../services/connectionsApi'
import { ApiError } from '../services/api'
import DashboardLayout from '../components/DashboardLayout'

const DB_TYPES: { value: DatabaseType; label: string; defaultPort: number }[] = [
  { value: 'postgresql', label: 'PostgreSQL', defaultPort: 5432 },
  { value: 'mysql', label: 'MySQL', defaultPort: 3306 },
  { value: 'mongodb', label: 'MongoDB', defaultPort: 27017 },
  { value: 'mssql', label: 'MS SQL Server', defaultPort: 1433 },
]

export default function AddConnectionPage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const [form, setForm] = useState<CreateConnectionDTO>({
    name: '',
    type: 'postgresql',
    host: 'localhost',
    port: 5432,
    username: '',
    password: '',
    databaseName: '',
  })

  function handleTypeChange(type: DatabaseType) {
    const dbType = DB_TYPES.find((d) => d.value === type)
    setForm((prev) => ({ ...prev, type, port: dbType?.defaultPort || 5432 }))
  }

  async function handleTest() {
    setIsTesting(true)
    setTestResult(null)
    try {
      const res = await connectionsApi.testNew(form)
      setTestResult(res)
    } catch (err) {
      setTestResult({ success: false, message: err instanceof ApiError ? err.message : 'Test failed' })
    } finally {
      setIsTesting(false)
    }
  }

  async function handleSubmit() {
    setIsSubmitting(true)
    setError(null)
    try {
      await connectionsApi.create(form)
      navigate('/connections')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create connection')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <DashboardLayout title="Add Database Connection">
      <div className="max-w-2xl">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
          <div className="flex flex-col gap-5">
            {/* Connection Name */}
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">Connection Name</label>
              <input
                type="text"
                placeholder="e.g., Production Database"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
              />
            </div>

            {/* Database Type */}
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">Database Type</label>
              <div className="relative">
                <select
                  value={form.type}
                  onChange={(e) => handleTypeChange(e.target.value as DatabaseType)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all appearance-none"
                >
                  {DB_TYPES.map((db) => (
                    <option key={db.value} value={db.value}>{db.label}</option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">expand_more</span>
              </div>
            </div>

            {/* Host + Port */}
            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-8 flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Host</label>
                <input
                  type="text"
                  placeholder="localhost"
                  value={form.host}
                  onChange={(e) => setForm({ ...form, host: e.target.value })}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
                />
              </div>
              <div className="col-span-4 flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant">Port</label>
                <input
                  type="number"
                  value={form.port}
                  onChange={(e) => setForm({ ...form, port: parseInt(e.target.value) || 5432 })}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
                />
              </div>
            </div>

            {/* Username */}
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">Username</label>
              <input
                type="text"
                placeholder="admin"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 pr-12 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
            </div>

            {/* Database Name */}
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-on-surface-variant">Database Name</label>
              <input
                type="text"
                placeholder="main_db"
                value={form.databaseName}
                onChange={(e) => setForm({ ...form, databaseName: e.target.value })}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
              />
            </div>
          </div>

          {/* Test Connection */}
          <button
            onClick={handleTest}
            disabled={isTesting || !form.host || !form.username || !form.password || !form.databaseName}
            className="w-full mt-6 py-3 bg-surface-container border border-outline-variant text-on-surface rounded-lg font-headline-sm flex items-center justify-center gap-2 hover:bg-surface-container-high active:scale-[0.99] transition-all disabled:opacity-50"
          >
            {isTesting ? (
              <>
                <svg className="spinner" viewBox="0 0 50 50" style={{ width: 18, height: 18 }}>
                  <circle className="path" cx="25" cy="25" fill="none" r="20" stroke-width="5" />
                </svg>
                Testing...
              </>
            ) : testResult ? (
              <>
                <span className={`material-symbols-outlined ${testResult.success ? 'text-green-500' : 'text-[#ef4444]'}`}>
                  {testResult.success ? 'check_circle' : 'error'}
                </span>
                {testResult.message}
              </>
            ) : (
              <>
                <span className="material-symbols-outlined">power</span>
                Test Connection
              </>
            )}
          </button>

          {/* Security Notice */}
          <div className="mt-4 p-4 rounded-lg border border-outline-variant bg-surface-container-lowest text-center">
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest">Secure Tunneling Active</p>
            <p className="text-on-surface-variant text-xs mt-1">End-to-end encryption enabled for all links</p>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-6">
          <Link
            to="/connections"
            className="px-6 py-2.5 text-on-surface-variant hover:text-on-surface font-headline-sm transition-colors active:scale-95"
          >
            Cancel
          </Link>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !form.name || !form.host || !form.username || !form.password || !form.databaseName}
            className="px-8 py-2.5 bg-primary text-on-primary rounded-lg font-headline-sm shadow-lg shadow-primary/20 hover:brightness-110 active:scale-95 transition-all disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : 'Save Connection'}
          </button>
        </div>
      </div>
    </DashboardLayout>
  )
}
