interface Props {
  onAdd: () => void;
}

export default function EmptyState({ onAdd }: Props) {
  return (
    <div className="text-center py-12 bg-surface-container rounded-xl border border-outline-variant">
      <span className="material-symbols-outlined text-6xl text-on-surface-variant/30 mb-4">
        dns
      </span>
      <h3 className="text-on-surface font-medium mb-2">Chưa có server nào</h3>
      <p className="text-on-surface-variant text-sm mb-4">
        Thêm server SSH để bắt đầu quản lý containers
      </p>
      <button
        onClick={onAdd}
        className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90"
      >
        Thêm server đầu tiên
      </button>
    </div>
  );
}
