import { ChangeEvent, useEffect, useRef, useState } from "react";
import { CloudSource, GDriveAuthType, filesyncApi } from "../../../services/filesyncApi";
import { useGoogleConfig } from "../hooks/useFileSync";
import Button from "../../../shared/components/Button";
import Tabs from "../../../shared/components/Tabs";
import { Field, Input, Textarea } from "../../../shared/components/Field";
import Icon from "../../../shared/components/Icon";
import { errorMessage } from "../../../shared/providers/ToastProvider";
import { GDRIVE_SETUP_STEPS } from "../constants";

export interface GDriveFormState {
  gdrive_auth_type: GDriveAuthType;
  service_account_json: string;
  google_connect_token: string;
  /** Email tài khoản vừa kết nối (chỉ để hiển thị) */
  google_email: string;
  gdrive_drive_id: string;
  gdrive_root_folder_id: string;
}

export function initialGDrive(src: CloudSource | null): GDriveFormState {
  return {
    gdrive_auth_type: src?.gdrive_auth_type ?? "service_account",
    service_account_json: "",
    google_connect_token: "",
    google_email: "",
    gdrive_drive_id: src?.gdrive_drive_id ?? "",
    gdrive_root_folder_id: src?.gdrive_root_folder_id ?? "",
  };
}

/** client_email trong JSON service account (null nếu JSON chưa hợp lệ) */
export function serviceAccountEmail(json: string): string | null {
  try {
    const key = JSON.parse(json);
    return key?.type === "service_account" && key.client_email && key.private_key ? String(key.client_email) : null;
  } catch {
    return null;
  }
}

/** Form hợp lệ phần Google Drive? (đang sửa: để trống credentials = giữ cái cũ nếu cùng cách đăng nhập) */
export function isGDriveValid(f: GDriveFormState, editing: CloudSource | null): boolean {
  const keepsOld = !!editing && editing.gdrive_auth_type === f.gdrive_auth_type;
  if (f.gdrive_auth_type === "service_account") {
    const hasKey = f.service_account_json ? !!serviceAccountEmail(f.service_account_json) : keepsOld;
    return hasKey && (!!f.gdrive_drive_id.trim() || !!f.gdrive_root_folder_id.trim());
  }
  return !!f.google_connect_token || keepsOld;
}

interface Props {
  value: GDriveFormState;
  editing: CloudSource | null;
  onChange: (patch: Partial<GDriveFormState>) => void;
}

const POLL_MS = 1500;
const POLL_LIMIT_MS = 10 * 60 * 1000;

