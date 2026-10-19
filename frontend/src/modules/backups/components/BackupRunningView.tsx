import { Backup, BackupProgress } from "../../../services/backupsApi";
import Card from "../../../shared/components/Card";
import Button from "../../../shared/components/Button";
import Stepper from "../../../shared/components/Stepper";
import { ProgressBar } from "../../../shared/components/States";
import { InfoItem } from "../../../shared/components/Card";
import { formatDuration, formatFileSize } from "../../../shared/utils/format";
import { BACKUP_STAGES } from "../constants";

interface Props {
  backup: Backup;
  progress: BackupProgress | null;
  onCancel: () => void;
  isCancelling: boolean;
  canCancel: boolean;
}

export default function BackupRunningView({ backup, progress, onCancel, isCancelling, canCancel }: Props) {
  const status = progress?.status ?? backup.status;
  const pct = progress?.progress ?? backup.progress ?? 0;
  const stageIndex = Math.max(
    0,
    BACKUP_STAGES.findIndex((s) => s.key === status),
  );

  return (
    <Card className="flex flex-col gap-6">
      <Stepper steps={BACKUP_STAGES} current={status === "pending" ? 0 : stageIndex} />

      <ProgressBar value={pct} showValue label={progress?.currentStage || "Đang chuẩn bị…"} />

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-4" aria-live="polite">
        <InfoItem label="Đã chạy">{formatDuration(progress?.elapsedMs ?? 0)}</InfoItem>
        <InfoItem label="Còn lại (ước tính)">{progress?.estimatedRemainingMs ? `~${formatDuration(progress.estimatedRemainingMs)}` : "Đang tính…"}</InfoItem>
        <InfoItem label="Dung lượng dump">{progress?.dumpSize ? formatFileSize(progress.dumpSize) : "—"}</InfoItem>
        <InfoItem label="Dung lượng CSDL">{progress?.totalSize ? formatFileSize(progress.totalSize) : "—"}</InfoItem>
      </dl>

      {canCancel && (
        <div className="flex justify-end pt-4 border-t border-outline-variant">
          <Button variant="danger" icon="stop_circle" onClick={onCancel} loading={isCancelling}>
            Huỷ sao lưu
          </Button>
        </div>
      )}
    </Card>
  );
}
