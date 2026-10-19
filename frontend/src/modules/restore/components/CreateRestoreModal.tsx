import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Backup } from "../../../services/backupsApi";
import { useBackupById, useConnections, useCreateRestore, useRestorableBackups } from "../hooks/useRestores";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import { Field, Input, Select } from "../../../shared/components/Field";
import { EmptyState, ErrorState, Spinner } from "../../../shared/components/States";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import Icon from "../../../shared/components/Icon";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { formatFileSize, formatTimestamp } from "../../../shared/utils/format";
import { getDbTypeConfig } from "../../../shared/types";
import { cn } from "../../../shared/utils/cn";

interface Props {
  open: boolean;
  /** Chọn sẵn bản sao lưu (mở từ Kho lưu trữ) */
  initialBackupId?: string | null;
  onClose: () => void;
}

export default function CreateRestoreModal(props: Props) {
  return props.open ? <RestoreForm {...props} /> : null;
}

function RestoreForm({ initialBackupId, onClose }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const createMutation = useCreateRestore();
  const connectionsQuery = useConnections();

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [backup, setBackup] = useState<Backup | null>(null);
  const [targetId, setTargetId] = useState("");
  const [dbName, setDbName] = useState("");
  const [confirmName, setConfirmName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const backupsQuery = useRestorableBackups(debounced);
  const initialQuery = useBackupById(backup ? null : initialBackupId ?? null);
  useEffect(() => {
    if (!backup && initialQuery.data?.status === "completed") setBackup(initialQuery.data);
  }, [initialQuery.data, backup]);

  // Chỉ khôi phục vào CSDL cùng loại với bản sao lưu
  const targets = (connectionsQuery.data ?? []).filter((c) => !backup || c.type === backup.connectionType);
  const target = targets.find((c) => c.id === targetId);

  function selectBackup(b: Backup) {
    setBackup(b);
    const source = connectionsQuery.data?.find((c) => c.id === b.connectionId);
    // Mặc định khôi phục về chính CSDL nguồn
    if (source) {
      setTargetId(source.id);
      setDbName(source.databaseName);
    } else {
      setTargetId("");
      setDbName("");
    }
    setConfirmName("");
  }

  function selectTarget(id: string) {
    setTargetId(id);
    const conn = targets.find((c) => c.id === id);
    if (conn) setDbName(conn.databaseName);
    setConfirmName("");
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!backup || !target) return;
    setError(null);
    createMutation.mutate(
      { backupId: backup.id, targetConnectionId: target.id, targetDatabaseName: dbName.trim(), confirmDatabaseName: confirmName.trim() },
      {
        onSuccess: (res) => {
          toast.info(`Đã bắt đầu khôi phục ${dbName.trim()}`);
          onClose();
          navigate(`/restores/${res.id}`);
        },
        onError: (err) => setError(errorMessage(err, "Không bắt đầu được khôi phục")),
      },
    );
  }

  const confirmed = !!dbName.trim() && confirmName.trim() === dbName.trim();
  const isValid = !!backup && !!target && confirmed;

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!createMutation.isPending}
      size="lg"
      title="Khôi phục CSDL"
      description="Dữ liệu hiện tại của CSDL đích sẽ bị ghi đè. Hệ thống luôn tạo snapshot an toàn trước khi ghi."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={createMutation.isPending}>
            Huỷ
          </Button>
          <Button variant="danger" type="submit" form="restore-form" icon="settings_backup_restore" loading={createMutation.isPending} disabled={!isValid}>
            Khôi phục
          </Button>
        </>
      }
    >
      <form id="restore-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* 1. Bản sao lưu */}
        <section className="flex flex-col gap-2">
          <h3 className="text-label-lg text-on-surface">1. Chọn bản sao lưu</h3>
          {backup ? (
            <div className="flex items-center gap-3 rounded-md border border-primary/40 bg-primary/5 px-3 py-2.5">
              <Icon name="description" size={20} className="text-primary" />
              <div className="flex-1 min-w-0">
                <p className="text-body-md text-on-surface truncate">{backup.connectionName}</p>
                <p className="text-body-sm text-on-surface-variant truncate">
                  {formatTimestamp(backup.startedAt)} · {formatFileSize(backup.fileSize)} · <span className="font-mono">{backup.filename}</span>
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setBackup(null)}>
                Đổi
              </Button>
            </div>
          ) : (
            <>
              <Input icon="search" type="search" aria-label="Tìm bản sao lưu" placeholder="Tìm theo tên CSDL hoặc tên file…" value={search} onChange={(e) => setSearch(e.target.value)} />
              <div className="rounded-md border border-outline-variant max-h-64 overflow-y-auto">
                {backupsQuery.isPending ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : backupsQuery.isError ? (
                  <ErrorState variant="inline" className="m-2" message={errorMessage(backupsQuery.error)} onRetry={() => backupsQuery.refetch()} />
                ) : backupsQuery.data?.items.length ? (
                  <ul role="listbox" aria-label="Bản sao lưu" className="divide-y divide-outline-variant">
                    {backupsQuery.data.items.map((b) => (
                      <li key={b.id}>
                        <button type="button" onClick={() => selectBackup(b)} className="w-full text-left flex items-center gap-3 px-3 py-2.5 hover:bg-surface-container-high">
                          <div className="flex-1 min-w-0">
                            <p className="text-body-md text-on-surface truncate">{b.connectionName}</p>
                            <p className="text-body-sm text-on-surface-variant truncate font-mono">{b.filename}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-body-sm text-on-surface tabular-nums">{formatTimestamp(b.startedAt)}</p>
                            <p className="text-body-sm text-outline tabular-nums">{formatFileSize(b.fileSize)}</p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState compact icon="search_off" title={debounced ? `Không tìm thấy "${debounced}"` : "Chưa có bản sao lưu hoàn thành"} />
                )}
              </div>
              {backupsQuery.data && backupsQuery.data.total > backupsQuery.data.items.length && (
                <p className="text-body-sm text-outline">
                  Hiện {backupsQuery.data.items.length} bản mới nhất / {backupsQuery.data.total}. Gõ tên để tìm bản cũ hơn.
                </p>
              )}
            </>
          )}
        </section>

        {/* 2. Đích */}
        <section className={cn("flex flex-col gap-3", !backup && "opacity-50 pointer-events-none")} aria-disabled={!backup}>
          <h3 className="text-label-lg text-on-surface">2. CSDL đích</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Kết nối" required hint={backup ? `Chỉ hiện kết nối ${getDbTypeConfig(backup.connectionType).label}` : undefined}>
              {(id) => (
                <Select id={id} value={targetId} onChange={(e) => selectTarget(e.target.value)}>
                  <option value="">Chọn kết nối</option>
                  {targets.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Tên CSDL đích" required>
              {(id) => (
                <Input
                  id={id}
                  mono
                  value={dbName}
                  onChange={(e) => {
                    setDbName(e.target.value);
                    setConfirmName("");
                  }}
                />
              )}
            </Field>
          </div>
          {target && <DbTypeTag type={target.type} />}
        </section>

        {/* 3. Xác nhận */}
        {backup && target && dbName.trim() && (
          <section className="flex flex-col gap-3 rounded-md border border-error/40 bg-error/5 p-4">
            <h3 className="flex items-center gap-2 text-label-lg text-error">
              <Icon name="warning" size={18} />
              3. Xác nhận ghi đè
            </h3>
            <p className="text-body-md text-on-surface-variant">
              Toàn bộ dữ liệu trong <b className="text-on-surface font-mono">{dbName.trim()}</b> trên <b className="text-on-surface">{target.name}</b> sẽ được thay bằng
              bản sao lưu lúc {formatTimestamp(backup.startedAt)}. Nếu không tạo được snapshot an toàn, quá trình sẽ dừng trước khi ghi đè.
            </p>
            <Field label={<>Gõ <span className="font-mono text-on-surface">{dbName.trim()}</span> để xác nhận</>}>
              {(id) => <Input id={id} mono autoComplete="off" value={confirmName} onChange={(e) => setConfirmName(e.target.value)} invalid={!!confirmName && !confirmed} />}
            </Field>
          </section>
        )}

        {error && <ErrorState variant="inline" title="Không bắt đầu được" message={error} />}
      </form>
    </Modal>
  );
}
