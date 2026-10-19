import { Link } from "react-router-dom";
import Card, { CardHeader } from "../../../shared/components/Card";
import Icon from "../../../shared/components/Icon";
import { cn } from "../../../shared/utils/cn";

const ACTIONS = [
  { to: "/backups", icon: "backup", label: "Sao lưu ngay", hint: "Chọn CSDL và chạy", tile: "bg-primary/10 text-primary" },
  { to: "/restores", icon: "settings_backup_restore", label: "Khôi phục", hint: "Từ một bản sao lưu", tile: "bg-warning/10 text-warning" },
  { to: "/backups?tab=files", icon: "sync_alt", label: "Đồng bộ file", hint: "SFTP · FTP · S3", tile: "bg-secondary/10 text-secondary" },
  { to: "/connections", icon: "add_link", label: "Thêm kết nối", hint: "PostgreSQL, MySQL…", tile: "bg-tertiary/10 text-tertiary" },
];

/** Lối tắt cho các việc hay làm */
export default function QuickActions() {
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader icon="bolt" title="Thao tác nhanh" />
      <div className="grid grid-cols-2 gap-2.5">
        {ACTIONS.map((a) => (
          <Link
            key={a.to + a.label}
            to={a.to}
            className="group flex flex-col gap-2.5 rounded-lg border border-outline-variant p-3 hover:border-primary/40 hover:bg-primary/5 transition-all duration-150"
          >
            <span className={cn("h-9 w-9 rounded-lg flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3", a.tile)}>
              <Icon name={a.icon} size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-label-lg text-on-surface">{a.label}</span>
              <span className="block text-body-sm text-outline truncate">{a.hint}</span>
            </span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
