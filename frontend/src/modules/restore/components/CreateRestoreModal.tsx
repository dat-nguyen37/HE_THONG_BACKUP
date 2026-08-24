import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Backup, Connection } from "../../../shared/types";
import { useCreateRestore } from "../hooks/useRestores";

interface Props {
  backups: Backup[];
  connections: Connection[];
  onClose: () => void;
}

export default function CreateRestoreModal({
  backups,
  connections,
  onClose,
}: Props) {
  const navigate = useNavigate();
  const createMutation = useCreateRestore();

  const [backupId, setBackupId] = useState("");
  const [targetConnectionId, setTargetConnectionId] = useState("");
  const [targetDbName, setTargetDbName] = useState("");
  const [confirmDbName, setConfirmDbName] = useState("");

  const isFormValid =
    backupId &&
    targetConnectionId &&
    targetDbName &&
    targetDbName === confirmDbName;

  function handleCreate() {
    if (!isFormValid) return;
    createMutation.mutate(
      {
        backupId,
        targetConnectionId,
        targetDatabaseName: targetDbName,
        confirmDatabaseName: confirmDbName,
      },
      {
        onSuccess: (res) => {
          onClose();
          navigate(`/restores/${res.id}`);
        },
      }
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 w-full max-w-lg mx-4 shadow-2xl">
        <h2 className="font-headline-sm text-headline-sm text-on-surface mb-5">
          Khôi phục mới
        </h2>

        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              File sao lưu
            </label>
            <select
              value={backupId}
              onChange={(e) => setBackupId(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            >
              <option value="">Chọn file sao lưu</option>
              {backups.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.filename} ({b.connectionName})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Kết nối đích
            </label>
            <select
              value={targetConnectionId}
              onChange={(e) => setTargetConnectionId(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            >
              <option value="">Chọn kết nối đích</option>
              {connections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Tên database đích
            </label>
            <input
              type="text"
              placeholder="Nhập tên database đích"
              value={targetDbName}
              onChange={(e) => setTargetDbName(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-on-surface focus:border-primary outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Xác nhận tên database
            </label>
            <input
              type="text"
              placeholder="Nhập lại tên database để xác nhận"
              value={confirmDbName}
              onChange={(e) => setConfirmDbName(e.target.value)}
              className={`bg-surface-container-lowest border rounded-lg p-3 text-on-surface focus:border-primary outline-none ${
                confirmDbName && confirmDbName !== targetDbName
                  ? "border-[#ef4444]"
                  : "border-outline-variant"
              }`}
            />
            {confirmDbName && confirmDbName !== targetDbName && (
              <p className="text-[#ef4444] text-xs">Tên database không khớp</p>
            )}
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-on-surface-variant hover:text-on-surface transition-colors active:scale-95"
          >
            Hủy
          </button>
          <button
            onClick={handleCreate}
            disabled={createMutation.isPending || !isFormValid}
            className="flex-[2] py-2.5 bg-[#ef4444] text-white rounded-lg font-headline-sm active:scale-95 transition-all disabled:opacity-50"
          >
            {createMutation.isPending
              ? "Đang bắt đầu..."
              : "Bắt đầu khôi phục"}
          </button>
        </div>
      </div>
    </div>
  );
}
