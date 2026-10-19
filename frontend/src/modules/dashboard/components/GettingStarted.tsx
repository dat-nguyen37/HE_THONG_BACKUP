import { Link } from "react-router-dom";
import Card from "../../../shared/components/Card";
import Icon from "../../../shared/components/Icon";
import { buttonClass } from "../../../shared/components/Button";

const STEPS = [
  {
    icon: "database",
    title: "Thêm kết nối CSDL",
    description: "PostgreSQL, MySQL, MongoDB hoặc MSSQL. Kiểm tra kết nối trước khi lưu.",
    to: "/connections",
    action: "Thêm kết nối",
  },
  {
    icon: "backup",
    title: "Sao lưu lần đầu",
    description: "Chạy sao lưu thủ công để kiểm tra: dump → nén → tải lên MinIO → kiểm tra checksum.",
    to: "/backups",
    action: "Mở trang sao lưu",
  },
  {
    icon: "schedule",
    title: "Đặt lịch tự động",
    description: "Lịch chạy theo giờ Việt Nam; cấu hình thời gian lưu giữ để tự xoá bản cũ.",
    to: "/backups?tab=schedules",
    action: "Đặt lịch",
  },
];

/** Hiện khi hệ thống chưa có kết nối CSDL lẫn máy chủ SSH nào */
export default function GettingStarted() {
  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <div className="flex flex-col gap-1">
        <h2 className="text-headline-md text-on-surface">Bắt đầu với InfraHub</h2>
        <p className="text-body-md text-on-surface-variant">Ba bước để có bản sao lưu tự động đầu tiên.</p>
      </div>
      <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <Card className="h-full flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="h-8 w-8 rounded-full bg-surface-container-highest text-label-lg text-on-surface flex items-center justify-center tabular-nums">
                  {i + 1}
                </span>
                <Icon name={s.icon} size={20} className="text-primary" />
              </div>
              <div className="flex-1 flex flex-col gap-1">
                <p className="text-headline-sm text-on-surface">{s.title}</p>
                <p className="text-body-sm text-on-surface-variant">{s.description}</p>
              </div>
              <Link to={s.to} className={buttonClass(i === 0 ? "primary" : "secondary", "sm", "self-start")}>
                {s.action}
              </Link>
            </Card>
          </li>
        ))}
      </ol>
      <p className="text-body-sm text-outline flex items-center gap-2">
        <Icon name="dns" size={16} />
        Quản lý máy chủ và Docker container ở mục{" "}
        <Link to="/servers" className="text-primary hover:underline">
          Máy chủ SSH
        </Link>
        .
      </p>
    </div>
  );
}
