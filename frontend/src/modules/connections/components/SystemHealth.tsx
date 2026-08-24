import { ConnectionHealth } from "../../../shared/types";

interface Props {
  health: ConnectionHealth | undefined;
}

export default function SystemHealth({ health }: Props) {
  if (!health || health.total === 0) return null;

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-2">
        <span className="material-symbols-outlined text-primary text-[20px]">
          info
        </span>
        <span className="font-headline-sm text-headline-sm text-primary">
          Tình trạng hệ thống
        </span>
      </div>
      <p className="text-on-surface-variant text-sm mb-4">
        {health.connected}/{health.total} node database đang hoạt động.
        {health.errors.length > 0 &&
          ` '${health.errors.join(", ")}' cần chú ý.`}
      </p>
      <div className="grid grid-cols-2 gap-3 max-w-md">
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
          <span className="block text-on-surface-variant text-xs">
            Thời gian hoạt động
          </span>
          <span className="block font-headline-sm text-headline-sm text-on-surface">
            {health.uptime}%
          </span>
        </div>
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant">
          <span className="block text-on-surface-variant text-xs">
            Lần sync cuối
          </span>
          <span className="block font-headline-sm text-headline-sm text-on-surface">
            {health.lastSync}
          </span>
        </div>
      </div>
    </div>
  );
}
