import { TestConnectionResult } from "../../../shared/types";

interface Props {
  result: TestConnectionResult;
}

export default function TestResultBanner({ result }: Props) {
  return (
    <div
      className={`p-4 rounded-xl border ${
        result.success
          ? "bg-success/5 border-success/20"
          : "bg-error/5 border-error/20"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`material-symbols-outlined ${result.success ? "text-success" : "text-error"}`}
        >
          {result.success ? "check_circle" : "error"}
        </span>
        <span
          className={result.success ? "text-success" : "text-error"}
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
