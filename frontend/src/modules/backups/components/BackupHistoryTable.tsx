import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Backup } from "../../../services/backupsApi";
import { Connection } from "../../../services/connectionsApi";
import { useBackups } from "../hooks/useBackups";
import DataTable, { Column } from "../../../shared/components/DataTable";
import Pagination from "../../../shared/components/Pagination";
import StatusBadge from "../../../shared/components/StatusBadge";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import { Select } from "../../../shared/components/Field";
import { EmptyState } from "../../../shared/components/States";
import { CardHeader } from "../../../shared/components/Card";
import { formatDuration, formatFileSize, formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { BACKUP_TYPE_LABEL } from "../constants";

const STATUS_FILTERS = [
  { value: "", label: "Mọi trạng thái" },
  { value: "completed", label: "Hoàn thành" },
  { value: "failed", label: "Thất bại" },
  { value: "cancelled", label: "Đã huỷ" },
];

export default function BackupHistoryTable({ connections }: { connections: Connection[] | undefined }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [connectionId, setConnectionId] = useState("");
  const [status, setStatus] = useState("");
  const query = useBackups({ page, limit: pageSize, connectionId: connectionId || undefined, status: status || undefined });
  const data = query.data;
  const filtered = !!connectionId || !!status;

  const columns: Column<Backup>[] = [
    {
      key: "db",
      header: "CSDL",
      primary: true,
      render: (b) => (
        <div className="min-w-0">
          <p className="text-on-surface truncate">{b.connectionName}</p>
          <DbTypeTag type={b.connectionType} />
        </div>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      render: (b) => <StatusBadge status={b.status} title={b.errorMessage ?? undefined} />,
    },
    { key: "type", header: "Kiểu", hideOnMobile: true, render: (b) => <span className="text-on-surface-variant">{BACKUP_TYPE_LABEL[b.type] ?? b.type}</span> },
    { key: "size", header: "Dung lượng", align: "right", render: (b) => (b.fileSize ? formatFileSize(b.fileSize) : "—") },
    { key: "duration", header: "Thời gian", align: "right", hideOnMobile: true, render: (b) => formatDuration(b.durationMs) },
    {
      key: "at",
      header: "Lúc",
      align: "right",
      render: (b) => (
        <span className="text-on-surface-variant" title={formatTimestamp(b.startedAt)}>
          {formatRelativeTime(b.startedAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <CardHeader title="Lịch sử sao lưu" description={data ? `${data.total} bản` : undefined} />
        <div className="flex flex-wrap gap-2">
          <Select
            aria-label="Lọc theo CSDL"
            value={connectionId}
            onChange={(e) => {
              setConnectionId(e.target.value);
              setPage(1);
            }}
            className="w-48"
          >
            <option value="">Mọi CSDL</option>
            {connections?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Lọc theo trạng thái"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="w-40"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(b) => b.id}
        onRowClick={(b) => navigate(`/backups/${b.id}`)}
        loading={query.isPending}
        error={query.error}
        onRetry={() => query.refetch()}
        empty={
          <EmptyState
            compact
            icon={filtered ? "filter_alt_off" : "backup"}
            title={filtered ? "Không có bản sao lưu khớp bộ lọc" : "Chưa có bản sao lưu nào"}
            description={filtered ? undefined : "Chọn CSDL ở trên và bấm Sao lưu ngay."}
          />
        }
        footer={
          data && (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(n) => {
                setPageSize(n);
                setPage(1);
              }}
            />
          )
        }
      />
    </div>
  );
}
