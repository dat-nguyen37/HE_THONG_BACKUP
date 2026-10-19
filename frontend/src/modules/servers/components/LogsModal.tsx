import { useState, useEffect, useRef } from "react";
import { sshApi, DockerContainer } from "../../../services/sshApi";

interface Props {
  serverId: string;
  container: DockerContainer;
  onClose: () => void;
}

export default function LogsModal({ serverId, container, onClose }: Props) {
  const [logs, setLogs] = useState("");
  const [loading, setLoading] = useState(false);
  const [tail, setTail] = useState(200);
  const [since, setSince] = useState("");
  const [until, setUntil] = useState("");
  const [preset, setPreset] = useState("all");
  // Đổi bộ lọc liên tục → nhiều request song song; chỉ nhận kết quả của request mới nhất
  // (trước đây response chậm của bộ lọc cũ ghi đè log của bộ lọc mới)
  const latestRequest = useRef(0);

  useEffect(() => {
    loadLogs();
  }, [tail, since, until]);

  async function loadLogs() {
    const requestId = ++latestRequest.current;
    const isStale = () => requestId !== latestRequest.current;
    setLoading(true);
    try {
      const res = await sshApi.getContainerLogs(
        serverId,
        container.id,
        tail,
        since || undefined,
        until || undefined
      );
      if (isStale()) return;
      setLogs(res.logs);
    } catch {
      if (isStale()) return;
      setLogs("Failed to load logs");
    } finally {
      if (!isStale()) setLoading(false);
    }
  }

  function handlePreset(key: string) {
    setPreset(key);
    const now = new Date();
    let s = "";
    let u = "";

    switch (key) {
      case "1h":
        s = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
        break;
      case "6h":
        s = new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString();
        break;
      case "24h":
        s = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
        break;
      case "7d":
        s = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
        break;
      case "custom":
        return;
      default:
        s = "";
        u = "";
    }

    setSince(s);
    setUntil(u);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-surface-container rounded-2xl shadow-xl w-full max-w-5xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-outline-variant">
          <div>
            <h2 className="text-lg font-semibold text-on-surface">
              Container Logs
            </h2>
            <p className="text-sm text-on-surface-variant">{container.name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-on-surface/10"
          >
            <span className="material-symbols-outlined text-on-surface-variant">
              close
            </span>
          </button>
        </div>

        {/* Time Range Controls */}
        <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex gap-1 flex-wrap">
              {[
                { key: "all", label: "All" },
                { key: "1h", label: "1 Hour" },
                { key: "6h", label: "6 Hours" },
                { key: "24h", label: "24 Hours" },
                { key: "7d", label: "7 Days" },
                { key: "custom", label: "Custom" },
              ].map((p) => (
                <button
                  key={p.key}
                  onClick={() => handlePreset(p.key)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    preset === p.key
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface-variant hover:bg-on-surface/5"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {preset === "custom" && (
              <div className="flex items-center gap-2">
                <input
                  type="datetime-local"
                  value={since}
                  onChange={(e) => setSince(e.target.value)}
                  className="h-8 px-2 bg-surface-container border border-outline-variant rounded-lg text-xs text-on-surface focus:border-primary outline-none"
                />
                <span className="text-on-surface-variant text-xs">to</span>
                <input
                  type="datetime-local"
                  value={until}
                  onChange={(e) => setUntil(e.target.value)}
                  className="h-8 px-2 bg-surface-container border border-outline-variant rounded-lg text-xs text-on-surface focus:border-primary outline-none"
                />
                <button
                  onClick={loadLogs}
                  className="h-8 px-3 bg-primary text-on-primary rounded-lg text-xs font-medium hover:opacity-90"
                >
                  Apply
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 sm:ml-auto">
              <label className="text-xs text-on-surface-variant">Lines:</label>
              <select
                value={tail === -1 ? "all" : tail}
                onChange={(e) =>
                  setTail(e.target.value === "all" ? -1 : parseInt(e.target.value))
                }
                className="h-8 px-2 bg-surface-container border border-outline-variant rounded-lg text-xs text-on-surface focus:border-primary outline-none"
              >
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={200}>200</option>
                <option value={500}>500</option>
                <option value={1000}>1,000</option>
                <option value={2000}>2,000</option>
                <option value={5000}>5,000</option>
                <option value="all">All</option>
              </select>
              {tail === -1 && (
                <span className="text-[10px] text-yellow-500">
                  ⚠️ May be slow
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Logs Content */}
        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <svg
                className="animate-spin h-6 w-6 text-primary"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            </div>
          ) : (
            <pre className="bg-surface-container-highest rounded-lg p-4 text-on-surface text-xs font-mono overflow-x-auto whitespace-pre-wrap min-h-[200px]">
              {logs || "No logs available"}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
