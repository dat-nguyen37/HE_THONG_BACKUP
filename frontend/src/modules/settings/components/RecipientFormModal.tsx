import { useState } from "react";
import { EmailRecipient } from "../../../services/settingsApi";
import {
  useCreateRecipient,
  useUpdateRecipient,
} from "../hooks/useSettings";

interface Props {
  editingRecipient: EmailRecipient | null;
  onClose: () => void;
}

export default function RecipientFormModal({
  editingRecipient,
  onClose,
}: Props) {
  const createMutation = useCreateRecipient();
  const updateMutation = useUpdateRecipient();

  const [form, setForm] = useState({
    email: editingRecipient?.email || "",
    name: editingRecipient?.name || "",
    notifyOnBackupSuccess: editingRecipient?.notifyOnBackupSuccess ?? true,
    notifyOnBackupFailure: editingRecipient?.notifyOnBackupFailure ?? true,
    notifyOnRestoreSuccess: editingRecipient?.notifyOnRestoreSuccess ?? true,
    notifyOnRestoreFailure: editingRecipient?.notifyOnRestoreFailure ?? true,
  });

  const isSaving = createMutation.isPending || updateMutation.isPending;

  function handleSave() {
    if (editingRecipient) {
      updateMutation.mutate(
        { id: editingRecipient.id, data: form },
        { onSuccess: onClose }
      );
    } else {
      createMutation.mutate(form, { onSuccess: onClose });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl">
        <h2 className="font-headline-sm text-headline-sm text-on-surface mb-5">
          {editingRecipient ? "Sửa người nhận" : "Thêm người nhận"}
        </h2>

        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-on-surface-variant">
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="user@example.com"
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-on-surface-variant">
              Tên (tùy chọn)
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Nguyễn Văn A"
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-on-surface-variant mb-2 block">
              Loại thông báo
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: "notifyOnBackupSuccess", label: "Backup thành công" },
                { key: "notifyOnBackupFailure", label: "Backup thất bại" },
                { key: "notifyOnRestoreSuccess", label: "Restore thành công" },
                { key: "notifyOnRestoreFailure", label: "Restore thất bại" },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-surface-container-highest cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={(form as any)[item.key]}
                    onChange={(e) =>
                      setForm({ ...form, [item.key]: e.target.checked })
                    }
                    className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-on-surface">{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !form.email}
            className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
          >
            {isSaving ? "Đang lưu..." : editingRecipient ? "Cập nhật" : "Thêm"}
          </button>
        </div>
      </div>
    </div>
  );
}
