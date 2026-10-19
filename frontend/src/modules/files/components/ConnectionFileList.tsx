import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ConnectionTree, FileItem } from "../../../services/filesApi";
import { useConnectionFiles, useDeleteFile, useDeleteFilesByConnection, useDownloadFile } from "../hooks/useFiles";
import Pagination from "../../../shared/components/Pagination";
import { IconButton } from "../../../shared/components/Button";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import Icon from "../../../shared/components/Icon";
import { EmptyState, ErrorState, SkeletonRows } from "../../../shared/components/States";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { formatFileSize, formatRelativeTime, formatTimestamp } from "../../../shared/utils/format";
import { cn } from "../../../shared/utils/cn";

const FILE_PAGE_SIZE = 10;

/** Mỗi CSDL là một "thư mục" mở ra để xem các bản sao lưu bên trong */
export default function ConnectionFileList({ directories }: { directories: ConnectionTree[] }) {
  const [expanded, setExpanded] = useState<string | null>(directories.length === 1 ? directories[0].connectionId : null);

  return (
    <ul className="flex flex-col gap-3">
      {directories.map((dir) => (
        <DirectoryRow
          key={dir.connectionId}
          dir={dir}
          open={expanded === dir.connectionId}
          onToggle={() => setExpanded((cur) => (cur === dir.connectionId ? null : dir.connectionId))}
        />
      ))}
    </ul>
  );
}

function DirectoryRow({ dir, open, onToggle }: { dir: ConnectionTree; open: boolean; onToggle: () => void }) {
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();
  const deleteAll = useDeleteFilesByConnection();

  async function handleDeleteAll() {
    const ok = await confirm({
      title: `Xoá toàn bộ bản sao lưu của ${dir.connectionName}?`,
      message: `${dir.fileCount} bản sao lưu (${formatFileSize(dir.totalSize)}) sẽ bị xoá vĩnh viễn khỏi MinIO. Không thể hoàn tác.`,
      confirmLabel: "Xoá tất cả",
      typeToConfirm: dir.connectionName,
    });
    if (!ok) return;
    deleteAll.mutate(dir.connectionId, {
      onSuccess: () => toast.success(`Đã xoá bản sao lưu của "${dir.connectionName}"`),
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  return (
    <li className="bg-surface-container-low border border-outline-variant rounded-lg shadow-card overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex flex-1 items-center gap-3 min-w-0 text-left">
          <Icon name={open ? "folder_open" : "folder"} size={20} className={open ? "text-primary" : "text-on-surface-variant"} />
          <div className="min-w-0 flex-1">
            <p className="text-headline-sm text-on-surface truncate">{dir.connectionName}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-body-sm text-on-surface-variant">
              <DbTypeTag type={dir.connectionType} />
              <span className="font-mono">{dir.databaseName}</span>
            </div>
          </div>
          <div className="hidden sm:flex flex-col items-end text-body-sm shrink-0">
            <span className="text-on-surface tabular-nums">
              {dir.fileCount} bản · {formatFileSize(dir.totalSize)}
            </span>
            <span className="text-outline">Lưu giữ {dir.retentionDays} ngày</span>
          </div>
          <Icon name="expand_more" size={20} className={cn("text-outline transition-transform", open && "rotate-180")} />
        </button>
        {canWrite && <IconButton icon="delete_sweep" label={`Xoá toàn bộ bản sao lưu của ${dir.connectionName}`} size="sm" variant="danger" onClick={handleDeleteAll} loading={deleteAll.isPending} />}
      </div>
      {open && <DirectoryFiles connectionId={dir.connectionId} />}
    </li>
  );
}

function DirectoryFiles({ connectionId }: { connectionId: string }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();
  const [page, setPage] = useState(1);
  const filesQuery = useConnectionFiles(connectionId, page, FILE_PAGE_SIZE, true);
  const deleteFile = useDeleteFile();
  const download = useDownloadFile();
  const data = filesQuery.data;

  async function handleDelete(f: FileItem) {
    const ok = await confirm({
      title: "Xoá bản sao lưu?",
      message: (
        <>
          <span className="font-mono text-on-surface break-all">{f.filename}</span> sẽ bị xoá khỏi MinIO. Không thể hoàn tác.
        </>
      ),
      confirmLabel: "Xoá",
    });
    if (!ok) return;
    deleteFile.mutate(f.id, {
      onSuccess: () => toast.success("Đã xoá bản sao lưu"),
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  if (filesQuery.isPending) return <div className="border-t border-outline-variant"><SkeletonRows rows={3} /></div>;
  if (filesQuery.isError) {
    return <ErrorState variant="inline" className="m-3" message={errorMessage(filesQuery.error)} onRetry={() => filesQuery.refetch()} />;
  }
  if (!data || data.files.length === 0) return <EmptyState compact icon="draft" title="Không có file" className="border-t border-outline-variant" />;

  return (
    <div className="border-t border-outline-variant">
      <ul className="divide-y divide-outline-variant">
        {data.files.map((f) => (
          <li key={f.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-container/60">
            <button type="button" onClick={() => navigate(`/files/${f.id}`)} className="flex-1 min-w-0 text-left">
              <p className="text-body-sm font-mono text-on-surface truncate" title={f.filename}>
                {f.filename}
              </p>
              <p className="text-body-sm text-outline" title={formatTimestamp(f.createdAt)}>
                {formatRelativeTime(f.createdAt)}
              </p>
            </button>
            <span className="text-body-sm text-on-surface-variant tabular-nums shrink-0">{formatFileSize(f.fileSize)}</span>
            <div className="flex items-center shrink-0">
              <IconButton
                icon="download"
                label="Tải về"
                size="sm"
                loading={download.isPending && download.variables === f.id}
                onClick={() => download.mutate(f.id, { onError: (err) => toast.error(errorMessage(err, "Không tải được")) })}
              />
              {canWrite && (
                <>
                  <IconButton icon="settings_backup_restore" label="Khôi phục từ bản này" size="sm" onClick={() => navigate(`/restores?backupId=${f.id}`)} />
                  <IconButton icon="delete" label="Xoá" size="sm" variant="danger" onClick={() => handleDelete(f)} />
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {data.totalPages > 1 && (
        <div className="border-t border-outline-variant">
          <Pagination page={page} totalPages={data.totalPages} total={data.total} pageSize={FILE_PAGE_SIZE} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}

