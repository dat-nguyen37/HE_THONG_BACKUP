import { Link } from "react-router-dom";
import { Connection } from "../../../services/connectionsApi";
import Card, { CardHeader } from "../../../shared/components/Card";
import Button, { buttonClass } from "../../../shared/components/Button";
import { Field, Select } from "../../../shared/components/Field";
import StatusBadge from "../../../shared/components/StatusBadge";
import { Skeleton } from "../../../shared/components/States";
import { getDbTypeConfig } from "../../../shared/types";

interface Props {
  connections: Connection[] | undefined;
  selectedId: string;
  onSelect: (id: string) => void;
  onStart: () => void;
  isStarting: boolean;
  canWrite: boolean;
}

export default function QuickBackupCard({ connections, selectedId, onSelect, onStart, isStarting, canWrite }: Props) {
  const selected = connections?.find((c) => c.id === selectedId) ?? connections?.[0];

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader title="Sao lưu ngay" description="Dump → nén → tải lên MinIO → kiểm tra SHA-256. Bản sao lưu được giữ theo chính sách lưu giữ." />
      {!connections ? (
        <Skeleton className="h-9 w-full" />
      ) : connections.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-outline-variant px-4 py-3">
          <p className="text-body-md text-on-surface-variant">Chưa có kết nối CSDL nào.</p>
          <Link to="/connections" className={buttonClass("secondary", "sm")}>
            Thêm kết nối
          </Link>
        </div>
      ) : (
        <div className="flex flex-col md:flex-row md:items-end gap-3">
          <Field label="CSDL" className="flex-1">
            {(id) => (
              <Select id={id} value={selected?.id ?? ""} onChange={(e) => onSelect(e.target.value)}>
                {connections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {getDbTypeConfig(c.type).label} · {c.databaseName}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {selected && (
            <div className="flex items-center gap-3 md:h-9 text-body-sm text-on-surface-variant min-w-0">
              <span className="font-mono truncate" title={selected.uri ? "MongoDB URI" : `${selected.host}:${selected.port}`}>
                {selected.uri ? "MongoDB URI" : `${selected.host}:${selected.port}`}
              </span>
              <StatusBadge status={selected.status} />
            </div>
          )}
          {canWrite && (
            <Button variant="primary" icon="backup" onClick={onStart} loading={isStarting} disabled={!selected} className="md:ml-auto">
              Sao lưu ngay
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
