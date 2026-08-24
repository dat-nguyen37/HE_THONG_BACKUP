import { DiskUsage } from "../../../services/sshApi";

interface Props {
  disks: DiskUsage[];
}

export default function DiskUsageCard({ disks }: Props) {
  if (disks.length === 0) return null;

  return (
    <div className="bg-surface-container border border-outline-variant rounded-xl p-5">
      <h3 className="text-on-surface font-semibold mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-[20px]">storage</span>
        Disk Usage
      </h3>
      <div className="space-y-4">
        {disks.map((disk, idx) => {
          const percent = parseInt(disk.usePercent) || 0;
          const barColor =
            percent > 90
              ? "bg-red-500"
              : percent > 70
                ? "bg-yellow-500"
                : "bg-green-500";

          return (
            <div key={idx}>
              <div className="flex justify-between items-center mb-1">
                <span
                  className="text-on-surface text-sm font-medium truncate max-w-[150px]"
                  title={disk.mounted}
                >
                  {disk.mounted}
                </span>
                <span className="text-on-surface-variant text-xs">
                  {disk.used} / {disk.size} ({disk.usePercent})
                </span>
              </div>
              <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                <div
                  className={`h-full ${barColor} transition-all duration-500 rounded-full`}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-on-surface-variant text-[10px]">
                  {disk.filesystem}
                </span>
                <span className="text-on-surface-variant text-[10px]">
                  Available: {disk.available}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
