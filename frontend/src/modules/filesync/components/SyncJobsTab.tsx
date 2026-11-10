import { useState } from "react";
import { JobConfig, SyncResult } from "../../../services/filesyncApi";
import { useSources, useJobConfigs, useDeleteJobConfig, useToggleJobConfig, useRunSyncJob, useSyncRuns } from "../hooks/useFileSync";
import SyncJobFormModal from "./SyncJobFormModal";
import SyncResultModal from "./SyncResultModal";
import { RunDetailModal } from "./SyncRunsTab";
import Button, { IconButton } from "../../../shared/components/Button";
import StatusBadge, { Badge } from "../../../shared/components/StatusBadge";
import { Switch } from "../../../shared/components/Field";
import { EmptyState, ErrorState, Skeleton } from "../../../shared/components/States";
import Icon from "../../../shared/components/Icon";
import Modal from "../../../shared/components/Modal";
import LogViewer from "../../../shared/components/LogViewer";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { conflictLabel } from "../constants";

export default function SyncJobsTab() {
  const sourcesQuery = useSources();
  const jobsQuery = useJobConfigs();
  const deleteMutation = useDeleteJobConfig();
  const toggleMutation = useToggleJobConfig();
  const runMutation = useRunSyncJob();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<JobConfig | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [result, setResult] = useState<{ result: SyncResult; jobName: string } | null>(null);
  const [logsJob, setLogsJob] = useState<JobConfig | null>(null);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);

  const runsQuery = useSyncRuns(1, 10);
  const activeRuns = runsQuery.data?.data ?? [];

  const sources = sourcesQuery.data ?? [];
  const jobs = jobsQuery.data;
  const sourceName = (id: string) => sources.find((s) => s.id === id)?.name ?? "Kho đã xoá";

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function handleRun(job: JobConfig) {
    setRunningId(job.id);
    runMutation.mutate(job.id, {
      onSuccess: (res: any) => {
        toast.success(`Đã khởi động đồng bộ cho "${job.name}"`);
        const runId = res?.runId || res?.data?.runId;
        if (runId) {
          setActiveRunId(runId);
        }
      },
      onError: (err) => toast.error(`${job.name}: ${errorMessage(err, "Không thể khởi động đồng bộ")}`),
      onSettled: () => setRunningId(null),
    });
  }

  async function handleDelete(job: JobConfig) {
    const ok = await confirm({
      title: "Xoá công việc đồng bộ?",
      message: (
        <>
          <b className="text-on-surface">{job.name}</b> và lịch chạy tự động của nó sẽ bị xoá. File đã chép ở đích được giữ nguyên.
        </>
      ),
      confirmLabel: "Xoá",
    });
    if (!ok) return;
    deleteMutation.mutate(job.id, {
      onSuccess: () => toast.success(`Đã xoá "${job.name}"`),
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  if (jobsQuery.isError && !jobs) {
    return <ErrorState message={errorMessage(jobsQuery.error)} onRetry={() => jobsQuery.refetch()} />;
  }

  const notEnoughTargets = sourcesQuery.isSuccess && sources.length < 1;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-md text-on-surface-variant">Mỗi công việc chép file từ một thư mục nguồn sang một thư mục đích.</p>
        {canWrite && (
          <Button variant="primary" icon="add" onClick={openAdd} disabled={notEnoughTargets} title={notEnoughTargets ? "Thêm kho lưu trữ đích trước" : undefined}>
            Tạo công việc
          </Button>
        )}
      </div>

      {!jobs ? (
        <div className="flex flex-col gap-3">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-surface-container-low border border-outline-variant rounded-lg shadow-card">
          <EmptyState
            icon="sync_alt"
            title="Chưa có công việc đồng bộ"
            description={notEnoughTargets ? "Thêm kho lưu trữ đích ở tab bên cạnh trước." : "Tạo công việc để chép file định kỳ giữa các máy."}
            action={
              canWrite &&
              !notEnoughTargets && (
                <Button variant="primary" icon="add" onClick={openAdd}>
                  Tạo công việc
                </Button>
              )
            }
          />
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {jobs.map((job) => {
            const currentRunningRun = activeRuns.find(
              (r) => (r.job_id === job.id || r.job_name === job.name) && r.status === "running"
            );
            const targetRunId = job.last_run_id || currentRunningRun?.id;
            const isCurrentlyRunning = runningId === job.id || job.last_status === "running" || currentRunningRun?.status === "running";

            return (
              <li key={job.id} className="bg-surface-container-low border border-outline-variant rounded-lg shadow-card p-4 flex flex-col gap-3 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-headline-sm text-on-surface truncate">{job.name}</h3>
                      {!job.is_active && <Badge tone="neutral">Đang tắt</Badge>}
                    </div>
                    <p className="flex flex-wrap items-center gap-1.5 text-body-sm text-on-surface-variant min-w-0">
                      <span className="text-on-surface">{sourceName(job.source_id)}</span>
                      <span className="font-mono truncate">{job.source_path}</span>
                      <Icon name="arrow_forward" size={16} className="text-outline" />
                      <span className="text-on-surface">{sourceName(job.dest_id)}</span>
                      <span className="font-mono truncate">{job.dest_path}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {canWrite && (
                      <>
                        {targetRunId && (
                          <Button
                            size="sm"
                            variant={isCurrentlyRunning ? "primary" : "secondary"}
                            icon="visibility"
                            onClick={() => setActiveRunId(targetRunId)}
                          >
                            {isCurrentlyRunning ? "Xem tiến độ" : "Xem chi tiết"}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          icon="play_arrow"
                          loading={isCurrentlyRunning}
                          disabled={isCurrentlyRunning || (!!runningId && runningId !== job.id)}
                          onClick={() => handleRun(job)}
                        >
                          {isCurrentlyRunning ? "Đang chạy" : "Chạy ngay"}
                        </Button>
                        <IconButton
                          icon="edit"
                          label={`Sửa ${job.name}`}
                          size="sm"
                          onClick={() => {
                            setEditing(job);
                            setFormOpen(true);
                          }}
                        />
                        <IconButton icon="delete" label={`Xoá ${job.name}`} size="sm" variant="danger" onClick={() => handleDelete(job)} />
                      </>
                    )}
                  </div>
                </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-body-sm">
                <span className="text-on-surface-variant">
                  Kiểu file:{" "}
                  {job.file_types.some((t) => t !== "*") ? (
                    <span className="font-mono text-on-surface">{job.file_types.filter((t) => t !== "*").join(", ")}</span>
                  ) : (
                    <span className="text-on-surface">mọi file</span>
                  )}
                </span>
                <span className="text-on-surface-variant">
                  Trùng tên: <span className="text-on-surface">{conflictLabel(job.conflict_strategy)}</span>
                </span>
                {job.delete_after_sync && (
                  <span className="inline-flex items-center gap-1 text-warning">
                    <Icon name="warning" size={16} />
                    Xoá file nguồn sau khi chép
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline-variant">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  {job.last_status ? (
                    <>
                      <StatusBadge status={job.last_status} />
                      <span className="text-body-sm text-outline" title={formatTimestamp(job.last_run_at)}>
                        {formatRelativeTime(job.last_run_at)}
                      </span>
                      {targetRunId ? (
                        <button
                          type="button"
                          onClick={() => setActiveRunId(targetRunId)}
                          className="text-body-sm text-primary hover:underline font-medium inline-flex items-center gap-1 ml-1"
                        >
                          <Icon name="visibility" size={15} />
                          {isCurrentlyRunning ? "Xem tiến độ realtime" : "Xem chi tiết"}
                        </button>
                      ) : (
                        job.last_logs?.length > 0 && (
                          <button type="button" onClick={() => setLogsJob(job)} className="text-body-sm text-primary hover:underline">
                            Xem nhật ký
                          </button>
                        )
                      )}
                    </>
                  ) : (
                    <span className="text-body-sm text-outline">Chưa chạy lần nào</span>
                  )}
                </div>
                {canWrite && (
                  <Switch
                    checked={job.is_active}
                    onChange={() =>
                      toggleMutation.mutate(job.id, {
                        onError: (err) => toast.error(errorMessage(err, "Không đổi được trạng thái")),
                      })
                    }
                    ariaLabel={job.is_active ? `Tắt ${job.name}` : `Bật ${job.name}`}
                    disabled={toggleMutation.isPending && toggleMutation.variables === job.id}
                  />
                )}
              </div>
            </li>
          );
        })}
        </ul>
      )}

      <SyncJobFormModal open={formOpen} editing={editing} sources={sources} onClose={() => setFormOpen(false)} />
      <SyncResultModal result={result?.result ?? null} jobName={result?.jobName} onClose={() => setResult(null)} />
      <RunDetailModal id={activeRunId} onClose={() => setActiveRunId(null)} />
      <Modal open={!!logsJob} onClose={() => setLogsJob(null)} size="lg" title={`Nhật ký lần chạy gần nhất: ${logsJob?.name ?? ""}`}>
        {logsJob && <LogViewer lines={logsJob.last_logs ?? []} maxHeight={420} />}
      </Modal>
    </div>
  );
}
