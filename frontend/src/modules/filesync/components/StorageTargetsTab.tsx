import { useState } from "react";
import { CloudSource } from "../../../services/filesyncApi";
import { useSources, useDeleteSource, useTestSource } from "../hooks/useFileSync";
import StorageTargetFormModal from "./StorageTargetFormModal";
import Button, { IconButton } from "../../../shared/components/Button";
import { Badge } from "../../../shared/components/StatusBadge";
import { EmptyState, ErrorState, Skeleton } from "../../../shared/components/States";
import Icon from "../../../shared/components/Icon";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { TARGET_TYPES, targetTypeLabel } from "../constants";

/** Tab "Kho lưu trữ đích": máy SFTP/FTP, bucket S3, Google Drive dùng làm nguồn & đích khi đồng bộ */
export default function StorageTargetsTab() {
  const sourcesQuery = useSources();
  const deleteMutation = useDeleteSource();
  const testMutation = useTestSource();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CloudSource | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  const sources = sourcesQuery.data;

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function handleTest(src: CloudSource) {
    setTestingId(src.id);
    testMutation.mutate(
      { source_id: src.id, type: src.type },
      {
        onSuccess: (res) => (res.success ? toast.success(`${src.name}: ${res.message}`) : toast.error(`${src.name}: ${res.message}`)),
        onError: (err) => toast.error(`${src.name}: ${errorMessage(err, "Kiểm tra thất bại")}`),
        onSettled: () => setTestingId(null),
      },
    );
  }

  async function handleDelete(src: CloudSource) {
    const ok = await confirm({
      title: "Xoá kho lưu trữ đích?",
      message: (
        <>
          <b className="text-on-surface">{src.name}</b> sẽ bị xoá. Các công việc đồng bộ đang dùng kho này sẽ không chạy được nữa.
        </>
      ),
      confirmLabel: "Xoá",
    });
    if (!ok) return;
    deleteMutation.mutate(src.id, {
      onSuccess: () => toast.success(`Đã xoá "${src.name}"`),
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  if (sourcesQuery.isError && !sources) {
    return <ErrorState message={errorMessage(sourcesQuery.error)} onRetry={() => sourcesQuery.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-md text-on-surface-variant">Máy SFTP/FTP, bucket S3 hoặc Google Drive — dùng làm nguồn và đích cho công việc đồng bộ.</p>
        {canWrite && (
          <Button variant="primary" icon="add" onClick={openAdd}>
            Thêm kho
          </Button>
        )}
      </div>

      {!sources ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40 rounded-lg" />
          ))}
        </div>
      ) : sources.length === 0 ? (
        <div className="bg-surface-container-low border border-outline-variant rounded-lg shadow-card">
          <EmptyState
            icon="hard_drive"
            title="Chưa có kho lưu trữ đích"
            description="Thêm ít nhất hai kho (nguồn và đích) để tạo công việc đồng bộ file."
            action={
              canWrite && (
                <Button variant="primary" icon="add" onClick={openAdd}>
                  Thêm kho
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sources.map((src) => {
            const typeMeta = TARGET_TYPES.find((t) => t.value === src.type);
            const address =
              src.type === "gdrive"
                ? `${src.gdrive_drive_id ? `Shared Drive ${src.gdrive_drive_id}` : "My Drive"}${src.gdrive_root_folder_id ? ` · thư mục ${src.gdrive_root_folder_id}` : ""}`
                : src.type === "s3"
                  ? `s3://${src.bucket ?? ""}${src.region ? ` · ${src.region}` : ""}`
                  : `${src.host}:${src.port}`;
            const tone = src.last_test_status === "success" ? "success" : src.last_test_status === "failed" ? "error" : "neutral";
            const toneLabel = src.last_test_status === "success" ? "Kết nối được" : src.last_test_status === "failed" ? "Lỗi kết nối" : "Chưa kiểm tra";
            return (
              <div key={src.id} className="bg-surface-container-low border border-outline-variant rounded-lg shadow-card p-4 flex flex-col gap-3 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon name={typeMeta?.icon ?? "storage"} size={20} className="text-on-surface-variant shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-headline-sm text-on-surface truncate" title={src.name}>
                        {src.name}
                      </h3>
                      <p className="text-body-sm text-on-surface-variant">{targetTypeLabel(src.type)}</p>
                    </div>
                  </div>
                  {canWrite && (
                    <div className="flex -mr-1.5 -mt-1">
                      <IconButton
                        icon="edit"
                        label={`Sửa ${src.name}`}
                        size="sm"
                        onClick={() => {
                          setEditing(src);
                          setFormOpen(true);
                        }}
                      />
                      <IconButton icon="delete" label={`Xoá ${src.name}`} size="sm" variant="danger" onClick={() => handleDelete(src)} />
                    </div>
                  )}
                </div>

                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-body-sm">
                  <dt className="text-outline">Địa chỉ</dt>
                  <dd className="text-on-surface-variant font-mono truncate" title={address}>
                    {address}
                  </dd>
                  {src.type === "gdrive" ? (
                    <>
                      <dt className="text-outline">Tài khoản</dt>
                      <dd className="text-on-surface-variant truncate" title={src.gdrive_account_email ?? undefined}>
                        {src.gdrive_account_email || "—"}
                        <span className="text-outline"> · {src.gdrive_auth_type === "oauth" ? "Google" : "Service account"}</span>
                      </dd>
                    </>
                  ) : (
                    src.type !== "s3" && (
                      <>
                        <dt className="text-outline">Tài khoản</dt>
                        <dd className="text-on-surface-variant font-mono truncate">{src.username || "—"}</dd>
                      </>
                    )
                  )}
                </dl>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant mt-auto">
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge tone={tone}>{toneLabel}</Badge>
                    {src.last_tested_at && (
                      <span className="text-body-sm text-outline truncate" title={formatTimestamp(src.last_tested_at)}>
                        {formatRelativeTime(src.last_tested_at)}
                      </span>
                    )}
                  </div>
                  <Button size="sm" variant="ghost" icon="power" loading={testingId === src.id} onClick={() => handleTest(src)}>
                    Kiểm tra
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <StorageTargetFormModal open={formOpen} editing={editing} onClose={() => setFormOpen(false)} />
    </div>
  );
}
