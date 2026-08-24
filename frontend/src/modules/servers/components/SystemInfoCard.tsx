import { SystemInfo } from "../../../services/sshApi";

interface Props {
  info: SystemInfo | undefined;
}

export default function SystemInfoCard({ info }: Props) {
  if (!info) return null;

  return (
    <div className="bg-surface-container border border-outline-variant rounded-xl p-5">
      <h3 className="text-on-surface font-semibold mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-[20px]">info</span>
        System Info
      </h3>
      <div className="space-y-3">
        <InfoRow label="Hostname" value={info.hostname} />
        <InfoRow label="OS" value={info.os} />
        <InfoRow label="Uptime" value={info.uptime} />
        <InfoRow label="CPU" value={`${info.cpuCount} cores`} />
        <InfoRow
          label="Memory"
          value={`${info.memory.used} / ${info.memory.total}`}
        />
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-on-surface-variant text-sm">{label}</span>
      <span className="text-on-surface text-sm font-medium truncate max-w-[200px]">
        {value}
      </span>
    </div>
  );
}
