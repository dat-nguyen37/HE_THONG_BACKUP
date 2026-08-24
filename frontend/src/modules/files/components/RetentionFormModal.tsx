import { useState } from "react";
import { Connection } from "../../../shared/types";
import { RetentionConfig } from "../../../services/retentionApi";
import { FILE_TYPE_OPTIONS } from "../../../shared/types";
import {
  useCreateRetention,
  useUpdateRetention,
} from "../hooks/useFiles";

interface Props {
  editingRetention: RetentionConfig | null;
  connections: Connection[];
  onClose: () => void;
}

export default function RetentionFormModal({
  editingRetention,
  connections,
  onClose,
}: Props) {
  const createMutation = useCreateRetention();
  const updateMutation = useUpdateRetention();

  const [form, setForm] = useState({
    connectionId: editingRetention?.connectionId || connections[0]?.id || "",
    name: editingRetention?.name || "",
    retentionDays: editingRetention?.retentionDays || 30,
    fileTypes: editingRetention?.fileTypes || ["*"],
  });

  const isSaving = createMutation.isPending || updateMutation.isPending;

  function toggleFileType(fileType: string) {
    setForm((prev) => {
      const types = prev.fileTypes.includes(fileType)
        ? prev.fileTypes.filter((t) => t !== fileType)
        : [...prev.fileTypes, fileType];
      return { ...prev, fileTypes: types.length > 0 ? types : ["*"] };
    });
  }

  function handleSave() {
    if (editingRetention) {
      updateMutation.mutate(
        {
          id: editingRetention.id,
          data: {
            name: form.name,
            retentionDays: form.retentionDays,
            fileTypes: form.fileTypes,
          },
        },
        { onSuccess: onClose }
      );
    } else {
      createMutation.mutate(form, { onSuccess: onClose });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 w-full max-w-lg mx-4 shadow-2xl">
        <h2 className="font-headline-sm text-headline-sm text-on-surface mb-5">
          {editingRetention ? "Edit Retention Rule" : "New Retention Rule"}
        </h2>

        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Daily cleanup"
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Connection
            </label>
            <select
              value={form.connectionId}
              onChange={(e) =>
                setForm({ ...form, connectionId: e.target.value })
              }
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            >
              <option value="">Select connection</option>
              {connections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Retention Days
            </label>
            <input
              type="number"
              value={form.retentionDays}
              onChange={(e) =>
                setForm({
                  ...form,
                  retentionDays: parseInt(e.target.value) || 30,
                })
              }
              min="1"
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              File Types
            </label>
            <div className="flex flex-wrap gap-2">
              {FILE_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => toggleFileType(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    form.fileTypes.includes(opt.value)
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-highest text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors active:scale-95"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={
              isSaving || !form.connectionId || !form.name
            }
            className="flex-[2] py-2.5 bg-primary text-on-primary rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
          >
            {isSaving
              ? "Saving..."
              : editingRetention
                ? "Update"
                : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
