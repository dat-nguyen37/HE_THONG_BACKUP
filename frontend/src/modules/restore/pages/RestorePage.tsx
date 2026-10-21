import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { Restore } from "../../../services/restoresApi";
import { useRestores, useRestoreStats } from "../hooks/useRestores";
import StatStrip from "../../../shared/components/StatStrip";
import CreateRestoreModal from "../components/CreateRestoreModal";
import PageHeader from "../../../shared/components/PageHeader";
import Button from "../../../shared/components/Button";
import DataTable, { Column } from "../../../shared/components/DataTable";
import Pagination from "../../../shared/components/Pagination";
import StatusBadge from "../../../shared/components/StatusBadge";
import Icon from "../../../shared/components/Icon";
import { EmptyState } from "../../../shared/components/States";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatDuration, formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";

const PAGE_SIZE = 10;

export default function RestorePage() {
  const navigate = useNavigate();
  const canWrite = useCanWrite();
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const restoresQuery = useRestores(page, PAGE_SIZE);
  const data = restoresQuery.data;
  const statsQuery = useRestoreStats();
  const stats = statsQuery.data;

  // ?backupId=... (từ Kho lưu trữ) → mở sẵn form với bản sao lưu đó
  const presetBackupId = params.get("backupId");
  const [formOpen, setFormOpen] = useState(!!presetBackupId);

  function closeForm() {
    setFormOpen(false);
    if (presetBackupId) {
      params.delete("backupId");
      setParams(params, { replace: true });
    }
  }

  const columns: Column<Restore>[] = [
    {
      key: "target",
      header: "CSDL đích",
      primary: true,
      render: (r) => (
        <div className="min-w-0">
          <p className="text-on-surface font-mono truncate">{r.targetDatabaseName}</p>
          <p className="text-body-sm text-on-surface-variant truncate">{r.targetConnectionName}</p>
        </div>
      ),
    },
    {
      key: "source",
      header: "Từ bản sao lưu",
      hideOnMobile: true,
      render: (r) => (
        <div className="min-w-0 max-w-[280px]">
          <p className="text-body-sm text-on-surface truncate">{r.sourceConnectionName}</p>
          <p className="text-body-sm text-outline font-mono truncate" title={r.backupFilename}>
            {r.backupFilename}
          </p>
        </div>
      ),
    },
    { key: "status", header: "Trạng thái", render: (r) => <StatusBadge status={r.status} title={r.errorMessage ?? undefined} /> },
    {
      key: "snapshot",
      header: "Snapshot",
      hideOnMobile: true,
      render: (r) =>
        r.safetySnapshotCreated ? (
          <span className="inline-flex items-center gap-1 text-body-sm text-success">
            <Icon name="verified_user" size={16} />
            Có
          </span>
        ) : (
          <span className="text-body-sm text-outline">—</span>
        ),
    },
    { key: "duration", header: "Thời gian", align: "right", hideOnMobile: true, render: (r) => formatDuration(r.durationMs) },
    {
      key: "at",
      header: "Lúc",
      align: "right",
      render: (r) => (
        <span className="text-on-surface-variant" title={formatTimestamp(r.createdAt)}>
          {formatRelativeTime(r.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Khôi phục"
      onRefresh={() => {
        restoresQuery.refetch();
        statsQuery.refetch();
      }}
      isRefreshing={restoresQuery.isFetching}
    >
      <div className="flex flex-col gap-5">
        <PageHeader
          description="Khôi phục CSDL từ bản sao lưu trên MinIO. Trước khi ghi đè, hệ thống luôn chụp snapshot an toàn của CSDL đích."
          actions={
            canWrite && (
              <Button variant="primary" icon="settings_backup_restore" onClick={() => setFormOpen(true)}>
                Khôi phục mới
              </Button>
            )
          }
        />
        {!statsQuery.isError && (
          <StatStrip
            items={
              stats && [
                { label: "Tổng lượt khôi phục", icon: "settings_backup_restore", value: stats.total },
                {
                  label: "Thành công",
                  icon: "check_circle",
                  tone: "success",
                  value: stats.completed,
                  hint: stats.successRate !== null ? `${stats.successRate}%` : undefined,
                },
                { label: "Thất bại", icon: "error", tone: stats.failed > 0 ? "error" : "neutral", value: stats.failed },
                stats.running > 0
                  ? { label: "Đang chạy", icon: "sync", tone: "warning", value: stats.running }
                  : { label: "Thời gian TB", icon: "timer", tone: "tertiary", value: formatDuration(stats.avgDurationMs) },
              ]
            }
          />
        )}
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/restores/${r.id}`)}
          loading={restoresQuery.isPending}
          error={restoresQuery.error}
          onRetry={() => restoresQuery.refetch()}
          empty={
            <EmptyState
              icon="settings_backup_restore"
              title="Chưa có lượt khôi phục nào"
              description="Chọn một bản sao lưu để khôi phục vào CSDL cùng loại."
              action={
                canWrite && (
                  <Button variant="secondary" icon="add" onClick={() => setFormOpen(true)}>
                    Khôi phục mới
                  </Button>
                )
              }
            />
          }
          footer={data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={PAGE_SIZE} onPageChange={setPage} />}
        />
      </div>
      <CreateRestoreModal open={formOpen} initialBackupId={presetBackupId} onClose={closeForm} />
    </DashboardLayout>
  );
}
