import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { TestConnectionResult } from "../../../shared/types";
import {
  useConnection,
  useDeleteConnection,
} from "../hooks/useConnections";
import { connectionsApi } from "../../../services/connectionsApi";
import ConnectionInfoCard from "../components/ConnectionInfoCard";
import TestResultBanner from "../components/TestResultBanner";
import DetailSkeleton from "../components/DetailSkeleton";

export default function ConnectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const connectionQuery = useConnection(id!);
  const deleteMutation = useDeleteConnection();

  const [testResult, setTestResult] = useState<TestConnectionResult | null>(
    null
  );
  const [isTesting, setIsTesting] = useState(false);

  const connection = connectionQuery.data;

  async function handleTest() {
    if (!id) return;
    setIsTesting(true);
    try {
      const res = await connectionsApi.test(id);
      setTestResult(res);
      connectionQuery.refetch();
    } catch (err) {
      setTestResult({
        success: false,
        message: err instanceof Error ? err.message : "Test failed",
      });
    } finally {
      setIsTesting(false);
    }
  }

  function handleDelete() {
    if (!id || !confirm("Are you sure you want to delete this connection?"))
      return;
    deleteMutation.mutate(id, {
      onSuccess: () => navigate("/connections"),
    });
  }

  if (connectionQuery.isPending) {
    return (
      <DashboardLayout>
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (connectionQuery.error || !connection) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="text-on-surface-variant mb-4">
            {connectionQuery.error?.message || "Connection not found"}
          </p>
          <button
            onClick={() => navigate("/connections")}
            className="text-primary hover:underline"
          >
            Back to connections
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={connection.name}>
      <div className="">
        {/* Actions */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => navigate("/connections")}
            className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            Back to connections
          </button>
          <div className="flex gap-3">
            <button
              onClick={handleTest}
              disabled={isTesting}
              className="px-4 py-2 bg-surface-container-low border border-outline-variant text-on-surface rounded-lg font-label-md flex items-center gap-2 hover:bg-surface-container-high active:scale-95 transition-all disabled:opacity-50"
            >
              {isTesting ? (
                <svg
                  className="spinner"
                  viewBox="0 0 50 50"
                  style={{ width: 16, height: 16 }}
                >
                  <circle
                    className="path"
                    cx="25"
                    cy="25"
                    fill="none"
                    r="20"
                    stroke-width="5"
                  />
                </svg>
              ) : (
                <span className="material-symbols-outlined text-[18px]">
                  power
                </span>
              )}
              Test Connection
            </button>
            <button
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="px-4 py-2 bg-[#ef4444]/10 text-[#ef4444] border border-[#ef4444]/20 rounded-lg font-label-md flex items-center gap-2 hover:bg-[#ef4444]/20 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">
                delete
              </span>
              Delete
            </button>
          </div>
        </div>

        {/* Connection Info */}
        <ConnectionInfoCard connection={connection} />

        {/* Test Result */}
        {testResult && <TestResultBanner result={testResult} />}

        {/* Error Message */}
        {connection.errorMessage && (
          <div className="mt-4 p-4 rounded-xl bg-[#ef4444]/5 border border-[#ef4444]/20">
            <p className="text-[#ef4444] text-sm">{connection.errorMessage}</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
