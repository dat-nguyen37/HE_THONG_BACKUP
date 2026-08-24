import { FileDetail } from "../../../services/filesApi";

interface Props {
  file: FileDetail;
}

export default function S3LocationCard({ file }: Props) {
  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-primary text-[20px]">
          cloud
        </span>
        <h3 className="font-headline-sm text-headline-sm text-on-surface">
          MinIO Location
        </h3>
      </div>
      {file.s3Key ? (
        <div className="bg-surface-container-lowest rounded-lg p-4 border border-outline-variant font-mono text-sm space-y-3">
          <div>
            <span className="text-on-surface-variant text-[10px] uppercase tracking-wider block mb-1">
              BUCKET
            </span>
            <span className="text-primary">{file.s3Bucket}</span>
          </div>
          <div>
            <span className="text-on-surface-variant text-[10px] uppercase tracking-wider block mb-1">
              KEY
            </span>
            <span className="text-on-surface text-xs break-all">
              {file.s3Key}
            </span>
          </div>
          <div className="flex gap-6">
            <div>
              <span className="text-on-surface-variant text-[10px] uppercase tracking-wider block mb-1">
                REGION
              </span>
              <span className="text-on-surface">{file.s3Region || "us-east-1"}</span>
            </div>
            <div>
              <span className="text-on-surface-variant text-[10px] uppercase tracking-wider block mb-1">
                ENCRYPTION
              </span>
              <span className="text-on-surface">AES-256</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-surface-container-lowest rounded-lg p-4 border border-outline-variant">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-on-surface-variant">
              hard_drive
            </span>
            <span className="text-on-surface-variant text-sm">
              Local storage
            </span>
          </div>
          <p className="text-on-surface text-sm mt-2 font-mono text-xs break-all">
            {file.filename}
          </p>
        </div>
      )}
    </div>
  );
}