/** Phần nhập của kho Google Drive: cách đăng nhập, JSON / nút Kết nối Google, Shared Drive, thư mục gốc */
export default function GDriveFields({ value, editing, onChange }: Props) {
  const isOauth = value.gdrive_auth_type === "oauth";
  const configQuery = useGoogleConfig(isOauth);
  const fileRef = useRef<HTMLInputElement>(null);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const pollRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollRef.current) window.clearTimeout(pollRef.current);
    pollRef.current = null;
    setConnecting(false);
  };
  useEffect(() => stopPolling, []);

  const saEmail = value.service_account_json ? serviceAccountEmail(value.service_account_json) : null;
  const savedEmail = editing?.gdrive_auth_type === value.gdrive_auth_type ? editing?.gdrive_account_email : null;

  async function pickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    onChange({ service_account_json: (await file.text()).trim() });
  }

  async function connectGoogle() {
    setConnectError(null);
    // Mở cửa sổ ngay trong lúc người dùng bấm (tránh trình duyệt chặn popup), gán URL sau
    const popup = window.open("about:blank", "infrahub-google", "width=520,height=680");
    let auth: { url: string; nonce: string };
    try {
      auth = await filesyncApi.getGoogleAuthUrl();
    } catch (err) {
      popup?.close();
      setConnectError(errorMessage(err, "Không tạo được liên kết đăng nhập Google"));
      return;
    }
    if (popup) popup.location.href = auth.url;
    else window.open(auth.url, "_blank");

    setConnecting(true);
    const startedAt = Date.now();
    const poll = async () => {
      try {
        const s = await filesyncApi.getGoogleStatus(auth.nonce);
        if (s.status === "done" && s.connectToken) {
          onChange({ google_connect_token: s.connectToken, google_email: s.email ?? "" });
          stopPolling();
          return;
        }
        if (s.status === "error") {
          setConnectError(s.message ?? "Kết nối Google thất bại");
          stopPolling();
          return;
        }
      } catch {
        // lỗi mạng tạm thời — hỏi lại lần sau
      }
      if (Date.now() - startedAt > POLL_LIMIT_MS) {
        setConnectError("Hết thời gian chờ đăng nhập Google. Bấm Kết nối Google lại.");
        stopPolling();
        return;
      }
      pollRef.current = window.setTimeout(poll, POLL_MS);
    };
    pollRef.current = window.setTimeout(poll, POLL_MS);
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label="Cách đăng nhập">
        <Tabs<GDriveAuthType>
          variant="segment"
          tabs={[
            { key: "service_account", label: "Service account", icon: "key" },
            { key: "oauth", label: "Tài khoản Google", icon: "account_circle" },
          ]}
          active={value.gdrive_auth_type}
          onChange={(k) => {
            stopPolling();
            setConnectError(null);
            onChange({ gdrive_auth_type: k });
          }}
        />
      </Field>

      {!isOauth ? (
        <Field
          label="JSON key của service account"
          required={!savedEmail}
          error={value.service_account_json && !saEmail ? "Không phải JSON key service account (cần type, client_email, private_key)" : null}
          hint={savedEmail ? `Đang dùng ${savedEmail}. Để trống = giữ key cũ.` : "Dán nội dung file .json hoặc chọn file. Key được mã hoá trước khi lưu."}
        >
          {(id) => (
            <div className="flex flex-col gap-2">
              <Textarea
                id={id}
                mono
                rows={4}
                spellCheck={false}
                value={value.service_account_json}
                placeholder='{ "type": "service_account", "client_email": "…", "private_key": "…" }'
                onChange={(e) => onChange({ service_account_json: e.target.value })}
              />
              <div className="flex flex-wrap items-center gap-2">
                <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={pickFile} />
                <Button size="sm" icon="upload_file" onClick={() => fileRef.current?.click()}>
                  Chọn file JSON
                </Button>
                {saEmail && (
                  <span className="inline-flex items-center gap-1.5 text-body-sm text-success min-w-0">
                    <Icon name="check_circle" size={16} filled />
                    <span className="truncate">
                      Thêm <b className="font-mono">{saEmail}</b> vào Shared Drive
                    </span>
                  </span>
                )}
              </div>
            </div>
          )}
        </Field>
      ) : (
        <div className="flex flex-col gap-2">
          {configQuery.data && !configQuery.data.oauthConfigured ? (
            <p className="flex items-start gap-2 rounded-md bg-warning/10 text-warning px-3 py-2.5 text-body-sm">
              <Icon name="warning" size={18} className="mt-px shrink-0" />
              <span>
                Máy chủ chưa cấu hình đăng nhập Google: cần đặt <code className="font-mono">GOOGLE_CLIENT_ID</code>, <code className="font-mono">GOOGLE_CLIENT_SECRET</code>,{" "}
                <code className="font-mono">GOOGLE_REDIRECT_URI</code> trong backend/.env rồi khởi động lại. Hoặc dùng service account.
              </span>
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-outline-variant bg-surface-container px-3 py-2.5">
              {value.google_connect_token || savedEmail ? (
                <span className="flex-1 min-w-0 flex items-center gap-2 text-body-md text-on-surface">
                  <Icon name="check_circle" size={20} filled className="text-success shrink-0" />
                  <span className="truncate">
                    {value.google_connect_token ? "Đã kết nối" : "Đang dùng"} <b>{value.google_email || savedEmail || "tài khoản Google"}</b>
                  </span>
                </span>
              ) : (
                <span className="flex-1 min-w-0 text-body-sm text-on-surface-variant">Chưa kết nối tài khoản Google.</span>
              )}
              {connecting ? (
                <Button size="sm" variant="ghost" icon="close" onClick={stopPolling}>
                  Huỷ chờ
                </Button>
              ) : (
                <Button size="sm" variant={value.google_connect_token || savedEmail ? "secondary" : "primary"} icon="login" onClick={connectGoogle} disabled={configQuery.isPending}>
                  {value.google_connect_token || savedEmail ? "Kết nối lại" : "Kết nối Google"}
                </Button>
              )}
            </div>
          )}
          {connecting && (
            <p className="flex items-center gap-2 text-body-sm text-on-surface-variant">
              <span className="spinner h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Đang chờ đăng nhập trong cửa sổ Google…
            </p>
          )}
          {connectError && (
            <p className="flex items-start gap-1.5 text-body-sm text-error">
              <Icon name="error" size={16} className="mt-px shrink-0" />
              {connectError}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field
          label="Shared Drive ID"
          required={!isOauth && !value.gdrive_root_folder_id.trim()}
          hint={isOauth ? "Để trống = My Drive của tài khoản." : "Bắt buộc với service account (không có dung lượng riêng)."}
        >
          {(id) => <Input id={id} mono value={value.gdrive_drive_id} placeholder="0ABcdEFgh… hoặc link" onChange={(e) => onChange({ gdrive_drive_id: e.target.value })} />}
        </Field>
        <Field label="Thư mục gốc (tuỳ chọn)" hint="ID hoặc link thư mục. Đường dẫn trong job tính từ đây.">
          {(id) => (
            <Input id={id} mono value={value.gdrive_root_folder_id} placeholder="drive.google.com/drive/folders/…" onChange={(e) => onChange({ gdrive_root_folder_id: e.target.value })} />
          )}
        </Field>
      </div>

      <details className="group rounded-lg border border-outline-variant px-3.5 py-3 text-body-sm">
        <summary className="flex items-center gap-2 cursor-pointer list-none text-on-surface [&::-webkit-details-marker]:hidden">
          <Icon name="checklist" size={18} className="text-primary" />
          <span className="flex-1 font-medium">Các bước chuẩn bị {isOauth ? "đăng nhập Google" : "service account"}</span>
          <Icon name="expand_more" size={18} className="text-outline transition-transform group-open:rotate-180" />
        </summary>
        <ol className="mt-2.5 flex flex-col gap-1.5 text-on-surface-variant list-decimal pl-[42px]">
          {GDRIVE_SETUP_STEPS[value.gdrive_auth_type].map((s) => (
            <li key={s}>{s}</li>
          ))}
          {isOauth && configQuery.data?.redirectUri && (
            <li className="list-none -ml-5">
              Redirect URI cần khai báo trong Google Cloud: <code className="font-mono text-on-surface break-all select-all">{configQuery.data.redirectUri}</code>
            </li>
          )}
        </ol>
      </details>
    </div>
  );
}

