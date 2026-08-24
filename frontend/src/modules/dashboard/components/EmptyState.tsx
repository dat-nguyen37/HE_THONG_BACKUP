import { Link } from "react-router-dom";

export default function EmptyState() {
  return (
    <div className="space-y-6">
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-8">
        <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">
          Chào mừng đến với InfraHub! 👋
        </h1>
        <p className="text-on-surface-variant font-body-md mb-6 max-w-xl">
          Bảo vệ dữ liệu bằng các bản sao lưu tự động, mã hóa và phân phối.
          Hạ tầng của bạn hiện đang trống — hãy bắt đầu bảo mật nó.
        </p>
        <div className="flex gap-4">
          <Link
            to="/connections/new"
            className="bg-primary text-on-primary px-6 py-3 rounded-lg font-headline-sm flex items-center gap-2 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Bắt đầu
          </Link>
          <a
            href="#"
            className="bg-surface-container border border-outline-variant text-on-surface px-6 py-3 rounded-lg font-headline-sm flex items-center gap-2 hover:bg-surface-container-high transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">
              menu_book
            </span>
            Xem tài liệu
          </a>
        </div>
      </div>

      {/* 3 Steps */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/connections/new"
          className="bg-surface-container-low border border-outline-variant rounded-xl p-6 hover:border-primary/30 transition-all group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
              1
            </span>
            <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">
              database
            </span>
          </div>
          <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">
            Thêm kết nối Database
          </h3>
          <p className="text-on-surface-variant text-sm">
            Kết nối môi trường production hoặc staging qua tunnel SSL mã hóa.
          </p>
        </Link>

        <Link
          to="/backups/new"
          className="bg-surface-container-low border border-outline-variant rounded-xl p-6 hover:border-primary/30 transition-all group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
              2
            </span>
            <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">
              backup
            </span>
          </div>
          <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">
            Tạo bản sao lưu đầu tiên
          </h3>
          <p className="text-on-surface-variant text-sm">
            Thực hiện snapshot thủ công để xác minh kết nối và toàn vẹn dữ
            liệu.
          </p>
        </Link>

        <Link
          to="/backups"
          className="bg-surface-container-low border border-outline-variant rounded-xl p-6 hover:border-primary/30 transition-all group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
              3
            </span>
            <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">
              schedule
            </span>
          </div>
          <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">
            Thiết lập sao lưu tự động
          </h3>
          <p className="text-on-surface-variant text-sm">
            Cấu hình lịch chạy định kỳ trực tiếp trong quy trình sao lưu.
          </p>
        </Link>
      </div>

      {/* Status Bar */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-8 text-center">
        <span className="material-symbols-outlined text-on-surface-variant/30 text-5xl mb-3">
          bar_chart
        </span>
        <p className="text-on-surface-variant/50 font-label-md text-label-md uppercase tracking-widest">
          ĐANG CHỜ DỮ LIỆU...
        </p>
      </div>
    </div>
  );
}
