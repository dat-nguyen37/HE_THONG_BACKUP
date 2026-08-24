import { useState, useEffect } from "react";
import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
} from "../hooks/useSettings";

export default function NotificationsTab() {
  const prefsQuery = useNotificationPreferences();
  const updateMutation = useUpdateNotificationPreferences();

  const [prefs, setPrefs] = useState({
    notifyOnBackupSuccess: true,
    notifyOnBackupFailure: true,
    notifyOnRestoreSuccess: true,
    notifyOnRestoreFailure: true,
    notifyOnScheduleMissed: true,
    maxEmailsPerHour: 10,
  });

  useEffect(() => {
    if (prefsQuery.data) {
      setPrefs({
        notifyOnBackupSuccess: prefsQuery.data.notifyOnBackupSuccess,
        notifyOnBackupFailure: prefsQuery.data.notifyOnBackupFailure,
        notifyOnRestoreSuccess: prefsQuery.data.notifyOnRestoreSuccess,
        notifyOnRestoreFailure: prefsQuery.data.notifyOnRestoreFailure,
        notifyOnScheduleMissed: prefsQuery.data.notifyOnScheduleMissed,
        maxEmailsPerHour: prefsQuery.data.maxEmailsPerHour,
      });
    }
  }, [prefsQuery.data]);

  function handleSave() {
    updateMutation.mutate(prefs);
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-on-surface mb-1">
        Tùy chọn Thông báo
      </h2>
      <p className="text-on-surface-variant text-sm mb-6">
        Cấu hình loại thông báo nào sẽ được gửi qua email
      </p>

      <div className="space-y-4">
        {[
          {
            key: "notifyOnBackupSuccess",
            label: "Backup thành công",
            desc: "Gửi email khi backup hoàn thành",
          },
          {
            key: "notifyOnBackupFailure",
            label: "Backup thất bại",
            desc: "Gửi email khi backup gặp lỗi",
          },
          {
            key: "notifyOnRestoreSuccess",
            label: "Restore thành công",
            desc: "Gửi email khi restore hoàn thành",
          },
          {
            key: "notifyOnRestoreFailure",
            label: "Restore thất bại",
            desc: "Gửi email khi restore gặp lỗi",
          },
          {
            key: "notifyOnScheduleMissed",
            label: "Lịch chạy bị bỏ lỡ",
            desc: "Gửi email khi scheduled backup không chạy được",
          },
        ].map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between p-4 bg-surface-container-low border border-outline-variant rounded-xl"
          >
            <div>
              <p className="text-on-surface font-medium">{item.label}</p>
              <p className="text-on-surface-variant text-xs mt-0.5">
                {item.desc}
              </p>
            </div>
            <button
              onClick={() =>
                setPrefs({ ...prefs, [item.key]: !(prefs as any)[item.key] })
              }
              className={`w-10 h-5 rounded-full transition-colors ${
                (prefs as any)[item.key]
                  ? "bg-primary"
                  : "bg-surface-container-highest"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  (prefs as any)[item.key]
                    ? "translate-x-5"
                    : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
        ))}

        <div className="p-4 bg-surface-container-low border border-outline-variant rounded-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-on-surface font-medium">
                Giới hạn email / giờ
              </p>
              <p className="text-on-surface-variant text-xs mt-0.5">
                Số email tối đa gửi trong 1 giờ
              </p>
            </div>
            <input
              type="number"
              value={prefs.maxEmailsPerHour}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  maxEmailsPerHour: parseInt(e.target.value) || 10,
                })
              }
              min="1"
              max="100"
              className="w-20 bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-1.5 text-on-surface text-center focus:border-primary outline-none"
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={updateMutation.isPending}
          className="px-6 py-2.5 bg-primary text-on-primary rounded-lg hover:opacity-90 disabled:opacity-50 transition-colors"
        >
          {updateMutation.isPending ? "Đang lưu..." : "Lưu tùy chọn"}
        </button>
      </div>
    </div>
  );
}
