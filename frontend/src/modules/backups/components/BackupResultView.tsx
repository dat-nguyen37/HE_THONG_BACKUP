import { useState } from "react";
import { Link } from "react-router-dom";
import { Backup } from "../../../services/backupsApi";
import Card, { CardHeader, InfoItem } from "../../../shared/components/Card";
import { buttonClass, IconButton } from "../../../shared/components/Button";
import { ErrorState } from "../../../shared/components/States";
import { getDbTypeConfig } from "../../../shared/types";
import { formatDuration, formatFileSize, formatTimestamp, shortHash } from "../../../shared/utils/format";
import { BACKUP_TYPE_LABEL } from "../constants";

export default function BackupResultView({ backup }: { backup: Backup }) {
  const isSuccess = backup.status === "completed";

  return (
    <div className="flex flex-col gap-4">
      {backup.status === "failed" && <ErrorState variant="inline" title="Sao lưu thất bại" message={backup.errorMessage || "Không có thông tin lỗi."} />}
      {backup.status === "cancelled" && (
        <div className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 text-body-md text-on-surface-variant">
          Bản sao lưu này đã bị huỷ; file tạm đã được dọn.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="flex flex-col gap-4">
          <CardHeader title="Thông tin" icon="info" />
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
            <InfoItem label="CSDL">{backup.connectionName}</InfoItem>
            <InfoItem label="Loại">{getDbTypeConfig(backup.connectionType).label}</InfoItem>
            <InfoItem label="Kiểu">{BACKUP_TYPE_LABEL[backup.type] ?? backup.type}</InfoItem>
            <InfoItem label="Thời gian chạy">{formatDuration(backup.durationMs)}</InfoItem>
            <InfoItem label="Bắt đầu">{formatTimestamp(backup.startedAt)}</InfoItem>
            <InfoItem label="Kết thúc">{formatTimestamp(backup.completedAt)}</InfoItem>
          </dl>
        </Card>

        {isSuccess && (
          <Card className="flex flex-col gap-4">
            <CardHeader
              title="File sao lưu"
              icon="description"
              actions={
                <Link to={`/files/${backup.id}`} className={buttonClass("secondary", "sm")}>
                  Mở trong Kho lưu trữ
                </Link>
              }
            />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <InfoItem label="Tên file" mono className="col-span-2">
                {backup.filename ?? "—"}
              </InfoItem>
              <InfoItem label="Dung lượng">{formatFileSize(backup.fileSize)}</InfoItem>
              <InfoItem label="SHA-256">{backup.checksum ? <Checksum value={backup.checksum} /> : "—"}</InfoItem>
            </dl>
          </Card>
        )}
      </div>
    </div>
  );
}

function Checksum({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex items-center gap-1 font-mono text-body-sm" title={value}>
      {shortHash(value, 8, 8)}
      <IconButton
        icon={copied ? "check" : "content_copy"}
        label={copied ? "Đã sao chép" : "Sao chép checksum"}
        size="sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          } catch {
            // clipboard bị chặn
          }
        }}
      />
    </span>
  );
}
