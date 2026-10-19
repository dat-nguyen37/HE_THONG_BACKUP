import { useState } from "react";
import type { BackupTrendPoint } from "../../../services/dashboardApi";
import { formatDate, formatFileSize, formatNumber, formatWeekdayShort } from "../../../shared/utils/format";
import Card, { CardHeader } from "../../../shared/components/Card";
import Tabs from "../../../shared/components/Tabs";
import { Legend } from "../../../shared/components/Charts";
import { EmptyState, ErrorState, Skeleton } from "../../../shared/components/States";
import { cn } from "../../../shared/utils/cn";

export const RANGE_OPTIONS = ["7", "14", "30"] as const;
export type RangeKey = (typeof RANGE_OPTIONS)[number];

const COMPLETED = "rgb(var(--c-primary-container))";
const FAILED = "rgb(var(--c-error))";

interface Props {
  data: BackupTrendPoint[] | undefined;
  range: RangeKey;
  onRangeChange: (r: RangeKey) => void;
  isError?: boolean;
  onRetry?: () => void;
  /** Đang tải khoảng ngày mới (vẫn hiện dữ liệu cũ) */
  isFetching?: boolean;
}

/** Thang trục Y "đẹp": 1, 2, 5, 10, 20, 50… */
function niceMax(v: number): number {
  if (v <= 4) return 4;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= v) return m * pow;
  return 10 * pow;
}

/** Cột chồng theo ngày: thành công (xanh) + thất bại (đỏ); rê chuột để xem chi tiết */
export default function BackupTrendChart({ data, range, onRangeChange, isError, onRetry, isFetching }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const totals = (data ?? []).reduce((s, d) => ({ ok: s.ok + d.completed, fail: s.fail + d.failed, size: s.size + d.totalSize }), { ok: 0, fail: 0, size: 0 });
  const max = niceMax(Math.max(...(data ?? []).map((d) => d.completed + d.failed), 0));
  const ticks = [max, max / 2, 0];
  const dense = (data?.length ?? 0) > 14;
  const h = hover !== null && data ? data[hover] : null;

  return (
    <Card className="flex flex-col gap-4 min-h-[340px]">
      <CardHeader
        icon="monitoring"
        title="Hoạt động sao lưu"
        description={data ? `${formatNumber(totals.ok + totals.fail)} lần chạy · ${formatFileSize(totals.size)} dữ liệu` : "Số lần sao lưu mỗi ngày"}
        actions={
          <Tabs
            variant="segment"
            active={range}
            onChange={onRangeChange}
            tabs={RANGE_OPTIONS.map((r) => ({ key: r, label: `${r} ngày` }))}
          />
        }
      />

      {isError && !data ? (
        <ErrorState variant="inline" title="Không tải được biểu đồ" onRetry={onRetry} />
      ) : !data ? (
        <div className="flex items-end gap-2 h-52 pt-4">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="flex-1 h-full flex items-end">
              <Skeleton className="w-full rounded-t-sm" style={{ height: `${30 + ((i * 37) % 60)}%` }} />
            </div>
          ))}
        </div>
      ) : totals.ok + totals.fail === 0 ? (
        <EmptyState compact icon="bar_chart" title={`Chưa có lần sao lưu nào trong ${range} ngày`} description="Chạy sao lưu thủ công hoặc đặt lịch để thấy xu hướng ở đây." />
      ) : (
        <div className={cn("flex flex-col gap-3 transition-opacity", isFetching && "opacity-60")}>
          <div className="relative flex gap-2 h-52">
            {/* Trục Y */}
            <div className="flex flex-col justify-between text-label-sm text-outline tabular-nums w-6 text-right -mt-1.5 pb-5">
              {ticks.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <div className="relative flex-1 min-w-0">
              {/* Lưới ngang */}
              <div className="absolute inset-x-0 top-0 bottom-5 flex flex-col justify-between pointer-events-none" aria-hidden="true">
                {ticks.map((t) => (
                  <div key={t} className={cn("border-t", t === 0 ? "border-outline-variant" : "border-dashed border-outline-variant/70")} />
                ))}
              </div>
              {/* Cột */}
              <div className={cn("absolute inset-0 flex items-stretch", dense ? "gap-0.5 sm:gap-1" : "gap-1.5 sm:gap-2.5")} role="list" onMouseLeave={() => setHover(null)}>
                {data.map((d, i) => {
                  const okPct = (d.completed / max) * 100;
                  const failPct = (d.failed / max) * 100;
                  const showLabel = !dense || i % 3 === (data.length - 1) % 3;
                  return (
                    <div
                      key={d.date}
                      role="listitem"
                      aria-label={`${formatDate(d.date)}: ${d.completed} thành công, ${d.failed} thất bại`}
                      className="group flex-1 min-w-0 flex flex-col items-center cursor-default"
                      onMouseEnter={() => setHover(i)}
                    >
                      <div className={cn("relative w-full flex-1 flex justify-center rounded-t transition-colors", hover === i && "bg-surface-container")}>
                        <div
                          className="absolute bottom-0 w-full max-w-[36px] flex flex-col justify-end origin-bottom animate-grow-y"
                          style={{ height: `${okPct + failPct}%`, animationDelay: `${i * 25}ms` }}
                        >
                          {d.failed > 0 && <div className="w-full rounded-t-[3px]" style={{ height: `${(failPct / (okPct + failPct)) * 100}%`, backgroundColor: FAILED }} />}
                          {d.completed > 0 && (
                            <div
                              className={cn("w-full", d.failed === 0 && "rounded-t-[3px]")}
                              style={{ height: `${(okPct / (okPct + failPct)) * 100}%`, backgroundColor: COMPLETED, opacity: hover === null || hover === i ? 1 : 0.55 }}
                            />
                          )}
                        </div>
                      </div>
                      <span className={cn("h-5 pt-1 text-label-sm whitespace-nowrap", hover === i ? "text-on-surface" : "text-outline")}>
                        {showLabel ? (dense ? new Date(d.date).getDate() : formatWeekdayShort(d.date)) : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
              {/* Tooltip */}
              {h && hover !== null && (
                <div
                  className="absolute top-0 z-10 pointer-events-none rounded-md bg-inverse-surface text-inverse-on-surface shadow-pop px-3 py-2 text-body-sm whitespace-nowrap animate-fade-in"
                  style={{
                    left: `${((hover + 0.5) / data.length) * 100}%`,
                    transform: `translateX(${hover > data.length / 2 ? "calc(-100% - 12px)" : "12px"})`,
                  }}
                >
                  <p className="font-semibold mb-1">{formatDate(h.date)}</p>
                  <p className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: COMPLETED }} /> {h.completed} thành công
                  </p>
                  <p className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: FAILED }} /> {h.failed} thất bại
                  </p>
                  {h.totalSize > 0 && <p className="opacity-70 mt-0.5">{formatFileSize(h.totalSize)}</p>}
                </div>
              )}
            </div>
          </div>
          <Legend
            items={[
              { label: "Thành công", color: COMPLETED, value: formatNumber(totals.ok) },
              { label: "Thất bại", color: FAILED, value: formatNumber(totals.fail) },
            ]}
          />
        </div>
      )}
    </Card>
  );
}
