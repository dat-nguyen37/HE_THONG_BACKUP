import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import SourcesTab from "../components/SourcesTab";
import JobsConfigTab from "../components/JobsConfigTab";
import JobsTab from "../components/JobsTab";

type TabType = "sources" | "jobs" | "runs";

const TABS: Array<{ id: TabType; label: string; icon: string }> = [
  { id: "sources", label: "Nguồn & Máy đích", icon: "dns" },
  { id: "jobs", label: "Công việc", icon: "sync" },
  { id: "runs", label: "Lịch sử", icon: "history" },
];

export default function FileSyncPage() {
  const [activeTab, setActiveTab] = useState<TabType>("sources");

  return (
    <DashboardLayout title="FileSync">
      <div className="space-y-6">
        {/* Tabs Header */}
        <div className="border-b border-outline-variant">
          <nav className="flex gap-1 -mb-px">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-on-surface-variant hover:text-on-surface hover:border-outline-variant"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === "sources" && <SourcesTab />}
          {activeTab === "jobs" && <JobsConfigTab />}
          {activeTab === "runs" && <JobsTab />}
        </div>
      </div>
    </DashboardLayout>
  );
}
