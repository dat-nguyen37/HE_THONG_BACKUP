import { TestConnectionResult } from "../../../shared/types";

interface Props {
  result: TestConnectionResult;
}

export default function TestResultBanner({ result }: Props) {
  return (
    <div
      className={`p-4 rounded-xl border ${
        result.success
          ? "bg-green-500/5 border-green-500/20"
          : "bg-[#ef4444]/5 border-[#ef4444]/20"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`material-symbols-outlined ${result.success ? "text-green-500" : "text-[#ef4444]"}`}
        >
          {result.success ? "check_circle" : "error"}
        </span>
        <span
          className={result.success ? "text-green-500" : "text-[#ef4444]"}
        >
          {result.message}
        </span>
        {result.latencyMs && (
          <span className="text-on-surface-variant text-sm ml-auto">
            {result.latencyMs}ms
          </span>
        )}
      </div>
    </div>
  );
}
