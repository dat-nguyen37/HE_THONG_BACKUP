import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { twoFactorApi } from "../../../services/twoFactorApi";
import { authApi } from "../../../services/api";
import { useAuth } from "../../../contexts/AuthContext";
import { useTwoFactorStatus } from "../hooks/useSettings";
import TwoFactorSetup from "../../auth/components/TwoFactorSetup";
import Card, { CardHeader } from "../../../shared/components/Card";
import Button from "../../../shared/components/Button";
import Modal from "../../../shared/components/Modal";
import Icon from "../../../shared/components/Icon";
import { Field, Input, PasswordInput } from "../../../shared/components/Field";
import { Badge } from "../../../shared/components/StatusBadge";
import { ErrorState, Skeleton } from "../../../shared/components/States";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";

/** Quy tắc giống backend (PasswordService.validateStrength) */
const PASSWORD_RULES = [
  { test: (p: string) => p.length >= 8, label: "Ít nhất 8 ký tự" },
  { test: (p: string) => /[A-Z]/.test(p), label: "Có chữ hoa" },
  { test: (p: string) => /[a-z]/.test(p), label: "Có chữ thường" },
  { test: (p: string) => /[0-9]/.test(p), label: "Có chữ số" },
];

export default function SecurityTab() {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
      <ChangePasswordCard />
      <TwoFactorCard />
    </div>
  );
}

function ChangePasswordCard() {
  const navigate = useNavigate();
  const toast = useToast();
  const { logout } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmNext, setConfirmNext] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rulesOk = PASSWORD_RULES.every((r) => r.test(next));
  const matches = next === confirmNext;
  const isValid = !!current && rulesOk && matches && next !== current;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await authApi.changePassword({ currentPassword: current, newPassword: next });
      // Đổi mật khẩu thu hồi mọi phiên (kể cả phiên này) → đăng nhập lại
      toast.success("Đã đổi mật khẩu. Vui lòng đăng nhập lại.");
      await logout();
      navigate("/login");
    } catch (err) {
      setError(errorMessage(err, "Đổi mật khẩu thất bại"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <CardHeader title="Đổi mật khẩu" icon="password" description="Sau khi đổi, mọi phiên đăng nhập (kể cả máy khác) sẽ bị đăng xuất." />
        <Field label="Mật khẩu hiện tại" required>
          {(id) => <PasswordInput id={id} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />}
        </Field>
        <Field label="Mật khẩu mới" required>
          {(id) => <PasswordInput id={id} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />}
        </Field>
        {next && (
          <ul className="grid grid-cols-2 gap-1.5 text-body-sm -mt-2">
            {PASSWORD_RULES.map((r) => {
              const ok = r.test(next);
              return (
                <li key={r.label} className={ok ? "flex items-center gap-1.5 text-success" : "flex items-center gap-1.5 text-on-surface-variant"}>
                  <Icon name={ok ? "check_circle" : "radio_button_unchecked"} size={16} />
                  {r.label}
                </li>
              );
            })}
          </ul>
        )}
        <Field label="Nhập lại mật khẩu mới" required error={confirmNext && !matches ? "Mật khẩu nhập lại không khớp" : next && next === current ? "Mật khẩu mới phải khác mật khẩu hiện tại" : null}>
          {(id) => <PasswordInput id={id} autoComplete="new-password" value={confirmNext} invalid={!!confirmNext && !matches} onChange={(e) => setConfirmNext(e.target.value)} />}
        </Field>
        {error && <ErrorState variant="inline" title="Không đổi được mật khẩu" message={error} />}
        <div className="flex justify-end">
          <Button variant="primary" type="submit" loading={saving} disabled={!isValid}>
            Đổi mật khẩu
          </Button>
        </div>
      </form>
    </Card>
  );
}

function TwoFactorCard() {
  const toast = useToast();
  const statusQuery = useTwoFactorStatus();
  const status = statusQuery.data;
  const [setupOpen, setSetupOpen] = useState(false);
  const [disableOpen, setDisableOpen] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  async function handleRegenerate() {
    setRegenerating(true);
    try {
      const res = await twoFactorApi.regenerateBackupCodes();
      setCodes(res.backupCodes);
    } catch (err) {
      toast.error(errorMessage(err, "Không tạo lại được mã dự phòng"));
    } finally {
      setRegenerating(false);
    }
  }

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        title="Xác thực hai lớp (2FA)"
        icon="shield_lock"
        description="Yêu cầu mã 6 số từ ứng dụng Authenticator mỗi lần đăng nhập."
        actions={status && (status.isEnabled ? <Badge tone="success">Đang bật</Badge> : <Badge tone="neutral">Đang tắt</Badge>)}
      />
      {statusQuery.isPending ? (
        <Skeleton className="h-20 w-full" />
      ) : statusQuery.isError || !status ? (
        <ErrorState variant="inline" message={errorMessage(statusQuery.error)} onRetry={() => statusQuery.refetch()} />
      ) : setupOpen ? (
        <TwoFactorSetup
          onSuccess={() => {
            setSetupOpen(false);
            statusQuery.refetch();
            toast.success("Đã bật xác thực hai lớp");
          }}
          onCancel={() => setSetupOpen(false)}
        />
      ) : status.isEnabled ? (
        <div className="flex flex-wrap gap-2">
          <Button icon="key" onClick={handleRegenerate} loading={regenerating}>
            Tạo lại mã dự phòng
          </Button>
          <Button variant="danger" icon="lock_open" onClick={() => setDisableOpen(true)}>
            Tắt 2FA
          </Button>
        </div>
      ) : (
        <Button variant="primary" icon="shield_lock" className="self-start" onClick={() => setSetupOpen(true)}>
          Thiết lập 2FA
        </Button>
      )}

      <DisableTwoFactorModal
        open={disableOpen}
        onClose={() => setDisableOpen(false)}
        onDone={() => {
          setDisableOpen(false);
          statusQuery.refetch();
          toast.success("Đã tắt xác thực hai lớp");
        }}
      />
      <BackupCodesModal codes={codes} onClose={() => setCodes(null)} />
    </Card>
  );
}

function DisableTwoFactorModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await twoFactorApi.disable(password, code);
      setPassword("");
      setCode("");
      onDone();
    } catch (err) {
      setError(errorMessage(err, "Không tắt được 2FA"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!busy}
      size="sm"
      title="Tắt xác thực hai lớp?"
      description="Tài khoản sẽ chỉ còn bảo vệ bằng mật khẩu."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Huỷ
          </Button>
          <Button variant="danger" type="submit" form="disable-2fa-form" loading={busy} disabled={!password || code.length < 6}>
            Tắt 2FA
          </Button>
        </>
      }
    >
      <form id="disable-2fa-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Mật khẩu" required>
          {(id) => <PasswordInput id={id} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <Field label="Mã xác thực hoặc mã dự phòng" required>
          {(id) => <Input id={id} mono inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.trim())} />}
        </Field>
        {error && <ErrorState variant="inline" title="Không tắt được" message={error} />}
      </form>
    </Modal>
  );
}

function BackupCodesModal({ codes, onClose }: { codes: string[] | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Modal
      open={!!codes}
      onClose={onClose}
      size="sm"
      title="Mã dự phòng mới"
      description="Mỗi mã dùng được một lần khi mất điện thoại. Các mã cũ đã hết hiệu lực. Lưu ở nơi an toàn — mã chỉ hiện một lần."
      footer={
        <>
          <Button
            icon={copied ? "check" : "content_copy"}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText((codes ?? []).join("\n"));
                setCopied(true);
              } catch {
                // clipboard bị chặn — vẫn bôi đen để sao chép được
              }
            }}
          >
            {copied ? "Đã sao chép" : "Sao chép"}
          </Button>
          <Button variant="primary" onClick={onClose}>
            Tôi đã lưu
          </Button>
        </>
      }
    >
      <ul className="grid grid-cols-2 gap-2">
        {codes?.map((c) => (
          <li key={c} className="rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-center font-mono text-body-md text-on-surface tracking-wider select-all">
            {c}
          </li>
        ))}
      </ul>
    </Modal>
  );
}
