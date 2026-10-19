import { SyncResult } from "../../../services/filesyncApi";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import StatusBadge from "../../../shared/components/StatusBadge";
import LogViewer from "../../../shared/components/LogViewer";
import { formatDuration } from "../../../shared/utils/format";

interface Props {
  result: SyncResult | null;
  jobName?: string;
  onClose: () => void;
}

/** Kết quả sau khi bấm "Chạy ngay" */
export default function SyncResultModal({ result, jobName, onClose }: Props) {
  return (
    <Modal
      open={!!result}
      onClose={onClose}
      size="lg"
      title={jobName ? `Kết quả đồng bộ: ${jobName}` : "Kết quả đồng bộ"}
      footer={<Button onClick={onClose}>Đóng</Button>}
    >
      {result && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={result.status} />
            <span className="text-body-sm text-on-surface-variant">Thời gian chạy {formatDuration(result.duration)}</span>
          </div>
          <dl className="grid grid-cols-3 gap-3">
            <Metric label="Tổng số file" value={result.totalFiles} />
            <Metric label="Thành công" value={result.successFiles} tone="text-success" />
            <Metric label="Lỗi" value={result.failedFiles} tone={result.failedFiles > 0 ? "text-error" : undefined} />
          </dl>
          {result.errors.length > 0 && <LogViewer title="Lỗi" lines={result.errors.map((text) => ({ text, level: "error" }))} maxHeight={160} />}
          {result.logs.length > 0 && <LogViewer title="Nhật ký" lines={result.logs} maxHeight={240} />}
        </div>
      )}
    </Modal>
  );
}

export function Metric({ label, value, tone }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-2.5">
      <dt className="text-body-sm text-on-surface-variant">{label}</dt>
      <dd className={`text-headline-md tabular-nums ${tone ?? "text-on-surface"}`}>{value}</dd>
    </div>
  );
}
