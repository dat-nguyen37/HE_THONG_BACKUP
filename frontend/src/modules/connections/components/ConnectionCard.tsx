import { useNavigate } from "react-router-dom";
import { Connection } from "../../../shared/types";
import StatusBadge from "../../../shared/components/StatusBadge";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import Button, { IconButton } from "../../../shared/components/Button";
import { formatFileSize, formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { getDbTypeConfig } from "../../../shared/types";
import Icon from "../../../shared/components/Icon";
import { useDeleteConnection, useTestSavedConnection } from "../hooks/useConnections";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";

interface Props {
  connection: Connection;
  onEdit: (conn: Connection) => void;
  /** Chỉ admin được sửa */
  canEdit: boolean;
}

export default function ConnectionCard({ connection, onEdit, canEdit }: Props) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const testMutation = useTestSavedConnection();
  const deleteMutation = useDeleteConnection();
  const target = connection.uri ? "MongoDB URI" : `${connection.host}:${connection.port}`;

  function handleTest(e: React.MouseEvent) {
    e.stopPropagation();
    testMutation.mutate(connection.id, {
      onSuccess: (res) =>
        res.success
          ? toast.success(`${connection.name}: ${res.message}`)
          : toast.error(`${connection.name}: ${res.message}`),
      onError: (err) => toast.error(`${connection.name}: ${errorMessage(err, "Kiểm tra thất bại")}`),
    });
  }

  async function handleDelete(e: React.MouseEvent) {
    e.stopPropagation();
    const ok = await confirm({
      title: "Xoá kết nối?",
      message: (
        <>
          Kết nối <b className="text-on-surface">{connection.name}</b> và lịch sao lưu của nó sẽ bị xoá. Các bản sao lưu đã có trên MinIO vẫn được giữ.
        </>
      ),
      confirmLabel: "Xoá kết nối",
    });
    if (!ok) return;
    deleteMutation.mutate(connection.id, {
      onSuccess: () => toast.success(`Đã xoá kết nối "${connection.name}"`),
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => navigate(`/connections/${connection.id}`)}
      onKeyDown={(e) => e.key === "Enter" && navigate(`/connections/${connection.id}`)}
      className="group bg-surface-container-low border border-outline-variant rounded-lg shadow-card p-4 flex flex-col gap-3 min-w-0 cursor-pointer transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 hover:border-outline/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${getDbTypeConfig(connection.type).color}1f`, color: getDbTypeConfig(connection.type).color }}
          >
            <Icon name="database" size={22} />
          </span>
          <div className="min-w-0">
            <h3 className="text-headline-sm text-on-surface truncate" title={connection.name}>
              {connection.name}
            </h3>
            <DbTypeTag type={connection.type} />
          </div>
        </div>
        {canEdit && (
          <div className="flex -mr-1.5 -mt-1 opacity-60 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
            <IconButton
              icon="edit"
              label={`Sửa ${connection.name}`}
              size="sm"
              onClick={() => onEdit(connection)}
            />
            <IconButton
              icon="delete"
              label={`Xoá ${connection.name}`}
              size="sm"
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={handleDelete}
            />
          </div>
        )}
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-body-sm">
        <dt className="text-outline">Máy chủ</dt>
        <dd className="text-on-surface-variant font-mono truncate" title={target}>
          {target}
        </dd>
        <dt className="text-outline">CSDL</dt>
        <dd className="text-on-surface-variant font-mono truncate" title={connection.databaseName}>
          {connection.databaseName}
        </dd>
        <dt className="text-outline">Dung lượng</dt>
        <dd
          className="text-on-surface-variant tabular-nums truncate"
          title={connection.sizeCheckedAt ? `Đo lúc ${formatTimestamp(connection.sizeCheckedAt)}` : "Bấm kiểm tra kết nối để đo"}
        >
          {connection.sizeBytes !== null ? formatFileSize(connection.sizeBytes) : "—"}
        </dd>
      </dl>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant mt-auto">
        <div className="flex items-center gap-2 min-w-0">
          <StatusBadge status={connection.status} />
          <span className="text-body-sm text-outline truncate" title={formatTimestamp(connection.lastPingAt)}>
            {connection.lastPingAt
              ? `${formatRelativeTime(connection.lastPingAt)}${connection.lastPingMs ? ` · ${connection.lastPingMs} ms` : ""}`
              : "Chưa kiểm tra"}
          </span>
        </div>
        <Button size="sm" variant="ghost" icon="power" loading={testMutation.isPending} onClick={handleTest}>
          Kiểm tra
        </Button>
      </div>
    </div>
  );
}
