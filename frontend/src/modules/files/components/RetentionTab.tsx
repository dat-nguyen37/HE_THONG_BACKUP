import { useState } from "react";
import { Connection } from "../../../shared/types";
import { RetentionConfig } from "../../../services/retentionApi";
import { formatRelativeTime } from "../../../shared/utils/format";
import {
  useRetentions,
  useToggleRetention,
  useDeleteRetention,
} from "../hooks/useFiles";
import RetentionFormModal from "./RetentionFormModal";

interface Props {
  connections: Connection[];
}

export default function RetentionTab({ connections }: Props) {
  const retentionsQuery = useRetentions();
  const toggleMutation = useToggleRetention();
  const deleteMutation = useDeleteRetention();

  const [showModal, setShowModal] = useState(false);
  const [editingRetention, setEditingRetention] =
    useState<RetentionConfig | null>(null);

  const retentions = retentionsQuery.data ?? [];
  const [retPage, setRetPage] = useState(1);
  const retLimit = 10;
  const retTotalPages = Math.max(1, Math.ceil(retentions.length / retLimit));
  const paginatedRetentions = retentions.slice(
    (retPage - 1) * retLimit,
    retPage * retLimit
  );

  function openAdd() {
    setEditingRetention(null);
    setShowModal(true);
  }

  function openEdit(config: RetentionConfig) {
    setEditingRetention(config);
    setShowModal(true);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-on-surface-variant text-sm">
          Tự động xóa file cũ hơn số ngày cấu hình
        </p>
        <button
          onClick={openAdd}
          className="bg-primary text-on-primary px-4 py-2 rounded-lg font-label-md text-label-md flex items-center gap-1.5 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Thêm quy tắc
        </button>
      </div>

      {retentionsQuery.isPending ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 bg-surface-container-low border border-outline-variant rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : paginatedRetentions.length === 0 ? (
        <div className="text-center py-16 bg-surface-container-low border border-outline-variant rounded-xl">
          <span className="material-symbols-outlined text-6xl text-on-surface-variant/30 mb-4">
            schedule
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">
            Chưa có quy tắc retention
          </h2>
          <p className="text-on-surface-variant">
            Thêm quy tắc để tự động xóa file cũ.
          </p>
        </div>
      ) : (
        <>
          <div className="bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant text-[11px] font-medium uppercase tracking-wider">
                  <th className="text-left px-6 py-3">Tên</th>
                  <th className="text-left px-6 py-3">Kết nối</th>
                  <th className="text-left px-6 py-3">Giữ (ngày)</th>
                  <th className="text-left px-6 py-3">Loại file</th>
                  <th className="text-left px-6 py-3">Lần chạy cuối</th>
                  <th className="text-left px-6 py-3">Kích hoạt</th>
                  <th className="text-right px-6 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRetentions.map((ret) => (
                  <tr
                    key={ret.id}
                    className="border-b border-outline-variant last:border-b-0 hover:bg-surface-container-high transition-colors"
                  >
                    <td className="px-6 py-3.5 text-on-surface text-sm font-medium">
                      {ret.name}
                    </td>
                    <td className="px-6 py-3.5 text-on-surface-variant text-sm">
                      {ret.connectionName || "N/A"}
                    </td>
                    <td className="px-6 py-3.5 text-on-surface text-sm">
                      {ret.retentionDays} ngày
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="text-xs px-2 py-1 rounded bg-surface-container-highest text-on-surface-variant">
                        {ret.fileTypes.includes("*")
                          ? "Tất cả"
                          : ret.fileTypes.join(", ")}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-on-surface-variant text-sm">
                      {ret.lastRunAt
                        ? formatRelativeTime(ret.lastRunAt)
                        : "Chưa chạy"}
                    </td>
                    <td className="px-6 py-3.5">
                      <button
                        onClick={() => toggleMutation.mutate(ret.id)}
                        className={`w-10 h-5 rounded-full transition-colors ${ret.isActive ? "bg-primary" : "bg-surface-container-highest"}`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform ${ret.isActive ? "translate-x-5" : "translate-x-0.5"}`}
                        />
                      </button>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(ret)}
                          className="material-symbols-outlined text-on-surface-variant hover:text-primary text-[18px] p-1 rounded transition-colors"
                        >
                          edit
                        </button>
                        <button
                          onClick={() => {
                            if (confirm("Xóa cấu hình retention này?"))
                              deleteMutation.mutate(ret.id);
                          }}
                          className="material-symbols-outlined text-on-surface-variant hover:text-error text-[18px] p-1 rounded transition-colors"
                        >
                          delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {retTotalPages > 1 && (
            <div className="flex items-center justify-between mt-4 p-4 bg-surface-container-low border border-outline-variant rounded-xl">
              <span className="text-on-surface-variant text-sm">
                Page {retPage} of {retTotalPages}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setRetPage((p) => Math.max(1, p - 1))}
                  disabled={retPage === 1}
                  className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                >
                  ← Previous
                </button>
                <button
                  onClick={() =>
                    setRetPage((p) => Math.min(retTotalPages, p + 1))
                  }
                  disabled={retPage === retTotalPages}
                  className="px-4 py-2 rounded-lg text-sm bg-surface-container-high text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      {showModal && (
        <RetentionFormModal
          editingRetention={editingRetention}
          connections={connections}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
