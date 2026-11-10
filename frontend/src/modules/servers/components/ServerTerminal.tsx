import { useEffect, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { sshApi, SshServer } from "../../../services/sshApi";
import Card from "../../../shared/components/Card";
import { IconButton } from "../../../shared/components/Button";
import { Badge } from "../../../shared/components/StatusBadge";
import Icon from "../../../shared/components/Icon";
import { errorMessage } from "../../../shared/providers/ToastProvider";

interface Props {
  server: SshServer;
  onClose?: () => void;
}

type ConnState = "connecting" | "connected" | "disconnected" | "error";

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export default function ServerTerminal({ server, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const inputBufferRef = useRef<string>("");
  const sendingRef = useRef<boolean>(false);

  const [connState, setConnState] = useState<ConnState>("connecting");
  const [expanded, setExpanded] = useState(false);
  const [reconnectSeq, setReconnectSeq] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 13.5,
      lineHeight: 1.35,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      scrollback: 5000,
      theme: {
        background: "#0d1117",
        foreground: "#e6edf3",
        cursor: "#58a6ff",
        selectionBackground: "rgba(88, 166, 255, 0.3)",
        black: "#484f58",
        red: "#ff7b72",
        green: "#3fb950",
        yellow: "#d29922",
        blue: "#58a6ff",
        magenta: "#bc8cff",
        cyan: "#39c5cf",
        white: "#b1bac4",
        brightBlack: "#6e7681",
        brightRed: "#ffa198",
        brightGreen: "#56d364",
        brightYellow: "#e3b341",
        brightBlue: "#79c0ff",
        brightMagenta: "#d2a8ff",
        brightCyan: "#56d4dd",
        brightWhite: "#ffffff",
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(el);
    fitAddon.fit();
    term.focus();

    termRef.current = term;
    fitAddonRef.current = fitAddon;
    sessionIdRef.current = null;
    inputBufferRef.current = "";
    sendingRef.current = false;

    const controller = new AbortController();
    setConnState("connecting");

    const flushInput = async () => {
      if (sendingRef.current) return;
      sendingRef.current = true;
      try {
        while (inputBufferRef.current.length > 0 && sessionIdRef.current && !controller.signal.aborted) {
          const chunk = inputBufferRef.current;
          inputBufferRef.current = "";
          await sshApi.sendTerminalInput(server.id, sessionIdRef.current, chunk);
        }
      } catch {
        // Bỏ qua lỗi khi phiên đã đóng
      } finally {
        sendingRef.current = false;
      }
    };

    const dataDisposable = term.onData((data) => {
      if (!sessionIdRef.current) return;
      inputBufferRef.current += data;
      void flushInput();
    });

    const resizeDisposable = term.onResize(({ cols, rows }) => {
      if (!sessionIdRef.current) return;
      sshApi.resizeTerminal(server.id, sessionIdRef.current, cols, rows).catch(() => {});
    });

    const resizeObserver = new ResizeObserver(() => {
      try {
        fitAddon.fit();
      } catch {
        // ignore
      }
    });
    resizeObserver.observe(el);

    sshApi
      .streamTerminal(
        server.id,
        term.cols || 80,
        term.rows || 24,
        (evt) => {
          if (evt.type === "session" && evt.sessionId) {
            sessionIdRef.current = evt.sessionId;
            setConnState("connected");
            // Đồng bộ lại kích thước hiện tại ngay khi mở phiên
            try {
              fitAddon.fit();
              sshApi.resizeTerminal(server.id, evt.sessionId, term.cols, term.rows).catch(() => {});
            } catch {
              // ignore
            }
            if (inputBufferRef.current.length > 0) {
              void flushInput();
            }
          } else if (evt.type === "output" && evt.data) {
            term.write(decodeBase64ToBytes(evt.data));
          } else if (evt.type === "exit") {
            sessionIdRef.current = null;
            setConnState("disconnected");
            term.writeln("\r\n\x1b[33m[Phiên SSH Terminal đã kết thúc]\x1b[0m");
          } else if (evt.type === "error") {
            sessionIdRef.current = null;
            setConnState("error");
            term.writeln(`\r\n\x1b[31m[Lỗi Terminal: ${evt.message || "Không xác định"}]\x1b[0m`);
          }
        },
        controller.signal,
      )
      .catch((err) => {
        if (!controller.signal.aborted) {
          sessionIdRef.current = null;
          setConnState("error");
          term.writeln(`\r\n\x1b[31m[Mất kết nối: ${errorMessage(err, "Không mở được terminal")}]\x1b[0m`);
        }
      });

    return () => {
      controller.abort();
      resizeObserver.disconnect();
      dataDisposable.dispose();
      resizeDisposable.dispose();
      term.dispose();
      sessionIdRef.current = null;
    };
  }, [server.id, reconnectSeq]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        fitAddonRef.current?.fit();
      } catch {
        // ignore
      }
    }, 50);
    return () => window.clearTimeout(timer);
  }, [expanded]);

  const statusBadge =
    connState === "connected" ? (
      <Badge tone="success">Đang kết nối</Badge>
    ) : connState === "connecting" ? (
      <Badge tone="running">Đang mở shell…</Badge>
    ) : connState === "error" ? (
      <Badge tone="error">Lỗi kết nối</Badge>
    ) : (
      <Badge tone="neutral">Đã ngắt</Badge>
    );

  return (
    <Card className="p-0 overflow-hidden border border-outline-variant">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-surface-container border-b border-outline-variant">
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon name="terminal" size={18} className="text-primary shrink-0" />
          <span className="text-title-sm text-on-surface font-mono truncate">
            {server.username}@{server.host}:{server.port}
          </span>
          {statusBadge}
        </div>
        <div className="flex items-center gap-1">
          <IconButton
            icon="delete_sweep"
            label="Xoá màn hình (Clear)"
            size="sm"
            onClick={() => {
              termRef.current?.clear();
              termRef.current?.focus();
            }}
          />
          <IconButton
            icon="refresh"
            label="Kết nối lại Terminal"
            size="sm"
            onClick={() => setReconnectSeq((s) => s + 1)}
          />
          <IconButton
            icon={expanded ? "close_fullscreen" : "open_in_full"}
            label={expanded ? "Thu nhỏ" : "Mở rộng chiều cao"}
            size="sm"
            onClick={() => setExpanded((e) => !e)}
          />
          {onClose && <IconButton icon="close" label="Đóng Terminal" size="sm" onClick={onClose} />}
        </div>
      </div>
      <div
        ref={containerRef}
        className="w-full bg-[#0d1117] px-2 py-1.5"
        style={{ height: expanded ? 600 : 380 }}
        onClick={() => termRef.current?.focus()}
      />
    </Card>
  );
}

