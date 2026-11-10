import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SshServer, sshApi } from "../../../services/sshApi";
import Card from "../../../shared/components/Card";
import Button from "../../../shared/components/Button";
import { Field, PasswordInput } from "../../../shared/components/Field";
import Icon from "../../../shared/components/Icon";
import { errorMessage } from "../../../shared/providers/ToastProvider";

interface Props {
  server: SshServer;
  onUnlocked: () => void;
}

export default function ServerPasswordGate({ server, onUnlocked }: Props) {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isKeyAuth = server.auth_type === "key";
  const hasPassphrase = !!server.has_passphrase;

  const label = isKeyAuth
    ? hasPassphrase
      ? "Passphrase của SSH Private Key"
      : "Mật khẩu xác thực quản trị"
    : "Mật khẩu SSH của máy chủ";

  const description = isKeyAuth
    ? hasPassphrase
      ? "Máy chủ này xác thực bằng SSH Key có passphrase. Vui lòng nhập passphrase để mở khoá truy cập."
      : "Khoá SSH của máy chủ không đặt passphrase. Vui lòng nhập mật khẩu tài khoản quản trị để mở khoá truy cập."
    : "Vui lòng nhập mật khẩu SSH của máy chủ để xem tài nguyên, quản lý Docker container và sử dụng Terminal.";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = password.trim();
    if (!trimmed) {
      setError("Vui lòng nhập mật khẩu xác thực");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await sshApi.verifyPassword(server.id, password);
      onUnlocked();
    } catch (err) {
      setError(errorMessage(err, "Mật khẩu không chính xác"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md w-full mx-auto my-6">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex items-start gap-3.5">
          <span className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Icon name="lock" size={22} />
          </span>
          <div className="flex flex-col gap-1 min-w-0">
            <h2 className="text-headline-sm text-on-surface truncate">Xác thực truy cập máy chủ</h2>
            <p className="text-body-sm font-mono text-on-surface-variant truncate">
              {server.username}@{server.host}:{server.port}
            </p>
          </div>
        </div>

        <p className="text-body-md text-on-surface-variant">{description}</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field label={label} required error={error}>
            {(inputId) => (
              <PasswordInput
                id={inputId}
                autoFocus
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Nhập mật khẩu để tiếp tục…"
                invalid={!!error}
                disabled={loading}
              />
            )}
          </Field>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => navigate("/servers")} disabled={loading}>
              Quay lại
            </Button>
            <Button type="submit" variant="primary" icon="lock_open" loading={loading}>
              Mở khoá máy chủ
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

