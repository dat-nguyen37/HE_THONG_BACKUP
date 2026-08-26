import { useState } from "react";
import { twoFactorApi } from "../../../services/twoFactorApi";
import { useTwoFactorStatus } from "../hooks/useSettings";
import TwoFactorSetup from "../../auth/components/TwoFactorSetup";

export default function SecurityTab() {
  const twoFaQuery = useTwoFactorStatus();
  const twoFaStatus = twoFaQuery.data;

  const [showSetup, setShowSetup] = useState(false);
  const [showDisable, setShowDisable] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [isDisabling, setIsDisabling] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSetupSuccess() {
    setShowSetup(false);
    twoFaQuery.refetch();
    setMessage({ type: "success", text: "Đã bật 2FA thành công" });
  }

  async function handleDisable() {
    if (!disablePassword || !disableCode) return;
    setIsDisabling(true);
    setMessage(null);
    try {
      await twoFactorApi.disable(disablePassword, disableCode);
      setShowDisable(false);
      setDisablePassword("");
      setDisableCode("");
      twoFaQuery.refetch();
      setMessage({ type: "success", text: "Đã tắt 2FA thành công" });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Disable failed",
      });
    } finally {
      setIsDisabling(false);
    }
  }

  async function handleRegenerate() {
    setIsRegenerating(true);
    setMessage(null);
    try {
      const result = await twoFactorApi.regenerateBackupCodes();
      alert("Mã backup mới:\n" + result.backupCodes.join("\n"));
      setMessage({ type: "success", text: "Đã tạo lại mã backup" });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Regenerate failed",
      });
    } finally {
      setIsRegenerating(false);
    }
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-on-surface mb-1">
        Bảo mật (2FA)
      </h2>
      <p className="text-on-surface-variant text-sm mb-6">
        Quản lý xác thực hai lớp cho tài khoản
      </p>

      {message && (
        <div
          className={`mb-4 p-3 rounded-lg text-sm ${
            message.type === "success"
              ? "bg-green-500/10 border border-green-500/20 text-green-500"
              : "bg-error/10 border border-error/20 text-error"
          }`}
        >
          {message.text}
        </div>
      )}

      {showSetup ? (
        <TwoFactorSetup
          onSuccess={handleSetupSuccess}
          onCancel={() => setShowSetup(false)}
        />
      ) : (
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
          <div className="flex items-center gap-4 mb-6">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center ${
                twoFaStatus?.isEnabled
                  ? "bg-green-500/10"
                  : "bg-surface-container-highest"
              }`}
            >
              <span
                className={`material-symbols-outlined text-3xl ${
                  twoFaStatus?.isEnabled ? "text-green-500" : "text-on-surface-variant"
                }`}
              >
                {twoFaStatus?.isEnabled ? "lock" : "lock_open"}
              </span>
            </div>
            <div>
              <h3 className="text-on-surface font-semibold">
                {twoFaStatus?.isEnabled
                  ? "2FA đang được kích hoạt"
                  : "2FA chưa được kích hoạt"}
              </h3>
              <p className="text-on-surface-variant text-sm">
                {twoFaStatus?.isEnabled
                  ? "Tài khoản của bạn được bảo vệ bởi xác thực hai lớp"
                  : "Bật 2FA để tăng cường bảo mật tài khoản"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            {!twoFaStatus?.isEnabled ? (
              <button
                onClick={() => setShowSetup(true)}
                className="px-6 py-2.5 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-opacity"
              >
                Thiết lập 2FA
              </button>
            ) : (
              <>
                <button
                  onClick={() => setShowDisable(true)}
                  className="px-4 py-2 bg-error/10 text-error border border-error/20 rounded-lg text-sm font-medium hover:bg-error/20 transition-colors"
                >
                  Tắt 2FA
                </button>
                <button
                  onClick={handleRegenerate}
                  disabled={isRegenerating}
                  className="px-4 py-2 bg-surface-container border border-outline-variant text-on-surface rounded-lg text-sm font-medium hover:bg-surface-container-high disabled:opacity-50 transition-colors"
                >
                  {isRegenerating
                    ? "Đang tạo..."
                    : "Tạo lại mã Backup"}
                </button>
              </>
            )}
          </div>

          {/* 2FA Enabled Info */}
          {twoFaStatus?.isEnabled && (
            <div className="mt-6 pt-6 border-t border-outline-variant space-y-3">
              <div className="flex justify-between">
                <span className="text-on-surface-variant text-sm">
                  Backup codes còn lại
                </span>
                <span className="text-on-surface text-sm font-medium">
                  {twoFaStatus.backupCodesRemaining ?? 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant text-sm">
                  Kích hoạt lúc
                </span>
                <span className="text-on-surface text-sm">
                  {twoFaStatus.enabledAt
                    ? new Date(twoFaStatus.enabledAt).toLocaleString()
                    : "N/A"}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Disable 2FA Modal */}
      {showDisable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-5">
              Tắt 2FA
            </h2>
            <p className="text-on-surface-variant text-sm mb-4">
              Nhập mật khẩu và mã TOTP để tắt xác thực hai lớp
            </p>
            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-on-surface-variant">
                  Mật khẩu
                </label>
                <input
                  type="password"
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-on-surface-variant">
                  Mã TOTP
                </label>
                <input
                  type="text"
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value)}
                  placeholder="123456"
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowDisable(false);
                  setDisablePassword("");
                  setDisableCode("");
                }}
                className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleDisable}
                disabled={isDisabling || !disablePassword || !disableCode}
                className="flex-[2] py-2.5 bg-error text-white rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
              >
                {isDisabling ? "Đang tắt..." : "Tắt 2FA"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
