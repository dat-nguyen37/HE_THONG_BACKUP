import { useState } from "react";
import { Job } from "../../../services/filesyncApi";
import { useSyncRuns, useSyncRun } from "../hooks/useFileSync";
import DataTable, { Column } from "../../../shared/components/DataTable";
import Pagination from "../../../shared/components/Pagination";
import StatusBadge from "../../../shared/components/StatusBadge";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import LogViewer from "../../../shared/components/LogViewer";
import Icon from "../../../shared/components/Icon";
import { InfoItem } from "../../../shared/components/Card";
import { EmptyState, ErrorState, LoadingBlock } from "../../../shared/components/States";
import { Metric } from "./SyncResultModal";
import { formatDuration, formatFileSize, formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";

const PAGE_SIZE = 20;

export default function SyncRunsTab() {
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const runsQuery = useSyncRuns(page, PAGE_SIZE);
  const runs = runsQuery.data?.data;
  const pg = runsQuery.data?.pagination;

  const columns: Column<Job>[] = [
    {
      key: "job",
      header: "Công việc",
      primary: true,
      render: (r) => (
        <div className="min-w-0">
          <p className="text-on-surface truncate">{r.job_name || "Đồng bộ file"}</p>
          <p className="text-body-sm text-on-surface-variant truncate">
            {r.source_name ?? "Nguồn"} <span className="text-outline">→</span> {r.dest_name ?? "Đích"}
          </p>
        </div>
      ),
    },
    { key: "status", header: "Trạng thái", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "files",
      header: "File",
      align: "right",
      render: (r) => (
        <span>
          {r.success_files}/{r.total_files}
          {r.failed_files > 0 && <span className="text-error ml-1">· {r.failed_files} lỗi</span>}
        </span>
      ),
    },
    { key: "duration", header: "Thời gian chạy", align: "right", hideOnMobile: true, render: (r) => formatDuration(r.duration ?? null) },
    {
      key: "started",
      header: "Bắt đầu",
      align: "right",
      render: (r) => <span title={formatTimestamp(r.started_at)}>{formatRelativeTime(r.started_at)}</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-md text-on-surface-variant">Mỗi lần chạy (thủ công hoặc theo lịch) — bấm một dòng để xem từng file và nhật ký.</p>
      <DataTable
        columns={columns}
        rows={runs}
        rowKey={(r) => r.id}
        onRowClick={(r) => setOpenId(r.id)}
        loading={runsQuery.isPending}
        error={runsQuery.error}
        onRetry={() => runsQuery.refetch()}
        empty={<EmptyState compact icon="history" title="Chưa có lần đồng bộ nào" description="Lịch sử xuất hiện sau khi chạy một công việc đồng bộ." />}
        footer={pg && <Pagination page={pg.page} totalPages={pg.total_pages} total={pg.total} pageSize={pg.limit} onPageChange={setPage} />}
      />
      <RunDetailModal id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

export function RunDetailModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const runQuery = useSyncRun(id);
  const run = runQuery.data;

  return (
    <Modal open={!!id} onClose={onClose} size="lg" title={run?.job_name || "Chi tiết lần đồng bộ"} footer={<Button onClick={onClose}>Đóng</Button>}>
      {runQuery.isPending ? (
        <LoadingBlock />
      ) : runQuery.isError || !run ? (
        <ErrorState message={runQuery.error instanceof Error ? runQuery.error.message : undefined} onRetry={() => runQuery.refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={run.status} />
            <span className="text-body-sm text-on-surface-variant">Thời gian chạy {formatDuration(run.duration ?? null)}</span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoItem label="Nguồn">
              {run.source_name ?? "—"} <span className="font-mono text-body-sm text-on-surface-variant">{run.source_path ?? "/"}</span>
            </InfoItem>
            <InfoItem label="Đích">
              {run.dest_name ?? "—"} <span className="font-mono text-body-sm text-on-surface-variant">{run.dest_path ?? "/"}</span>
            </InfoItem>
            <InfoItem label="Bắt đầu">{formatTimestamp(run.started_at)}</InfoItem>
            <InfoItem label="Kết thúc">{run.completed_at ? formatTimestamp(run.completed_at) : "Đang chạy…"}</InfoItem>
          </dl>

          <dl className="grid grid-cols-3 gap-3">
            <Metric label="Tổng số file" value={run.total_files} />
            <Metric label="Thành công" value={run.success_files} tone="text-success" />
            <Metric label="Lỗi" value={run.failed_files} tone={run.failed_files > 0 ? "text-error" : undefined} />
          </dl>

          {run.errors && run.errors.length > 0 && <LogViewer title="Lỗi" lines={run.errors.map((text) => ({ text, level: "error" }))} maxHeight={160} />}

          {run.files && run.files.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-label-md text-on-surface-variant">File đã xử lý ({run.files.length})</p>
              <ul className="max-h-60 overflow-y-auto rounded-md border border-outline-variant divide-y divide-outline-variant">
                {run.files.map((f) => {
                  const ok = f.status === "completed";
                  return (
                    <li key={f.id} className="flex items-center gap-2.5 px-3 py-2 text-body-sm">
                      <Icon name={ok ? "check_circle" : "error"} size={16} className={ok ? "text-success" : "text-error"} />
                      <span className="flex-1 min-w-0 font-mono text-on-surface truncate" title={f.file_name}>
                        {f.file_name}
                      </span>
                      {f.error_message && (
                        <span className="text-error truncate max-w-[40%]" title={f.error_message}>
                          {f.error_message}
                        </span>
                      )}
                      <span className="text-on-surface-variant tabular-nums shrink-0">{formatFileSize(f.file_size)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {run.logs && run.logs.length > 0 && <LogViewer title="Nhật ký" lines={run.logs} maxHeight={280} follow />}
        </div>
      )}
    </Modal>
  );
}
