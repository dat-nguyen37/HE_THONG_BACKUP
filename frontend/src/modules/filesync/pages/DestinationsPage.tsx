import { useState, useEffect } from 'react'
import { filesyncApi, Destination, DestinationType, ConflictStrategy, SyncRule, TestConnectionResult, SyncResult } from '../../../services/filesyncApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'

export default function DestinationsPage() {
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingDest, setEditingDest] = useState<Destination | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestConnectionResult | null>(null)

  // Rules state
  const [selectedDest, setSelectedDest] = useState<Destination | null>(null)
  const [rules, setRules] = useState<SyncRule[]>([])
  const [showRules, setShowRules] = useState(false)
  const [showRuleForm, setShowRuleForm] = useState(false)
  const [editingRule, setEditingRule] = useState<SyncRule | null>(null)
  const [ruleForm, setRuleForm] = useState({
    name: '',
    file_pattern: '*',
    sub_directory: '',
    priority: 0,
  })

  // Sync state
  const [syncing, setSyncing] = useState<string | null>(null)
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null)

  // Form state
  const [form, setForm] = useState({
    name: '',
    type: 'sftp' as DestinationType,
    host: '',
    port: 22,
    username: '',
    password: '',
    private_key: '',
    base_path: '/upload',
    conflict_strategy: 'skip' as ConflictStrategy,
  })

  useEffect(() => {
    loadDestinations()
  }, [])

  async function loadDestinations() {
    setIsLoading(true)
    try {
      const data = await filesyncApi.getDestinations()
      setDestinations(data)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  function openCreateForm() {
    setEditingDest(null)
    setForm({
      name: '',
      type: 'sftp',
      host: '',
      port: 22,
      username: '',
      password: '',
      private_key: '',
      base_path: '/upload',
      conflict_strategy: 'skip',
    })
    setTestResult(null)
    setShowForm(true)
  }

  function openEditForm(dest: Destination) {
    setEditingDest(dest)
    setForm({
      name: dest.name,
      type: dest.type,
      host: dest.host,
      port: dest.port,
      username: dest.username,
      password: '',
      private_key: '',
      base_path: dest.base_path,
      conflict_strategy: dest.conflict_strategy,
    })
    setTestResult(null)
    setShowForm(true)
  }

  async function handleTestConnection() {
    setIsTesting(true)
    setTestResult(null)
    try {
      const result = await filesyncApi.testDestinationConnection(form)
      setTestResult(result)
    } catch (err) {
      if (err instanceof ApiError) setTestResult({ success: false, latency_ms: 0, message: err.message })
    } finally {
      setIsTesting(false)
    }
  }

  async function handleCreate() {
    try {
      await filesyncApi.createDestination(form)
      setShowForm(false)
      loadDestinations()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleUpdate() {
    if (!editingDest) return
    try {
      await filesyncApi.updateDestination(editingDest.id, form)
      setShowForm(false)
      setEditingDest(null)
      loadDestinations()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this destination and all its rules?')) return
    try {
      await filesyncApi.deleteDestination(id)
      loadDestinations()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleSync(destId: string) {
    setSyncing(destId)
    setSyncResult(null)
    try {
      const result = await filesyncApi.syncDestination(destId)
      setSyncResult(result)
      loadDestinations() // Refresh to update last_synced_at
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setSyncing(null)
    }
  }

  async function openRules(dest: Destination) {
    setSelectedDest(dest)
    try {
      const data = await filesyncApi.getRules(dest.id)
      setRules(data)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
    setShowRules(true)
  }

  async function handleCreateRule() {
    if (!selectedDest) return
    try {
      await filesyncApi.createRule(selectedDest.id, ruleForm)
      setShowRuleForm(false)
      setRuleForm({ name: '', file_pattern: '*', sub_directory: '', priority: 0 })
      const data = await filesyncApi.getRules(selectedDest.id)
      setRules(data)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleDeleteRule(id: string) {
    if (!confirm('Delete this rule?')) return
    try {
      await filesyncApi.deleteRule(id)
      if (selectedDest) {
        const data = await filesyncApi.getRules(selectedDest.id)
        setRules(data)
      }
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  function getConflictLabel(strategy: ConflictStrategy) {
    switch (strategy) {
      case 'overwrite': return 'Overwrite'
      case 'skip': return 'Skip'
      case 'rename': return 'Rename'
      default: return strategy
    }
  }

  return (
    <DashboardLayout title="Destinations">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-on-surface text-lg font-semibold">Destinations</h2>
            <p className="text-on-surface-variant text-sm">Manage target servers for file sync</p>
          </div>
          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Add Destination
          </button>
        </div>

        {/* Sync Result */}
        {syncResult && (
          <div className={`p-4 rounded-lg border ${
            syncResult.status === 'completed' ? 'bg-green-500/10 border-green-500/20 text-green-500' :
            syncResult.status === 'failed' ? 'bg-red-500/10 border-red-500/20 text-red-500' :
            'bg-yellow-500/10 border-yellow-500/20 text-yellow-500'
          }`}>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">
                {syncResult.status === 'completed' ? 'check_circle' : syncResult.status === 'failed' ? 'error' : 'warning'}
              </span>
              <span className="font-medium">Sync {syncResult.status}</span>
            </div>
            <p className="mt-1 text-sm">
              {syncResult.successFiles}/{syncResult.totalFiles} files synced
              {syncResult.failedFiles > 0 && ` (${syncResult.failedFiles} failed)`}
            </p>
            {syncResult.errors.length > 0 && (
              <div className="mt-2 text-sm space-y-1">
                {syncResult.errors.map((err, i) => (
                  <div key={i}>• {err}</div>
                ))}
              </div>
            )}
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
        ) : destinations.length === 0 ? (
          /* Empty state */
          <div className="text-center py-12">
            <span className="material-symbols-outlined text-[48px] text-on-surface-variant">inventory_2</span>
            <h3 className="mt-4 text-on-surface font-medium">No destinations configured</h3>
            <p className="mt-2 text-on-surface-variant text-sm">Add a destination to start syncing files</p>
            <button
              onClick={openCreateForm}
              className="mt-4 px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
            >
              Add Destination
            </button>
          </div>
        ) : (
          /* Destination list */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {destinations.map((dest) => (
              <div
                key={dest.id}
                className="bg-surface-container rounded-xl border border-outline-variant p-4 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-purple-500">
                      <span className="material-symbols-outlined text-white text-[20px]">dns</span>
                    </div>
                    <div>
                      <h3 className="text-on-surface font-medium">{dest.name}</h3>
                      <p className="text-on-surface-variant text-sm uppercase">{dest.type}</p>
                    </div>
                  </div>
                  <div className={`w-2 h-2 rounded-full ${dest.is_active ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                </div>

                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Host</span>
                    <span className="text-on-surface">{dest.host}:{dest.port}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Base Path</span>
                    <span className="text-on-surface font-mono text-xs">{dest.base_path}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Conflict</span>
                    <span className="text-on-surface">{getConflictLabel(dest.conflict_strategy)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Last Sync</span>
                    <span className="text-on-surface">
                      {dest.last_synced_at ? new Date(dest.last_synced_at).toLocaleDateString() : 'Never'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => handleSync(dest.id)}
                    disabled={syncing === dest.id}
                    className="flex-1 px-3 py-2 text-sm bg-primary/10 text-primary rounded-lg hover:bg-primary/20 disabled:opacity-50"
                  >
                    {syncing === dest.id ? 'Syncing...' : 'Sync Now'}
                  </button>
                  <button
                    onClick={() => openRules(dest)}
                    className="px-3 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80"
                  >
                    Rules
                  </button>
                  <button
                    onClick={() => openEditForm(dest)}
                    className="px-3 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(dest.id)}
                    className="px-3 py-2 text-sm bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Destination Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-surface-container rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h3 className="text-on-surface text-lg font-semibold mb-4">
                  {editingDest ? 'Edit Destination' : 'Add Destination'}
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Name</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                      placeholder="Production Server"
                    />
                  </div>

                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Type</label>
                    <select
                      value={form.type}
                      onChange={(e) => {
                        const type = e.target.value as DestinationType
                        setForm({ ...form, type, port: type === 'sftp' ? 22 : 21 })
                      }}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="sftp">SFTP</option>
                      <option value="ftp">FTP</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-on-surface-variant text-sm mb-1">Host</label>
                      <input
                        type="text"
                        value={form.host}
                        onChange={(e) => setForm({ ...form, host: e.target.value })}
                        className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-on-surface-variant text-sm mb-1">Port</label>
                      <input
                        type="number"
                        value={form.port}
                        onChange={(e) => setForm({ ...form, port: parseInt(e.target.value) || 22 })}
                        className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Username</label>
                    <input
                      type="text"
                      value={form.username}
                      onChange={(e) => setForm({ ...form, username: e.target.value })}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Password</label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                      placeholder={editingDest ? 'Leave empty to keep current' : ''}
                    />
                  </div>

                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Base Path</label>
                    <input
                      type="text"
                      value={form.base_path}
                      onChange={(e) => setForm({ ...form, base_path: e.target.value })}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface font-mono text-sm focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-on-surface-variant text-sm mb-1">Conflict Strategy</label>
                    <select
                      value={form.conflict_strategy}
                      onChange={(e) => setForm({ ...form, conflict_strategy: e.target.value as ConflictStrategy })}
                      className="w-full px-3 py-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="skip">Skip (don't overwrite)</option>
                      <option value="overwrite">Overwrite</option>
                      <option value="rename">Rename (add timestamp)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleTestConnection}
                      disabled={isTesting}
                      className="px-4 py-2 text-sm bg-surface-container-high text-on-surface rounded-lg hover:opacity-80 disabled:opacity-50"
                    >
                      {isTesting ? 'Testing...' : 'Test Connection'}
                    </button>
                    {testResult && (
                      <span className={`text-sm ${testResult.success ? 'text-green-500' : 'text-red-500'}`}>
                        {testResult.message}
                      </span>
                    )}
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
                    onClick={editingDest ? handleUpdate : handleCreate}
                    className="px-4 py-2 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90"
                  >
                    {editingDest ? 'Update' : 'Create'}
                  </button>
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
                  <h3 className="text-on-surface text-lg font-semibold">
                    Rules for {selectedDest.name}
                  </h3>
                  <button
                    onClick={() => setShowRules(false)}
                    className="text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                {/* Add Rule Form */}
                {showRuleForm ? (
                  <div className="bg-surface-container-high rounded-lg p-4 mb-4">
                    <h4 className="text-on-surface font-medium mb-3">Add Rule</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">Name</label>
                        <input
                          type="text"
                          value={ruleForm.name}
                          onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                          className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:border-primary"
                          placeholder="PDF Files"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">File Pattern</label>
                        <input
                          type="text"
                          value={ruleForm.file_pattern}
                          onChange={(e) => setRuleForm({ ...ruleForm, file_pattern: e.target.value })}
                          className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg text-on-surface font-mono text-sm focus:outline-none focus:border-primary"
                          placeholder="*.pdf"
                        />
                      </div>
                      <div>
                        <label className="block text-on-surface-variant text-sm mb-1">Sub Directory (optional)</label>
                        <input
                          type="text"
                          value={ruleForm.sub_directory}
                          onChange={(e) => setRuleForm({ ...ruleForm, sub_directory: e.target.value })}
                          className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg text-on-surface font-mono text-sm focus:outline-none focus:border-primary"
                          placeholder="{source_name}/{yyyy}/{mm}/{dd}"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={handleCreateRule}
                          className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90"
                        >
                          Add
                        </button>
                        <button
                          onClick={() => setShowRuleForm(false)}
                          className="px-4 py-2 text-on-surface-variant hover:text-on-surface text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowRuleForm(true)}
                    className="w-full p-3 border-2 border-dashed border-outline-variant rounded-lg text-on-surface-variant hover:border-primary hover:text-primary transition-colors mb-4"
                  >
                    + Add Rule
                  </button>
                )}

                {/* Rules list */}
                {rules.length === 0 ? (
                  <div className="text-center py-8 text-on-surface-variant">
                    No rules configured. Add a rule to filter which files to sync.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {rules.map((rule) => (
                      <div
                        key={rule.id}
                        className="flex items-center justify-between p-3 bg-surface-container-high rounded-lg"
                      >
                        <div>
                          <div className="text-on-surface font-medium">{rule.name}</div>
                          <div className="text-on-surface-variant text-sm font-mono">{rule.file_pattern}</div>
                          {rule.sub_directory && (
                            <div className="text-on-surface-variant text-xs mt-1">
                              → {rule.sub_directory}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteRule(rule.id)}
                          className="text-red-500 hover:text-red-600"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
