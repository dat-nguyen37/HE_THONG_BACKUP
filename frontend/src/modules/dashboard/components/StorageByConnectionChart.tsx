import { StorageByConnection } from "../../../shared/types";
import { formatFileSize as formatBytes } from "../../../shared/utils/format";
import { DB_TYPE_COLORS } from "../constants";
import SectionSkeleton from "./SectionSkeleton";

interface Props {
  data: StorageByConnection[];
  isFetching: boolean;
}

export default function StorageByConnectionChart({ data, isFetching }: Props) {
  if (isFetching) return <SectionSkeleton />;
  if (data.length === 0) return null;

  const maxStorage = Math.max(...data.map((s) => s.totalSize), 1);
  const totalStorage = data.reduce((sum, s) => sum + s.totalSize, 0);

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">
          Dung lượng theo Database
        </h3>
        <span className="text-on-surface-variant text-sm">
          Tổng: {formatBytes(totalStorage)}
        </span>
      </div>

      {/* Bar Chart */}
      <div className="space-y-4">
        {data.map((item) => {
          const percentage =
            maxStorage > 0 ? (item.totalSize / maxStorage) * 100 : 0;
          const color = DB_TYPE_COLORS[item.connectionType] || "#666";

          return (
            <div key={item.connectionId} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-on-surface text-sm font-medium">
                    {item.connectionName}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-on-surface-variant text-xs">
                    {item.backupCount} backups
                  </span>
                  <span className="text-on-surface font-medium text-sm min-w-[80px] text-right">
                    {formatBytes(item.totalSize)}
                  </span>
                </div>
              </div>
              {/* Progress Bar */}
              <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(percentage, 2)}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-outline-variant">
        {data.map((item) => (
          <div key={item.connectionId} className="flex items-center gap-1.5">
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{
                backgroundColor: DB_TYPE_COLORS[item.connectionType] || "#666",
              }}
            />
            <span className="text-on-surface-variant text-xs">
              {item.connectionName}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
