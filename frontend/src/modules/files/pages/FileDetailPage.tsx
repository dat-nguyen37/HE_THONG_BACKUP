import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import {
  useFileDetail,
  useDeleteFile,
  useDownloadFile,
} from "../hooks/useFiles";
import FileInfoCard from "../components/FileInfoCard";
import S3LocationCard from "../components/S3LocationCard";
import LifecycleEvents from "../components/LifecycleEvents";
import DetailSkeleton from "../components/DetailSkeleton";

export default function FileDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const fileQuery = useFileDetail(id!);
  const deleteMutation = useDeleteFile();
  const downloadMutation = useDownloadFile();

  const file = fileQuery.data;

  function handleDownload() {
    if (!id) return;
    downloadMutation.mutate(id);
  }

  function handleDelete() {
    if (!id || !confirm("Are you sure you want to delete this file?")) return;
    deleteMutation.mutate(id, {
      onSuccess: () => navigate("/files"),
    });
  }

  if (fileQuery.isPending) {
    return (
      <DashboardLayout>
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (fileQuery.error || !file) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="text-on-surface-variant mb-4">
            {fileQuery.error?.message || "File not found"}
          </p>
          <button
            onClick={() => navigate("/files")}
            className="text-primary hover:underline"
          >
            Back to files
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="File Details">
      <div className="">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-on-surface-variant text-sm mb-6">
          <button
            onClick={() => navigate("/files")}
            className="hover:text-primary transition-colors"
          >
            Files
          </button>
          <span className="material-symbols-outlined text-[16px]">
            chevron_right
          </span>
          <span className="text-on-surface">{file.filename}</span>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-surface-container-highest flex items-center justify-center">
              <span className="material-symbols-outlined text-on-surface-variant text-2xl">
                description
              </span>
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="font-headline-lg text-headline-lg text-on-surface">
                  {file.filename}
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded bg-green-500/10 text-green-500 font-bold uppercase">
                  STABLE
                </span>
              </div>
              <p className="text-on-surface-variant text-sm">
                {file.type === "scheduled" ? "Scheduled" : "Manual"} backup •{" "}
                {file.connectionType} • Created{" "}
                {new Date(file.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleDownload}
              disabled={downloadMutation.isPending}
              className="px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label-md flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">
                download
              </span>
              {downloadMutation.isPending ? "Downloading..." : "Download"}
            </button>
            <button
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="px-3 py-2.5 bg-[#ef4444]/10 text-[#ef4444] border border-[#ef4444]/20 rounded-lg active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">
                delete
              </span>
            </button>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <FileInfoCard file={file} />
          <S3LocationCard file={file} />
        </div>

        {/* Lifecycle Events */}
        <LifecycleEvents file={file} />
      </div>
    </DashboardLayout>
  );
}
