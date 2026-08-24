import { Restore } from "../../../services/restoresApi";

interface Props {
  restore: Restore;
}

export default function RestoreResultBanner({ restore }: Props) {
  const isSuccess = restore.status === "completed";
  const isCancelled = restore.status === "cancelled";

  return (
    <div
      className={`p-5 rounded-xl border mb-6 ${
        isSuccess
          ? "bg-green-500/5 border-green-500/20"
          : "bg-[#ef4444]/5 border-[#ef4444]/20"
      }`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`material-symbols-outlined text-3xl ${isSuccess ? "text-green-500" : "text-[#ef4444]"}`}
        >
          {isSuccess ? "check_circle" : "error"}
        </span>
        <div>
          <p
            className={`font-headline-sm text-headline-sm ${isSuccess ? "text-green-500" : "text-[#ef4444]"}`}
          >
            {isSuccess
              ? "Restore Completed"
              : isCancelled
                ? "Restore Cancelled"
                : "Restore Failed"}
          </p>
          {restore.errorMessage && (
            <p className="text-on-surface-variant text-sm mt-1">
              {restore.errorMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
