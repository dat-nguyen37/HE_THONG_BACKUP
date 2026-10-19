import { useEffect, useRef, useState } from "react";
import { sshApi, DockerContainer } from "../../../services/sshApi";
import Modal from "../../../shared/components/Modal";
import LogViewer, { LogLine } from "../../../shared/components/LogViewer";
import Tabs from "../../../shared/components/Tabs";
import { Select, Switch } from "../../../shared/components/Field";
import { ErrorState, Spinner } from "../../../shared/components/States";
import { errorMessage } from "../../../shared/providers/ToastProvider";
import { formatTime } from "../../../shared/utils/format";

interface Props {
  serverId: string;
  container: DockerContainer | null;
  onClose: () => void;
}

type Range = "all" | "1h" | "6h" | "24h" | "7d";
const RANGE_MS: Record<Exclude<Range, "all">, number> = { "1h": 3600e3, "6h": 6 * 3600e3, "24h": 24 * 3600e3, "7d": 7 * 24 * 3600e3 };
const TAILS = [100, 200, 500, 1000, -1];
const MAX_LIVE_LINES = 2000;

export default function LogsModal({ serverId, container, onClose }: Props) {
  return (
    <Modal open={!!container} onClose={onClose} size="xl" title={`Log: ${container?.name ?? ""}`} description={container?.image}>
      {container && <LogsBody key={container.id} serverId={serverId} container={container} />}
    </Modal>
  );
}

function LogsBody({ serverId, container }: { serverId: string; container: DockerContainer }) {
  const [tail, setTail] = useState(200);
  const [range, setRange] = useState<Range>("all");
  const [live, setLive] = useState(false);
  const [lines, setLines] = useState<LogLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Đổi bộ lọc liên tục → chỉ nhận kết quả của request mới nhất
  const latest = useRef(0);

  // Chế độ tĩnh: tải theo tail / khoảng thời gian
  useEffect(() => {
    if (live) return;
    const requestId = ++latest.current;
    setLoading(true);
    setError(null);
    const since = range === "all" ? undefined : new Date(Date.now() - RANGE_MS[range]).toISOString();
    sshApi
      .getContainerLogs(serverId, container.id, tail, since)
      .then((res) => {
        if (requestId !== latest.current) return;
        setLines(res.logs ? res.logs.split("\n").filter(Boolean).map((text) => ({ text })) : []);
      })
      .catch((err) => requestId === latest.current && setError(errorMessage(err, "Không tải được log")))
      .finally(() => requestId === latest.current && setLoading(false));
  }, [serverId, container.id, tail, range, live]);

  // Chế độ trực tiếp: theo dõi stream, tự dừng khi đóng modal hoặc tắt
  useEffect(() => {
    if (!live) return;
    const controller = new AbortController();
    setLines([]);
    setError(null);
    sshApi
      .streamContainerLogs(
        serverId,
        container.id,
        100,
        (l) => setLines((prev) => [...prev, { text: l.message, time: l.timestamp ? formatTime(l.timestamp) : null }].slice(-MAX_LIVE_LINES)),
        controller.signal,
      )
      .catch((err) => {
        if (!controller.signal.aborted) setError(errorMessage(err, "Mất kết nối luồng log"));
      });
    return () => controller.abort();
  }, [serverId, container.id, live]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className={live ? "opacity-50 pointer-events-none flex flex-wrap items-center gap-2" : "flex flex-wrap items-center gap-2"} aria-disabled={live}>
          <Tabs<Range>
            variant="segment"
            tabs={[
              { key: "all", label: "Tất cả" },
              { key: "1h", label: "1 giờ" },
              { key: "6h", label: "6 giờ" },
              { key: "24h", label: "24 giờ" },
              { key: "7d", label: "7 ngày" },
            ]}
            active={range}
            onChange={setRange}
          />
          <Select aria-label="Số dòng cuối" value={tail} onChange={(e) => setTail(Number(e.target.value))} className="w-36">
            {TAILS.map((t) => (
              <option key={t} value={t}>
                {t === -1 ? "Toàn bộ log" : `${t} dòng cuối`}
              </option>
            ))}
          </Select>
          {loading && <Spinner size={18} />}
        </div>
        <Switch checked={live} onChange={setLive} label="Theo dõi trực tiếp" />
      </div>
      {error && <ErrorState variant="inline" message={error} />}
      <LogViewer lines={lines} follow={live} maxHeight={520} emptyText={loading ? "Đang tải…" : live ? "Đang chờ log mới…" : "Không có log trong khoảng này"} />
    </div>
  );
}
