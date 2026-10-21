import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { TestConnectionResult, getDbTypeConfig } from "../../../shared/types";
import { useConnection, useDeleteConnection, useTestSavedConnection } from "../hooks/useConnections";
import ConnectionFormModal from "../components/ConnectionFormModal";
import PageHeader from "../../../shared/components/PageHeader";
import Card, { InfoItem } from "../../../shared/components/Card";
import Button from "../../../shared/components/Button";
import StatusBadge from "../../../shared/components/StatusBadge";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import Icon from "../../../shared/components/Icon";
import { ErrorState, Skeleton } from "../../../shared/components/States";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatFileSize, formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { cn } from "../../../shared/utils/cn";

const BACK = { to: "/connections", label: "Kết nối CSDL" };

export default function ConnectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();

  const connectionQuery = useConnection(id!);
  const deleteMutation = useDeleteConnection();
  const testMutation = useTestSavedConnection();
  const [testResult, setTestResult] = useState<TestConnectionResult | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const connection = connectionQuery.data;

  function handleTest() {
    if (!id) return;
    setTestResult(null);
    testMutation.mutate(id, {
      onSuccess: (res) => setTestResult(res),
      onError: (err) => setTestResult({ success: false, message: errorMessage(err, "Kiểm tra thất bại") }),
    });
  }

  async function handleDelete() {
    if (!id || !connection) return;
    const ok = await confirm({
      title: "Xoá kết nối?",
      message: (
        <>
          Kết nối <b className="text-on-surface">{connection.name}</b> và lịch sao lưu của nó sẽ bị xoá. Các bản sao lưu đã có trên MinIO
          vẫn được giữ.
        </>
      ),
      confirmLabel: "Xoá kết nối",
    });
    if (!ok) return;
    deleteMutation.mutate(id, {
      onSuccess: () => {
        toast.success(`Đã xoá kết nối "${connection.name}"`);
        navigate("/connections");
      },
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  if (connectionQuery.isPending) {
    return (
      <DashboardLayout title="Kết nối CSDL">
        <div className="flex flex-col gap-5">
          <PageHeader back={BACK} />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (connectionQuery.isError || !connection) {
    return (
      <DashboardLayout title="Kết nối CSDL">
        <PageHeader back={BACK} />
        <ErrorState
          title="Không tìm thấy kết nối"
          message={connectionQuery.error instanceof Error ? connectionQuery.error.message : undefined}
          onRetry={() => connectionQuery.refetch()}
        />
      </DashboardLayout>
    );
  }

  const cfg = getDbTypeConfig(connection.type);

  return (
    <DashboardLayout title="Kết nối CSDL" onRefresh={() => connectionQuery.refetch()} isRefreshing={connectionQuery.isFetching}>
      <div className="flex flex-col gap-5">
        <PageHeader
          back={BACK}
          title={
            <span className="flex flex-wrap items-center gap-3">
              {connection.name}
              <StatusBadge status={connection.status} />
            </span>
          }
          description={<DbTypeTag type={connection.type} />}
          actions={
            <>
              <Button icon="power" onClick={handleTest} loading={testMutation.isPending}>
                Kiểm tra kết nối
              </Button>
              {canWrite && (
                <>
                  <Button icon="edit" onClick={() => setEditOpen(true)}>
                    Sửa
                  </Button>
                  <Button variant="danger" icon="delete" onClick={handleDelete} loading={deleteMutation.isPending}>
                    Xoá
                  </Button>
                </>
              )}
            </>
          }
        />

        {testResult && (
          <div
            role="status"
            className={cn(
              "flex items-start gap-2.5 rounded-md border px-4 py-3 text-body-md",
              testResult.success ? "border-success/30 bg-success/10" : "border-error/30 bg-error/10",
            )}
          >
            <Icon name={testResult.success ? "check_circle" : "error"} size={20} className={testResult.success ? "text-success" : "text-error"} />
            <span className="flex-1 text-on-surface break-words">{testResult.message}</span>
            {testResult.latencyMs !== undefined && <span className="text-body-sm text-on-surface-variant tabular-nums">{testResult.latencyMs} ms</span>}
          </div>
        )}

        {connection.errorMessage && connection.status !== "connected" && (
          <ErrorState variant="inline" title="Lỗi lần kiểm tra gần nhất" message={connection.errorMessage} />
        )}

        <Card>
          <dl className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-5">
            <InfoItem label="Loại CSDL">{cfg.label}</InfoItem>
            {connection.uri ? (
              <InfoItem label="Kết nối qua" mono>
                MongoDB URI
              </InfoItem>
            ) : (
              <InfoItem label="Máy chủ" mono>
                {connection.host}:{connection.port}
              </InfoItem>
            )}
            <InfoItem label="Tài khoản" mono>
              {connection.username || "—"}
            </InfoItem>
            <InfoItem label="Tên CSDL" mono>
              {connection.databaseName}
            </InfoItem>
            <InfoItem label="Kiểm tra lần cuối">
              <span title={formatTimestamp(connection.lastPingAt)}>{connection.lastPingAt ? formatRelativeTime(connection.lastPingAt) : "Chưa kiểm tra"}</span>
            </InfoItem>
            <InfoItem label="Độ trễ">{connection.lastPingMs ? `${connection.lastPingMs} ms` : "—"}</InfoItem>
            <InfoItem label="Dung lượng CSDL">
              {connection.sizeBytes !== null ? (
                <span title={connection.sizeCheckedAt ? `Đo lúc ${formatTimestamp(connection.sizeCheckedAt)}` : undefined}>
                  {formatFileSize(connection.sizeBytes)}
                  {connection.sizeCheckedAt && <span className="text-outline"> · {formatRelativeTime(connection.sizeCheckedAt)}</span>}
                </span>
              ) : (
                "Chưa đo — bấm Kiểm tra kết nối"
              )}
            </InfoItem>
            <InfoItem label="Tạo lúc">{formatTimestamp(connection.createdAt)}</InfoItem>
            <InfoItem label="Cập nhật">{formatTimestamp(connection.updatedAt)}</InfoItem>
          </dl>
        </Card>
      </div>

      <ConnectionFormModal open={editOpen} editingConnection={connection} onClose={() => setEditOpen(false)} />
    </DashboardLayout>
  );
}
