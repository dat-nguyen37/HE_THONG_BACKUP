import { useState } from "react";
import { EmailRecipient } from "../../../services/settingsApi";
import {
  useRecipients,
  useCreateRecipient,
  useUpdateRecipient,
  useToggleRecipient,
  useDeleteRecipient,
} from "../hooks/useSettings";
import RecipientFormModal from "./RecipientFormModal";

export default function RecipientsTab() {
  const recipientsQuery = useRecipients();
  const toggleMutation = useToggleRecipient();
  const deleteMutation = useDeleteRecipient();

  const [showModal, setShowModal] = useState(false);
  const [editingRecipient, setEditingRecipient] =
    useState<EmailRecipient | null>(null);

  const recipients = recipientsQuery.data ?? [];

  function openAdd() {
    setEditingRecipient(null);
    setShowModal(true);
  }

  function openEdit(recipient: EmailRecipient) {
    setEditingRecipient(recipient);
    setShowModal(true);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-on-surface">
            Người nhận Email
          </h2>
          <p className="text-on-surface-variant text-sm">
            Quản lý danh sách người nhận thông báo ({recipients.length})
          </p>
        </div>
        <button
          onClick={openAdd}
          className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
        >
          + Thêm người nhận
        </button>
      </div>

      {recipients.length === 0 ? (
        <div className="text-center py-12 bg-surface-container-low rounded-xl border border-outline-variant">
          <p className="text-on-surface-variant">
            Chưa có người nhận nào. Thêm người nhận để nhận thông báo.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {recipients.map((recipient) => (
            <div
              key={recipient.id}
              className="bg-surface-container-low border border-outline-variant rounded-xl p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-[20px]">
                      person
                    </span>
                  </div>
                  <div>
                    <p className="text-on-surface font-medium">
                      {recipient.name || recipient.email}
                    </p>
                    <p className="text-on-surface-variant text-xs">
                      {recipient.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleMutation.mutate(recipient.id)}
                    className={`w-10 h-5 rounded-full transition-colors ${
                      recipient.isActive ? "bg-primary" : "bg-surface-container-highest"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        recipient.isActive ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => openEdit(recipient)}
                    className="p-1.5 text-on-surface-variant hover:text-primary rounded transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      edit
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Xóa người nhận này?"))
                        deleteMutation.mutate(recipient.id);
                    }}
                    className="p-1.5 text-on-surface-variant hover:text-error rounded transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      delete
                    </span>
                  </button>
                </div>
              </div>

              {/* Notification preferences */}
              <div className="flex gap-2 mt-3 flex-wrap">
                {recipient.notifyOnBackupSuccess && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/10 text-green-500">
                    Backup ✓
                  </span>
                )}
                {recipient.notifyOnBackupFailure && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/10 text-red-500">
                    Backup ✗
                  </span>
                )}
                {recipient.notifyOnRestoreSuccess && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/10 text-green-500">
                    Restore ✓
                  </span>
                )}
                {recipient.notifyOnRestoreFailure && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/10 text-red-500">
                    Restore ✗
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <RecipientFormModal
          editingRecipient={editingRecipient}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
