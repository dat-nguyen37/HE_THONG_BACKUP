interface Props {
  onAdd: () => void;
}

export default function EmptyState({ onAdd }: Props) {
  return (
    <div className="text-center py-20">
      <span className="material-symbols-outlined text-7xl text-on-surface-variant/30 mb-4">
        database
      </span>
      <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">
        Chưa có kết nối nào
      </h2>
      <p className="text-on-surface-variant mb-6">
        Thêm kết nối database đầu tiên để bắt đầu sao lưu dữ liệu.
      </p>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-lg font-headline-sm active:scale-95 transition-all"
      >
        <span className="material-symbols-outlined text-[20px]">add</span>
        Thêm kết nối
      </button>
    </div>
  );
}
