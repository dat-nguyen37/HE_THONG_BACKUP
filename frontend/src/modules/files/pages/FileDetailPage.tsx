import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { useFileDetail, useDeleteFile, useDownloadFile } from "../hooks/useFiles";
import PageHeader from "../../../shared/components/PageHeader";
import Card, { CardHeader, InfoItem } from "../../../shared/components/Card";
import Button, { IconButton } from "../../../shared/components/Button";
import StatusBadge from "../../../shared/components/StatusBadge";
import DbTypeTag from "../../../shared/components/DbTypeTag";
import { ErrorState, Skeleton } from "../../../shared/components/States";
import { useConfirm } from "../../../shared/providers/ConfirmProvider";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { useCanWrite } from "../../../shared/hooks/useCanWrite";
import { getDbTypeConfig } from "../../../shared/types";
import { formatDuration, formatFileSize, formatTimestamp, shortHash } from "../../../shared/utils/format";
import { BACKUP_TYPE_LABEL } from "../../backups/constants";

const BACK = { to: "/files", label: "Kho lưu trữ" };

export default function FileDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const canWrite = useCanWrite();
  const fileQuery = useFileDetail(id!);
  const deleteMutation = useDeleteFile();
  const download = useDownloadFile();
  const file = fileQuery.data;

  async function handleDelete() {
    if (!id || !file) return;
    const ok = await confirm({
      title: "Xoá bản sao lưu?",
      message: (
        <>
          <span className="font-mono text-on-surface break-all">{file.filename}</span> sẽ bị xoá vĩnh viễn khỏi MinIO.
        </>
      ),
      confirmLabel: "Xoá",
    });
    if (!ok) return;
    deleteMutation.mutate(id, {
      onSuccess: () => {
        toast.success("Đã xoá bản sao lưu");
        navigate("/files");
      },
      onError: (err) => toast.error(errorMessage(err, "Xoá thất bại")),
    });
  }

  if (fileQuery.isPending) {
    return (
      <DashboardLayout title="Kho lưu trữ">
        <div className="flex flex-col gap-5">
          <PageHeader back={BACK} />
          <Skeleton className="h-8 w-96 max-w-full" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (fileQuery.isError || !file) {
    return (
      <DashboardLayout title="Kho lưu trữ">
        <PageHeader back={BACK} />
        <ErrorState title="Không tìm thấy file" message={errorMessage(fileQuery.error, "")} onRetry={() => fileQuery.refetch()} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Kho lưu trữ">
      <div className="flex flex-col gap-5 max-w-5xl">
        <PageHeader
          back={BACK}
          title={<span className="font-mono text-headline-sm sm:text-headline-md break-all">{file.filename}</span>}
          description={
            <span className="flex flex-wrap items-center gap-3">
              <StatusBadge status={file.status} />
              <DbTypeTag type={file.connectionType} />
              <Link to={`/connections/${file.connectionId}`} className="text-primary hover:underline">
                {file.connectionName}
              </Link>
            </span>
          }
          actions={
            <>
              <Button icon="download" loading={download.isPending} onClick={() => download.mutate(file.id, { onError: (err) => toast.error(errorMessage(err, "Không tải được")) })}>
                Tải về
              </Button>
              {canWrite && (
                <>
                  <Button variant="primary" icon="settings_backup_restore" onClick={() => navigate(`/restores?backupId=${file.id}`)}>
                    Khôi phục
                  </Button>
                  <Button variant="danger" icon="delete" onClick={handleDelete} loading={deleteMutation.isPending}>
                    Xoá
                  </Button>
                </>
              )}
            </>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="flex flex-col gap-4">
            <CardHeader title="Bản sao lưu" icon="description" />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <InfoItem label="CSDL">{file.connectionName}</InfoItem>
              <InfoItem label="Loại">{getDbTypeConfig(file.connectionType).label}</InfoItem>
              <InfoItem label="Kiểu">{BACKUP_TYPE_LABEL[file.type] ?? file.type}</InfoItem>
              <InfoItem label="Thời gian chạy">{formatDuration(file.durationMs)}</InfoItem>
              <InfoItem label="Tạo lúc">{formatTimestamp(file.createdAt)}</InfoItem>
              <InfoItem label="Hoàn thành">{formatTimestamp(file.completedAt)}</InfoItem>
            </dl>
          </Card>

          <Card className="flex flex-col gap-4">
            <CardHeader title="Lưu trữ" icon="hard_drive" />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <InfoItem label="Dung lượng">{formatFileSize(file.fileSize)}</InfoItem>
              <InfoItem label="SHA-256">{file.checksum ? <CopyableHash value={file.checksum} /> : "—"}</InfoItem>
              <InfoItem label="Bucket" mono>
                {file.s3Bucket ?? "—"}
              </InfoItem>
              <InfoItem label="Đường dẫn" mono className="col-span-2">
                {file.s3Key ?? "—"}
              </InfoItem>
            </dl>
          </Card>
        </div>

        {file.errorMessage && <ErrorState variant="inline" title="Lỗi" message={file.errorMessage} />}
      </div>
    </DashboardLayout>
  );
}

function CopyableHash({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex items-center gap-1 font-mono text-body-sm" title={value}>
      {shortHash(value, 8, 8)}
      <IconButton
        icon={copied ? "check" : "content_copy"}
        label={copied ? "Đã sao chép" : "Sao chép checksum"}
        size="sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          } catch {
            // clipboard bị chặn
          }
        }}
      />
    </span>
  );
}
