import { useEffect, useState } from "react";
import { Connection } from "../../../services/connectionsApi";
import { RetentionConfig } from "../../../services/retentionApi";
import { useRetentions, useToggleRetention, useDeleteRetention } from "../hooks/useFiles";
import RetentionFormModal from "./RetentionFormModal";
import DataTable, { Column } from "../../../shared/components/DataTable";
import Pagination from "../../../shared/components/Pagination";
import Button, { IconButton } from "../../../shared/components/Button";
import { Switch } from "../../../shared/components/Field";
import { EmptyState } from "../../../shared/components/States";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { fileTypesLabel } from "../constants";

const RETENTION_PAGE_SIZE = 10;

export default function RetentionTab({ connections }: { connections: Connection[] }) {
  const [page, setPage] = useState(1);
  const retentionsQuery = useRetentions(page, RETENTION_PAGE_SIZE);
  const data = retentionsQuery.data;

  // Xoá bản ghi cuối của trang cuối → lùi về trang còn dữ liệu
  useEffect(() => {
    if (data && data.totalPages > 0 && page > data.totalPages) setPage(data.totalPages);
  }, [data, page]);
  const toggleMutation = useToggleRetention();
  const deleteMutation = useDeleteRetention();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RetentionConfig | null>(null);

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  async function handleDelete(r: RetentionConfig) {
    const ok = await confirm({
      title: "Xoá quy tắc lưu giữ?",
      message: (
        <>
          Bản sao lưu của <b className="text-on-surface">{r.connectionName}</b> sẽ không còn tự xoá theo quy tắc <b className="text-on-surface">{r.name}</b>.
        </>
      ),
      confirmLabel: "Xoá quy tắc",
    });
    if (!ok) return;
    deleteMutation.mutate(r.id, {
      onSuccess: () => toast.success(`Đã xoá quy tắc "${r.name}"`),
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  const columns: Column<RetentionConfig>[] = [
    {
      key: "name",
      header: "Quy tắc",
      primary: true,
      render: (r) => (
        <div className="min-w-0">
          <p className="text-on-surface truncate">{r.name}</p>
          <p className="text-body-sm text-on-surface-variant truncate">{r.connectionName ?? "CSDL đã xoá"}</p>
        </div>
      ),
    },
    { key: "days", header: "Giữ", align: "right", render: (r) => `${r.retentionDays} ngày` },
    { key: "types", header: "Áp dụng cho", render: (r) => <span className="text-body-sm font-mono text-on-surface-variant">{fileTypesLabel(r.fileTypes)}</span> },
    {
      key: "last",
      header: "Lần chạy gần nhất",
      render: (r) =>
        r.lastRunAt ? (
          <span className="text-body-sm" title={formatTimestamp(r.lastRunAt)}>
            {formatRelativeTime(r.lastRunAt)} · xoá {r.lastDeletedCount} bản
          </span>
        ) : (
          <span className="text-body-sm text-outline">Chưa chạy</span>
        ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Thao tác</span>,
      align: "right",
      hideOnMobile: !canWrite,
      render: (r) =>
        canWrite ? (
          <div className="inline-flex items-center gap-1">
            <Switch
              checked={r.isActive}
              ariaLabel={r.isActive ? `Tắt ${r.name}` : `Bật ${r.name}`}
              onChange={() => toggleMutation.mutate(r.id, { onError: (err) => toast.error(errorMessage(err, "Không đổi được trạng thái")) })}
            />
            <IconButton
              icon="edit"
              label={`Sửa ${r.name}`}
              size="sm"
              onClick={() => {
                setEditing(r);
                setFormOpen(true);
              }}
            />
            <IconButton icon="delete" label={`Xoá ${r.name}`} size="sm" variant="danger" onClick={() => handleDelete(r)} />
          </div>
        ) : (
          <span className="text-body-sm text-on-surface-variant">{r.isActive ? "Đang bật" : "Đang tắt"}</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-md text-on-surface-variant max-w-2xl">
          Tự xoá bản sao lưu cũ để tiết kiệm dung lượng. Mỗi CSDL luôn giữ lại vài bản mới nhất (mặc định 3), kể cả khi đã quá hạn.
        </p>
        {canWrite && (
          <Button variant="primary" icon="add" onClick={openAdd} disabled={connections.length === 0}>
            Thêm quy tắc
          </Button>
        )}
      </div>
      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(r) => r.id}
        loading={retentionsQuery.isPending}
        error={retentionsQuery.error}
        onRetry={() => retentionsQuery.refetch()}
        empty={<EmptyState compact icon="auto_delete" title="Chưa có quy tắc lưu giữ" description="Không có quy tắc nào → bản sao lưu được giữ mãi." />}
      />
      {data && data.totalPages > 1 && (
        <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={RETENTION_PAGE_SIZE} onPageChange={setPage} className="px-0" />
      )}
      <RetentionFormModal open={formOpen} editing={editing} connections={connections} onClose={() => setFormOpen(false)} />
    </div>
  );
}
