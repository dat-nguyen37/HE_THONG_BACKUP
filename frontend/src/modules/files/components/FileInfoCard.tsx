import { FileDetail } from "../../../services/filesApi";
import { formatFileSize } from "../../../shared/utils/format";
import { DB_TYPE_COLORS, DB_TYPE_ICONS } from "../constants";

interface Props {
  file: FileDetail;
}

export default function FileInfoCard({ file }: Props) {
  const dbColor = DB_TYPE_COLORS[file.connectionType] || "#666";

  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-primary text-[20px]">
          info
        </span>
        <h3 className="font-headline-sm text-headline-sm text-on-surface">
          File Information
        </h3>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <span className="text-on-surface-variant text-xs font-medium uppercase tracking-wider">
            Database
          </span>
          <div className="flex items-center gap-2 mt-1.5">
            <span
              className="material-symbols-outlined text-[16px]"
              style={{ color: dbColor }}
            >
              {DB_TYPE_ICONS[file.connectionType] || "database"}
            </span>
            <span className="text-on-surface text-sm">
              {file.connectionName}
            </span>
          </div>
        </div>
        <div>
          <span className="text-on-surface-variant text-xs font-medium uppercase tracking-wider">
            Created
          </span>
          <p className="text-on-surface text-sm mt-1.5">
            {new Date(file.createdAt).toLocaleString()}
          </p>
        </div>
        <div>
          <span className="text-on-surface-variant text-xs font-medium uppercase tracking-wider">
            Type
          </span>
          <p className="text-on-surface text-sm mt-1.5 capitalize">
            {file.connectionType} backup
          </p>
        </div>
        <div>
          <span className="text-on-surface-variant text-xs font-medium uppercase tracking-wider">
            Size
          </span>
          <p className="text-on-surface text-sm mt-1.5">
            {file.fileSize ? formatFileSize(file.fileSize) : "N/A"}
            {file.compressedSize && (
              <span className="text-primary text-xs ml-1">
                ({formatFileSize(file.compressedSize)} compressed)
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Integrity / Compression / Retention */}
      <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-outline-variant">
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant text-center">
          <span className="text-on-surface-variant text-[10px] uppercase tracking-wider">
            Integrity
          </span>
          <p className="text-green-500 text-sm font-medium mt-1 flex items-center justify-center gap-1">
            <span className="material-symbols-outlined text-[14px]">
              verified
            </span>{" "}
            Verified
          </p>
        </div>
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant text-center">
          <span className="text-on-surface-variant text-[10px] uppercase tracking-wider">
            Compression
          </span>
          <p className="text-on-surface text-sm mt-1">Gzip</p>
        </div>
        <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant text-center">
          <span className="text-on-surface-variant text-[10px] uppercase tracking-wider">
            Retention
          </span>
          <p className="text-on-surface text-sm mt-1">90 Days</p>
        </div>
      </div>
    </div>
  );
}
