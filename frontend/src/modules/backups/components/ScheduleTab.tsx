import { useState } from "react";
import { Connection } from "../../../services/connectionsApi";
import { Schedule } from "../../../services/schedulesApi";
import { useAllSchedules, useDeleteSchedule, useToggleSchedule } from "../hooks/useBackups";
import { useJobConfigs } from "../../filesync/hooks/useFileSync";
import ScheduleFormModal from "./ScheduleFormModal";
import DataTable, { Column } from "../../../shared/components/DataTable";
import Pagination from "../../../shared/components/Pagination";
import Tabs from "../../../shared/components/Tabs";
import Button, { IconButton } from "../../../shared/components/Button";
import StatusBadge from "../../../shared/components/StatusBadge";
import Icon from "../../../shared/components/Icon";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import { Switch } from "../../../shared/components/Field";
import { EmptyState } from "../../../shared/components/States";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { describeCron, formatNextRun, formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";

type Kind = "db" | "file";
const PAGE_SIZE = 10;

export default function ScheduleTab({ connections }: { connections: Connection[] | undefined }) {
  const schedulesQuery = useAllSchedules();
  const jobsQuery = useJobConfigs();
  const toggleMutation = useToggleSchedule();
  const deleteMutation = useDeleteSchedule();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();

  const [kind, setKind] = useState<Kind>("db");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);

  const all = schedulesQuery.data;
  const jobs = jobsQuery.data ?? [];
  const byKind = (k: Kind) => (all ?? []).filter((s) => (k === "file" ? s.type === "file" : s.type !== "file"));
  const list = byKind(kind);
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const pageRows = all ? list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : undefined;

  const jobName = (id: string | null) => jobs.find((j) => j.id === id)?.name ?? "Công việc đã xoá";

  async function handleDelete(s: Schedule) {
    const ok = await confirm({
      title: "Xoá lịch chạy?",
      message: (
        <>
          Lịch <b className="text-on-surface">{s.name}</b> sẽ không chạy nữa. Bản sao lưu đã có không bị ảnh hưởng.
        </>
      ),
      confirmLabel: "Xoá lịch",
    });
    if (!ok) return;
    deleteMutation.mutate(s.id, {
      onSuccess: () => toast.success(`Đã xoá lịch "${s.name}"`),
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  const columns: Column<Schedule>[] = [
    {
      key: "name",
      header: "Lịch",
      primary: true,
      render: (s) => (
        <div className="min-w-0">
          <p className="text-on-surface truncate">{s.name}</p>
          {s.type === "file" ? (
            <p className="text-body-sm text-on-surface-variant truncate">{jobName(s.filesyncJobId)}</p>
          ) : (
            <span className="flex items-center gap-2 min-w-0">
              <span className="text-body-sm text-on-surface-variant truncate">{s.connectionName ?? "CSDL đã xoá"}</span>
              {s.connectionType && <DbTypeTag type={s.connectionType} showLabel={false} />}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "cron",
      header: "Tần suất",
      render: (s) => (
        <div className="min-w-0">
          <p className="text-on-surface">{describeCron(s.cronExpression)}</p>
          <p className="text-body-sm font-mono text-outline">{s.cronExpression}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      render: (s) => {
        if (s.isRunning) {
          return <StatusBadge status="running" />;
        }
        if (!s.isActive) {
          return <StatusBadge status="inactive" />;
        }
        return (
          <div className="flex flex-col items-start gap-0.5">
            <StatusBadge status="pending" label="Đang chờ" />
            {!!s.retryAttempt && (
              <span className="inline-flex items-center gap-1 text-body-sm text-warning" title={s.lastErrorMessage ?? undefined}>
                <Icon name="replay" size={14} />
                Thử lại lần {s.retryAttempt}/3
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "last",
      header: "Lần chạy trước",
      render: (s) =>
        s.lastRunAt ? (
          <div className="flex flex-col items-start gap-0.5">
            <StatusBadge status={s.lastRunStatus} title={s.lastErrorMessage ?? undefined} />
            <span className="text-body-sm text-outline" title={formatTimestamp(s.lastRunAt)}>
              {formatRelativeTime(s.lastRunAt)}
              {s.consecutiveFailures > 1 && <span className="text-error"> · lỗi {s.consecutiveFailures} lần liền</span>}
            </span>
          </div>
        ) : (
          <span className="text-outline">{s.isRunning ? "Chưa có (đang chạy lần đầu)" : "Chưa có"}</span>
        ),
    },
    {
      key: "next",
      header: "Lần chạy tới",
      render: (s) => {
        if (!s.isActive) {
          return <span className="text-outline">—</span>;
        }
        const nextMs = s.nextRunAt ? new Date(s.nextRunAt).getTime() : null;
        const isOverdueText = s.isRunning && nextMs !== null && nextMs - Date.now() < -60_000;
        if (isOverdueText) {
          return <span className="text-body-sm text-primary">Đang thực hiện lượt này</span>;
        }
        return (
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-on-surface">{formatNextRun(s.nextRunAt)}</span>
            {s.nextRunAt && <span className="text-body-sm text-outline">{formatTimestamp(s.nextRunAt)}</span>}
          </div>
        );
      },
    },
    {
      key: "actions",
      header: <span className="sr-only">Thao tác</span>,
      align: "right",
      hideOnMobile: !canWrite,
      render: (s) =>
        canWrite ? (
          <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Switch
              checked={s.isActive}
              ariaLabel={s.isActive ? `Tắt lịch ${s.name}` : `Bật lịch ${s.name}`}
              onChange={() =>
                toggleMutation.mutate(s.id, {
                  onSuccess: (res) => toast.success(res?.isActive ? `Đã bật "${s.name}"` : `Đã tắt "${s.name}"`),
                  onError: (err) => toast.error(errorMessage(err, "Không đổi được trạng thái")),
                })
              }
            />
            <IconButton icon="delete" label={`Xoá lịch ${s.name}`} size="sm" variant="danger" onClick={() => handleDelete(s)} />
          </div>
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<Kind>
          variant="segment"
          tabs={[
            { key: "db", label: "Sao lưu CSDL", icon: "backup", count: all ? byKind("db").length : undefined },
            { key: "file", label: "Đồng bộ file", icon: "sync_alt", count: all ? byKind("file").length : undefined },
          ]}
          active={kind}
          onChange={(k) => {
            setKind(k);
            setPage(1);
          }}
        />
        {canWrite && (
          <Button variant="primary" icon="add" onClick={() => setFormOpen(true)}>
            Tạo lịch
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(s) => s.id}
        loading={schedulesQuery.isPending}
        error={schedulesQuery.error}
        onRetry={() => schedulesQuery.refetch()}
        empty={
          <EmptyState
            compact
            icon="schedule"
            title={kind === "db" ? "Chưa có lịch sao lưu CSDL" : "Chưa có lịch đồng bộ file"}
            description="Lịch chạy theo giờ Việt Nam (Asia/Ho_Chi_Minh)."
            action={
              canWrite && (
                <Button size="sm" variant="secondary" icon="add" onClick={() => setFormOpen(true)}>
                  Tạo lịch
                </Button>
              )
            }
          />
        }
        footer={<Pagination page={page} totalPages={totalPages} total={list.length} pageSize={PAGE_SIZE} onPageChange={setPage} />}
      />

      <ScheduleFormModal open={formOpen} initialKind={kind} connections={connections ?? []} jobs={jobs} onClose={() => setFormOpen(false)} />
    </div>
  );
}
