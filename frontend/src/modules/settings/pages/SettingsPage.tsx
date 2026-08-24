import { useState } from "react";
import DashboardLayout from "../../../shared/components/DashboardLayout";
import { useRecipients } from "../hooks/useSettings";
import SmtpTab from "../components/SmtpTab";
import RecipientsTab from "../components/RecipientsTab";
import NotificationsTab from "../components/NotificationsTab";
import SecurityTab from "../components/SecurityTab";

type TabType = "smtp" | "recipients" | "notifications" | "security";

const TABS: { key: TabType; label: string; icon: string }[] = [
  { key: "smtp", label: "Cấu hình SMTP", icon: "📧" },
  { key: "recipients", label: "Người nhận", icon: "👥" },
  { key: "notifications", label: "Thông báo", icon: "🔔" },
  { key: "security", label: "Bảo mật", icon: "🔒" },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabType>("smtp");
  const recipientsQuery = useRecipients();
  const recipientCount = recipientsQuery.data?.length ?? 0;

  return (
    <DashboardLayout title="Cài đặt">
      <div className="">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-on-surface">Cài đặt</h1>
          <p className="text-on-surface-variant mt-1">
            Quản lý cài đặt ứng dụng
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-surface-container-low p-1 rounded-lg">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {tab.icon} {tab.label}
              {tab.key === "recipients" && recipientCount > 0 && (
                <span className="ml-1 text-xs opacity-70">
                  ({recipientCount})
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
          {activeTab === "smtp" && <SmtpTab />}
          {activeTab === "recipients" && <RecipientsTab />}
          {activeTab === "notifications" && <NotificationsTab />}
          {activeTab === "security" && <SecurityTab />}
        </div>
      </div>
    </DashboardLayout>
  );
}
