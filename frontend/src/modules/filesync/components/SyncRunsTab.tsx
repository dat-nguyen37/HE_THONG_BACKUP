import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Job, JobFile, filesyncApi } from "../../../services/filesyncApi";
import { useSyncRuns, useSyncRun } from "../hooks/useFileSync";
import DataTable, { Column } from "../../../shared/components/DataTable";
import Pagination from "../../../shared/components/Pagination";
import StatusBadge from "../../../shared/components/StatusBadge";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import LogViewer from "../../../shared/components/LogViewer";
import Icon from "../../../shared/components/Icon";
import { InfoItem } from "../../../shared/components/Card";
import { EmptyState, ErrorState, LoadingBlock, ProgressBar, Spinner } from "../../../shared/components/States";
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
  const queryClient = useQueryClient();
  const [streamedRun, setStreamedRun] = useState<(Job & { files: JobFile[] }) | null>(null);
  const [streamFailed, setStreamFailed] = useState(false);
  // Chỉ dùng HTTP GET / polling khi SSE gặp sự cố (tránh nhân đôi request song song với SSE)
  const runQuery = useSyncRun(id, { enabled: !!id && streamFailed, enablePolling: streamFailed });

  // Khi modal mở, kích hoạt stream SSE nhận cập nhật nhẹ từ RAM (không poll song song)
  useEffect(() => {
    setStreamedRun(null);
    setStreamFailed(false);
    if (!id) {
      return;
    }
    const closeStream = filesyncApi.streamRun(
      id,
      (data) => {
        setStreamFailed(false);
        setStreamedRun(data);
        if (data.status !== "running") {
          queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] });
          queryClient.invalidateQueries({ queryKey: ["filesync", "runs"] });
        }
      },
      () => setStreamFailed(true),
    );
    return () => {
      closeStream();
    };
  }, [id, queryClient]);

  const run = streamedRun || runQuery.data;

  // Khi fallback polling nhận trạng thái đã kết thúc, làm mới luôn danh sách công việc & lịch sử
  useEffect(() => {
    if (runQuery.data && runQuery.data.status !== "running") {
      queryClient.invalidateQueries({ queryKey: ["filesync", "job-configs"] });
      queryClient.invalidateQueries({ queryKey: ["filesync", "runs"] });
    }
  }, [runQuery.data, queryClient]);

  // Cập nhật thời gian chạy realtime mỗi 1s khi đang chạy
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (run?.status !== "running") return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [run?.status]);

  const liveDuration =
    run?.status === "running" && run?.started_at
      ? Math.max(0, now - new Date(run.started_at).getTime())
      : (run?.duration ?? null);

  // Tính tổng tiến độ % từ server (chính xác kể cả khi backend giới hạn số file hiển thị trong mảng files)
  const totalBytes =
    run?.total_bytes ??
    run?.files?.reduce((sum, f) => sum + (f.file_size || 0), 0) ??
    0;
  const currentTransferredBytes =
    run?.transferred_bytes ??
    run?.files?.reduce((sum, f) => {
      if (f.status === "completed") return sum + (f.file_size || 0);
      return sum + (f.transferred_bytes || 0);
    }, 0) ??
    0;
  const overallPercent = totalBytes > 0 ? Math.min(100, Math.round((currentTransferredBytes / totalBytes) * 100)) : 0;

  return (
    <Modal open={!!id} onClose={onClose} size="lg" title={run?.job_name || "Chi tiết lần đồng bộ"} footer={<Button onClick={onClose}>Đóng</Button>}>
      {!run ? (
        runQuery.isError ? (
          <ErrorState message={runQuery.error instanceof Error ? runQuery.error.message : undefined} onRetry={() => runQuery.refetch()} />
        ) : (
          <LoadingBlock />
        )
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <StatusBadge status={run.status} />
              <span className="text-body-sm text-on-surface-variant">Thời gian chạy {formatDuration(liveDuration)}</span>
            </div>
            {run.status === "running" && (
              <span className="inline-flex items-center gap-1.5 text-body-sm text-primary font-medium">
                <Spinner size={14} /> Đang đồng bộ thời gian thực
              </span>
            )}
          </div>

          {/* Thanh tiến độ tổng thể */}
          {run.status === "running" && totalBytes > 0 && (
            <div className="p-3 bg-surface-container-low rounded-lg border border-outline-variant flex flex-col gap-2">
              <div className="flex items-center justify-between text-body-sm">
                <span className="font-medium text-on-surface">Tiến độ tổng thể</span>
                <span className="text-on-surface-variant font-mono tabular-nums">
                  {formatFileSize(currentTransferredBytes)} / {formatFileSize(totalBytes)} ({overallPercent}%)
                </span>
              </div>
              <ProgressBar value={overallPercent} tone={run.failed_files > 0 ? "warning" : "primary"} />
            </div>
          )}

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
              <p className="text-label-md text-on-surface-variant font-medium">
                {run.total_files > run.files.length
                  ? `Danh sách file (${run.files.length} gần nhất / ${run.total_files} tổng)`
                  : `Danh sách file (${run.files.length})`}
              </p>
              <ul className="max-h-72 overflow-y-auto rounded-md border border-outline-variant divide-y divide-outline-variant bg-surface-container-lowest">
                {run.files.map((f, idx) => {
                  const isDone = f.status === "completed";
                  const isRunning = f.status === "running" || f.status === "transferring";
                  const isFailed = f.status === "failed";
                  const transferred = isDone ? f.file_size : (f.transferred_bytes || 0);
                  const filePct = f.file_size > 0 ? Math.min(100, Math.round((transferred / f.file_size) * 100)) : (isDone ? 100 : 0);

                  return (
                    <li key={f.id || idx} className="flex flex-col gap-1.5 p-3 text-body-sm">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isDone ? (
                          <Icon name="check_circle" size={18} className="text-success shrink-0" />
                        ) : isRunning ? (
                          <Spinner size={16} className="shrink-0" />
                        ) : isFailed ? (
                          <Icon name="error" size={18} className="text-error shrink-0" />
                        ) : (
                          <Icon name="schedule" size={18} className="text-outline shrink-0" />
                        )}

                        <span className="flex-1 min-w-0 font-mono text-on-surface truncate" title={f.file_name}>
                          {f.file_name}
                        </span>

                        {isFailed && f.error_message && (
                          <span className="text-error truncate max-w-[40%]" title={f.error_message}>
                            {f.error_message}
                          </span>
                        )}

                        <span className="text-on-surface-variant tabular-nums font-mono shrink-0">
                          {isRunning ? (
                            <span className="text-primary font-medium">
                              {formatFileSize(transferred)} / {formatFileSize(f.file_size)} ({filePct}%)
                            </span>
                          ) : (
                            formatFileSize(f.file_size)
                          )}
                        </span>
                      </div>

                      {/* Thanh progress riêng cho file đang truyền */}
                      {isRunning && (
                        <div className="pl-7 pr-1">
                          <ProgressBar value={filePct} tone="primary" />
                        </div>
                      )}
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
