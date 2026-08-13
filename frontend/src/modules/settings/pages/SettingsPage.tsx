import { useState, useEffect } from 'react'
import {
  settingsApi,
} from '../../../services/settingsApi'
import { twoFactorApi } from '../../../services/twoFactorApi'
import { ApiError } from '../../../services/api'
import DashboardLayout from '../../../shared/components/DashboardLayout'
import TwoFactorSetup from '../../auth/components/TwoFactorSetup'
import {
  EmailConfig,
  EmailRecipient,
  NotificationPreference,
  TwoFactorStatus,
} from '../../../shared/types'

type TabType = 'smtp' | 'recipients' | 'notifications' | 'security'

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('smtp')
  const [, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Email Config state
  const [emailConfig, setEmailConfig] = useState<EmailConfig | null>(null)
  const [smtpForm, setSmtpForm] = useState({
    smtpHost: '',
    smtpPort: 587,
    smtpSecure: false,
    smtpUser: '',
    smtpPassword: '',
    smtpFromEmail: '',
    smtpFromName: 'WebBackupManager',
  })
  const [isSavingSmtp, setIsSavingSmtp] = useState(false)
  const [isTestingEmail, setIsTestingEmail] = useState(false)
  const [testEmail, setTestEmail] = useState('')

  // Recipients state
  const [recipients, setRecipients] = useState<EmailRecipient[]>([])
  const [showRecipientModal, setShowRecipientModal] = useState(false)
  const [editingRecipient, setEditingRecipient] = useState<EmailRecipient | null>(null)
  const [recipientForm, setRecipientForm] = useState({
    email: '',
    name: '',
    notifyOnBackupSuccess: true,
    notifyOnBackupFailure: true,
    notifyOnRestoreSuccess: true,
    notifyOnRestoreFailure: true,
  })
  const [isSavingRecipient, setIsSavingRecipient] = useState(false)

  // Notification Preferences state
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreference | null>(null)
  const [isSavingPrefs, setIsSavingPrefs] = useState(false)

  // 2FA state
  const [twoFactorStatus, setTwoFactorStatus] = useState<TwoFactorStatus | null>(null)
  const [showTwoFactorSetup, setShowTwoFactorSetup] = useState(false)
  const [showTwoFactorDisable, setShowTwoFactorDisable] = useState(false)
  const [disablePassword, setDisablePassword] = useState('')
  const [disableCode, setDisableCode] = useState('')
  const [isDisabling2fa, setIsDisabling2fa] = useState(false)
  const [isRegeneratingCodes, setIsRegeneratingCodes] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setIsLoading(true)
      setError(null)
      const [config, recips, prefs, twoFaStatus] = await Promise.all([
        settingsApi.getEmailConfig(),
        settingsApi.getRecipients(),
        settingsApi.getNotificationPreferences(),
        twoFactorApi.getStatus(),
      ])
      setEmailConfig(config)
      setTwoFactorStatus(twoFaStatus)
      if (config) {
        setSmtpForm({
          smtpHost: config.smtpHost,
          smtpPort: config.smtpPort,
          smtpSecure: config.smtpSecure,
          smtpUser: config.smtpUser,
          smtpPassword: '',
          smtpFromEmail: config.smtpFromEmail,
          smtpFromName: config.smtpFromName,
        })
      }
      setRecipients(recips)
      setNotifPrefs(prefs)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  // ============================================
  // SMTP Handlers
  // ============================================

  async function handleSaveSmtp() {
    try {
      setIsSavingSmtp(true)
      setError(null)
      setSuccess(null)
      await settingsApi.updateEmailConfig(smtpForm)
      setSuccess('SMTP configuration saved successfully')
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsSavingSmtp(false)
    }
  }

  async function handleTestEmail() {
    if (!testEmail) {
      setError('Please enter an email address to test')
      return
    }
    try {
      setIsTestingEmail(true)
      setError(null)
      setSuccess(null)
      const result = await settingsApi.testEmail(testEmail)
      if (result.success) {
        setSuccess('Test email sent successfully!')
      } else {
        setError(result.message)
      }
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsTestingEmail(false)
    }
  }

  // ============================================
  // Recipient Handlers
  // ============================================

  function openAddRecipient() {
    setEditingRecipient(null)
    setRecipientForm({
      email: '',
      name: '',
      notifyOnBackupSuccess: true,
      notifyOnBackupFailure: true,
      notifyOnRestoreSuccess: true,
      notifyOnRestoreFailure: true,
    })
    setShowRecipientModal(true)
  }

  function openEditRecipient(recipient: EmailRecipient) {
    setEditingRecipient(recipient)
    setRecipientForm({
      email: recipient.email,
      name: recipient.name || '',
      notifyOnBackupSuccess: recipient.notifyOnBackupSuccess,
      notifyOnBackupFailure: recipient.notifyOnBackupFailure,
      notifyOnRestoreSuccess: recipient.notifyOnRestoreSuccess,
      notifyOnRestoreFailure: recipient.notifyOnRestoreFailure,
    })
    setShowRecipientModal(true)
  }

  async function handleSaveRecipient() {
    try {
      setIsSavingRecipient(true)
      setError(null)
      setSuccess(null)
      if (editingRecipient) {
        await settingsApi.updateRecipient(editingRecipient.id, recipientForm)
        setSuccess('Recipient updated successfully')
      } else {
        await settingsApi.createRecipient(recipientForm)
        setSuccess('Recipient added successfully')
      }
      setShowRecipientModal(false)
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsSavingRecipient(false)
    }
  }

  async function handleToggleRecipient(id: string) {
    try {
      setError(null)
      await settingsApi.toggleRecipient(id)
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  async function handleDeleteRecipient(id: string) {
    if (!confirm('Are you sure you want to delete this recipient?')) return
    try {
      setError(null)
      await settingsApi.deleteRecipient(id)
      setSuccess('Recipient deleted successfully')
      await loadData()
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    }
  }

  // ============================================
  // Notification Preferences Handlers
  // ============================================

  async function handleSaveNotifPrefs() {
    if (!notifPrefs) return
    try {
      setIsSavingPrefs(true)
      setError(null)
      setSuccess(null)
      await settingsApi.updateNotificationPreferences(notifPrefs)
      setSuccess('Notification preferences saved')
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsSavingPrefs(false)
    }
  }

  // ============================================
  // 2FA Handlers
  // ============================================

  async function handleTwoFactorSetupSuccess() {
    setShowTwoFactorSetup(false)
    // Reload 2FA status
    const status = await twoFactorApi.getStatus()
    setTwoFactorStatus(status)
    setSuccess('2FA enabled successfully')
  }

  async function handleDisable2FA() {
    if (!disablePassword || !disableCode) return
    setIsDisabling2fa(true)
    setError(null)
    try {
      await twoFactorApi.disable(disablePassword, disableCode)
      setShowTwoFactorDisable(false)
      setDisablePassword('')
      setDisableCode('')
      // Reload 2FA status
      const status = await twoFactorApi.getStatus()
      setTwoFactorStatus(status)
      setSuccess('2FA disabled successfully')
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsDisabling2fa(false)
    }
  }

  async function handleRegenerateBackupCodes() {
    setIsRegeneratingCodes(true)
    setError(null)
    try {
      const result = await twoFactorApi.regenerateBackupCodes()
      // Show backup codes in an alert or modal
      alert('New backup codes:\n' + result.backupCodes.join('\n'))
      setSuccess('Backup codes regenerated')
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
    } finally {
      setIsRegeneratingCodes(false)
    }
  }

  return (
    <DashboardLayout title="Settings">
      <div className="">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Settings</h1>
          <p className="text-gray-400 mt-1">
            Manage your application settings
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-4 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400">
            {success}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-800/50 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab("smtp")}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "smtp"
                ? "bg-blue-600 text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            📧 SMTP Config
          </button>
          <button
            onClick={() => setActiveTab("recipients")}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "recipients"
                ? "bg-blue-600 text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            👥 Recipients ({recipients.length})
          </button>
          <button
            onClick={() => setActiveTab("notifications")}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "notifications"
                ? "bg-blue-600 text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            🔔 Notifications
          </button>
          <button
            onClick={() => setActiveTab("security")}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "security"
                ? "bg-blue-600 text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            🔒 Security
          </button>
        </div>

        {/* Tab Content */}
        <div className="bg-gray-800/50 rounded-lg p-6">
          {/* SMTP Config Tab */}
          {activeTab === "smtp" && (
            <div>
              <h2 className="text-lg font-semibold text-white mb-4">
                SMTP Configuration
              </h2>
              <p className="text-gray-400 text-sm mb-6">
                Configure the email server used to send notifications
              </p>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      SMTP Host
                    </label>
                    <input
                      type="text"
                      value={smtpForm.smtpHost}
                      onChange={(e) =>
                        setSmtpForm({ ...smtpForm, smtpHost: e.target.value })
                      }
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="smtp.gmail.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      SMTP Port
                    </label>
                    <input
                      type="number"
                      value={smtpForm.smtpPort}
                      onChange={(e) => {
                        const port = parseInt(e.target.value) || 587;
                        setSmtpForm({
                          ...smtpForm,
                          smtpPort: port,
                          smtpSecure: port === 465,
                        });
                      }}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="smtpSecure"
                    checked={smtpForm.smtpSecure}
                    onChange={(e) =>
                      setSmtpForm({
                        ...smtpForm,
                        smtpSecure: e.target.checked,
                        smtpPort: e.target.checked ? 465 : 587,
                      })
                    }
                    className="w-4 h-4 rounded border-gray-600 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="smtpSecure" className="text-sm text-gray-300">
                    Use SSL/TLS (port 465)
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={smtpForm.smtpUser}
                    onChange={(e) =>
                      setSmtpForm({ ...smtpForm, smtpUser: e.target.value })
                    }
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="your-email@gmail.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Password{" "}
                    {emailConfig && (
                      <span className="text-gray-500 font-normal">
                        (leave empty to keep current)
                      </span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={smtpForm.smtpPassword}
                    onChange={(e) =>
                      setSmtpForm({ ...smtpForm, smtpPassword: e.target.value })
                    }
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={emailConfig ? "••••••••" : "Enter password"}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      From Email
                    </label>
                    <input
                      type="email"
                      value={smtpForm.smtpFromEmail}
                      onChange={(e) =>
                        setSmtpForm({
                          ...smtpForm,
                          smtpFromEmail: e.target.value,
                        })
                      }
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="noreply@yourdomain.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      From Name
                    </label>
                    <input
                      type="text"
                      value={smtpForm.smtpFromName}
                      onChange={(e) =>
                        setSmtpForm({
                          ...smtpForm,
                          smtpFromName: e.target.value,
                        })
                      }
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handleSaveSmtp}
                    disabled={isSavingSmtp}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {isSavingSmtp ? "Saving..." : "Save Configuration"}
                  </button>
                </div>
              </div>

              {/* Test Email Section */}
              <div className="mt-8 pt-6 border-t border-gray-700">
                <h3 className="text-md font-semibold text-white mb-4">
                  Test Email
                </h3>
                <div className="flex gap-3">
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter email to test"
                  />
                  <button
                    onClick={handleTestEmail}
                    disabled={isTestingEmail || !emailConfig}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                  >
                    {isTestingEmail ? "Sending..." : "Send Test"}
                  </button>
                </div>
                {emailConfig?.lastTestedAt && (
                  <p className="mt-2 text-sm text-gray-400">
                    Last test:{" "}
                    {new Date(emailConfig.lastTestedAt).toLocaleString()}
                    {emailConfig.lastTestStatus === "success" ? " ✅" : " ❌"}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Recipients Tab */}
          {activeTab === "recipients" && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Email Recipients
                  </h2>
                  <p className="text-gray-400 text-sm">
                    Manage who receives notification emails
                  </p>
                </div>
                <button
                  onClick={openAddRecipient}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  + Add Recipient
                </button>
              </div>

              {recipients.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <p>No recipients configured yet.</p>
                  <p className="text-sm mt-2">
                    Add recipients to receive backup notifications.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recipients.map((recipient) => (
                    <div
                      key={recipient.id}
                      className={`flex items-center justify-between p-4 rounded-lg border ${
                        recipient.isActive
                          ? "bg-gray-700/50 border-gray-600"
                          : "bg-gray-800/50 border-gray-700 opacity-60"
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium">
                          {(recipient.name || recipient.email)[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="text-white font-medium">
                            {recipient.name || recipient.email}
                          </div>
                          <div className="text-sm text-gray-400">
                            {recipient.email}
                          </div>
                          <div className="flex gap-2 mt-1">
                            {recipient.notifyOnBackupSuccess && (
                              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">
                                Backup ✓
                              </span>
                            )}
                            {recipient.notifyOnBackupFailure && (
                              <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded">
                                Backup ✗
                              </span>
                            )}
                            {recipient.notifyOnRestoreSuccess && (
                              <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">
                                Restore ✓
                              </span>
                            )}
                            {recipient.notifyOnRestoreFailure && (
                              <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded">
                                Restore ✗
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleRecipient(recipient.id)}
                          className={`px-3 py-1 rounded text-sm ${
                            recipient.isActive
                              ? "bg-green-600/20 text-green-400 hover:bg-green-600/30"
                              : "bg-gray-600/20 text-gray-400 hover:bg-gray-600/30"
                          }`}
                        >
                          {recipient.isActive ? "Active" : "Disabled"}
                        </button>
                        <button
                          onClick={() => openEditRecipient(recipient)}
                          className="p-2 text-gray-400 hover:text-white transition-colors"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteRecipient(recipient.id)}
                          className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === "notifications" && notifPrefs && (
            <div>
              <h2 className="text-lg font-semibold text-white mb-4">
                Notification Preferences
              </h2>
              <p className="text-gray-400 text-sm mb-6">
                Configure when to send notification emails
              </p>

              <div className="space-y-4">
                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-gray-300">
                    Backup Events
                  </h3>
                  <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700">
                    <input
                      type="checkbox"
                      checked={notifPrefs.notifyOnBackupSuccess}
                      onChange={(e) =>
                        setNotifPrefs({
                          ...notifPrefs,
                          notifyOnBackupSuccess: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-gray-600 text-green-600 focus:ring-green-500"
                    />
                    <div>
                      <div className="text-white">Backup Success</div>
                      <div className="text-sm text-gray-400">
                        Send email when backup completes successfully
                      </div>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700">
                    <input
                      type="checkbox"
                      checked={notifPrefs.notifyOnBackupFailure}
                      onChange={(e) =>
                        setNotifPrefs({
                          ...notifPrefs,
                          notifyOnBackupFailure: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-gray-600 text-red-600 focus:ring-red-500"
                    />
                    <div>
                      <div className="text-white">Backup Failure</div>
                      <div className="text-sm text-gray-400">
                        Send email when backup fails (includes error details)
                      </div>
                    </div>
                  </label>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-gray-300">
                    Restore Events
                  </h3>
                  <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700">
                    <input
                      type="checkbox"
                      checked={notifPrefs.notifyOnRestoreSuccess}
                      onChange={(e) =>
                        setNotifPrefs({
                          ...notifPrefs,
                          notifyOnRestoreSuccess: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-gray-600 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <div className="text-white">Restore Success</div>
                      <div className="text-sm text-gray-400">
                        Send email when restore completes successfully
                      </div>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700">
                    <input
                      type="checkbox"
                      checked={notifPrefs.notifyOnRestoreFailure}
                      onChange={(e) =>
                        setNotifPrefs({
                          ...notifPrefs,
                          notifyOnRestoreFailure: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-gray-600 text-yellow-600 focus:ring-yellow-500"
                    />
                    <div>
                      <div className="text-white">Restore Failure</div>
                      <div className="text-sm text-gray-400">
                        Send email when restore fails (includes error details)
                      </div>
                    </div>
                  </label>
                </div>

                <div className="pt-4">
                  <button
                    onClick={handleSaveNotifPrefs}
                    disabled={isSavingPrefs}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {isSavingPrefs ? "Saving..." : "Save Preferences"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === "security" && (
            <div>
              <h2 className="text-lg font-semibold text-white mb-4">
                Security Settings
              </h2>
              <p className="text-gray-400 text-sm mb-6">
                Manage two-factor authentication and security settings
              </p>

              {/* 2FA Section */}
              <div className="bg-gray-700/50 rounded-lg p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-2xl text-blue-400">
                      security
                    </span>
                    <div>
                      <h3 className="text-white font-medium">
                        Two-Factor Authentication
                      </h3>
                      <p className="text-gray-400 text-sm">
                        {twoFactorStatus?.isEnabled
                          ? "Enabled - Your account is protected"
                          : "Disabled - Add extra security to your account"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {twoFactorStatus?.isEnabled ? (
                      <>
                        <span className="px-3 py-1 bg-green-600/20 text-green-400 rounded-full text-sm">
                          Enabled
                        </span>
                        <button
                          onClick={() => setShowTwoFactorDisable(true)}
                          className="px-4 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors"
                        >
                          Disable
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setShowTwoFactorSetup(true)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Enable 2FA
                      </button>
                    )}
                  </div>
                </div>

                {/* 2FA Status Details */}
                {twoFactorStatus?.isEnabled && (
                  <div className="mt-4 pt-4 border-t border-gray-600">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-400">Last used</p>
                        <p className="text-white">
                          {twoFactorStatus.lastUsedAt
                            ? new Date(twoFactorStatus.lastUsedAt).toLocaleString()
                            : "Never"}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400">Backup codes remaining</p>
                        <p className="text-white">
                          {twoFactorStatus.backupCodesRemaining} codes
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleRegenerateBackupCodes}
                      disabled={isRegeneratingCodes}
                      className="mt-4 px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
                    >
                      {isRegeneratingCodes
                        ? "Regenerating..."
                        : "Regenerate Backup Codes"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Two-Factor Setup Modal */}
      {showTwoFactorSetup && (
        <TwoFactorSetup
          onSuccess={handleTwoFactorSetupSuccess}
          onCancel={() => setShowTwoFactorSetup(false)}
        />
      )}

      {/* Disable 2FA Modal */}
      {showTwoFactorDisable && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-white mb-4">
              Disable Two-Factor Authentication
            </h3>
            <p className="text-gray-400 text-sm mb-4">
              Enter your password and a verification code to disable 2FA.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="Enter your password"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Verification Code
                </label>
                <input
                  type="text"
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white text-center text-lg font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="000000"
                  maxLength={6}
                />
              </div>
            </div>
            {error && (
              <div className="mt-4 p-3 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {error}
              </div>
            )}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowTwoFactorDisable(false)
                  setDisablePassword('')
                  setDisableCode('')
                  setError(null)
                }}
                className="flex-1 py-2.5 text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDisable2FA}
                disabled={isDisabling2fa || !disablePassword || !disableCode}
                className="flex-[2] py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {isDisabling2fa ? "Disabling..." : "Disable 2FA"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recipient Modal */}
      {showRecipientModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-white mb-4">
              {editingRecipient ? "Edit Recipient" : "Add Recipient"}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={recipientForm.email}
                  onChange={(e) =>
                    setRecipientForm({
                      ...recipientForm,
                      email: e.target.value,
                    })
                  }
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="recipient@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Name (optional)
                </label>
                <input
                  type="text"
                  value={recipientForm.name}
                  onChange={(e) =>
                    setRecipientForm({ ...recipientForm, name: e.target.value })
                  }
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Notification Types
                </label>
                <div className="space-y-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={recipientForm.notifyOnBackupSuccess}
                      onChange={(e) =>
                        setRecipientForm({
                          ...recipientForm,
                          notifyOnBackupSuccess: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-gray-600 text-green-600"
                    />
                    <span className="text-sm text-gray-300">
                      Backup Success
                    </span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={recipientForm.notifyOnBackupFailure}
                      onChange={(e) =>
                        setRecipientForm({
                          ...recipientForm,
                          notifyOnBackupFailure: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-gray-600 text-red-600"
                    />
                    <span className="text-sm text-gray-300">
                      Backup Failure
                    </span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={recipientForm.notifyOnRestoreSuccess}
                      onChange={(e) =>
                        setRecipientForm({
                          ...recipientForm,
                          notifyOnRestoreSuccess: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-gray-600 text-blue-600"
                    />
                    <span className="text-sm text-gray-300">
                      Restore Success
                    </span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={recipientForm.notifyOnRestoreFailure}
                      onChange={(e) =>
                        setRecipientForm({
                          ...recipientForm,
                          notifyOnRestoreFailure: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-gray-600 text-yellow-600"
                    />
                    <span className="text-sm text-gray-300">
                      Restore Failure
                    </span>
                  </label>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowRecipientModal(false)}
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveRecipient}
                disabled={isSavingRecipient || !recipientForm.email}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {isSavingRecipient ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
