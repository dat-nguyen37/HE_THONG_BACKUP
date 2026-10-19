import DashboardLayout from "../../../shared/components/DashboardLayout";
import Tabs, { useTabParam } from "../../../shared/components/Tabs";
import SmtpTab from "../components/SmtpTab";
import NotificationsTab from "../components/NotificationsTab";
import SecurityTab from "../components/SecurityTab";

const TABS = ["email", "notifications", "security"] as const;
type Tab = (typeof TABS)[number];

export default function SettingsPage() {
  const [tab, setTab] = useTabParam(TABS, "email");

  return (
    <DashboardLayout title="Cài đặt">
      <div className="flex flex-col gap-5">
        <Tabs<Tab>
          tabs={[
            { key: "email", label: "Email (SMTP)", icon: "mail" },
            { key: "notifications", label: "Thông báo", icon: "notifications" },
            { key: "security", label: "Bảo mật", icon: "shield_lock" },
          ]}
          active={tab}
          onChange={setTab}
        />
        {tab === "email" && <SmtpTab />}
        {tab === "notifications" && <NotificationsTab />}
        {tab === "security" && <SecurityTab />}
      </div>
    </DashboardLayout>
  );
}
