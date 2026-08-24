import { StorageByTime } from "../../../shared/types";
import { formatFileSize as formatBytes } from "../../../shared/utils/format";
import SectionSkeleton from "./SectionSkeleton";

interface Props {
  data: StorageByTime[];
  isFetching: boolean;
}

export default function StorageByTimeChart({ data, isFetching }: Props) {
  if (isFetching) return <SectionSkeleton />;
  if (data.length === 0) return null;

  const maxVal = Math.max(...data.map((s) => s.totalSize), 1);

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
      <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4">
        Dung lượng theo thời gian (7 ngày)
      </h3>
      <div className="flex gap-3 h-40">
        {data.map((item, index) => {
          const ratio =
            maxVal > 0 ? Math.sqrt(item.totalSize) / Math.sqrt(maxVal) : 0;
          const heightPct = Math.max(
            ratio * 100,
            item.totalSize > 0 ? 4 : 2,
          );

          return (
            <div
              key={index}
              className="flex-1 flex flex-col items-center gap-1.5 h-full group"
            >
              <span className="text-[10px] text-on-surface-variant font-medium">
                {formatBytes(item.totalSize)}
              </span>

              <div className="w-full flex-1 rounded-lg bg-surface-container-highest overflow-hidden flex items-end relative">
                <div
                  className="w-full bg-primary rounded-t-md transition-all duration-500 group-hover:bg-primary/80"
                  style={{ height: `${heightPct}%` }}
                />
              </div>

              <span className="text-[10px] text-on-surface-variant">
                {new Date(item.date).toLocaleDateString("en", {
                  weekday: "short",
                })}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
