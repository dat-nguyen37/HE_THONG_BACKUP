import fs from "fs";
import path from "path";
import { Op } from "sequelize";
import Backup from "./models/Backup";
import Restore from "./models/Restore";
import FileSyncRun from "./models/FileSyncRun";
import FileSyncJob from "./models/FileSyncJob";

/**
 * Chạy 1 lần khi khởi động (trước khi bật scheduler).
 * Job đang chạy dở lúc server tắt/crash không bao giờ tự kết thúc → UI poll mãi.
 * Ở thời điểm khởi động không có job nào thật sự đang chạy, nên mọi bản ghi
 * "đang chạy" đều là bản ghi mồ côi → chuyển sang failed và dọn file tạm.
 */
const INTERRUPTED_MESSAGE = "Bị gián đoạn do server khởi động lại";

const BACKUP_DIR = process.env.BACKUP_DIR || path.join(process.cwd(), "backups");
const RESTORE_TEMP_DIR = path.join(process.cwd(), "temp_restores");
// Chỉ xoá file dump tạm do hệ thống tạo: <tên>_YYYY-MM-DDTHH-MM-SS[...]
const DUMP_TEMP_PATTERN = /_\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}/;

export async function recoverInterruptedJobs(): Promise<void> {
  const now = new Date();

  const [backups] = await Backup.update(
    { status: "failed", errorMessage: INTERRUPTED_MESSAGE, completedAt: now } as any,
    { where: { status: { [Op.in]: ["pending", "dumping", "compressing", "uploading"] } } },
  );

  const [restores] = await Restore.update(
    {
      status: "failed",
      errorMessage: `${INTERRUPTED_MESSAGE}. Nếu đang ở bước restore, DB đích có thể chưa hoàn chỉnh — dùng safety snapshot để khôi phục.`,
      completedAt: now,
    } as any,
    { where: { status: { [Op.in]: ["pending", "downloading", "creating_safety_snapshot", "restoring"] } } },
  );

  const interruptedRuns = await FileSyncRun.findAll({
    where: { status: "running" },
  });

  for (const run of interruptedRuns) {
    let logs: string[] = [];
    if (run.logs) {
      if (Array.isArray(run.logs)) {
        logs = [...run.logs];
      } else if (typeof run.logs === "string") {
        try {
          logs = JSON.parse(run.logs);
        } catch {
          logs = [run.logs];
        }
      }
    }
    const duration = run.startedAt ? Math.max(0, now.getTime() - new Date(run.startedAt).getTime()) : 0;
    logs.push(
      "",
      "═══════════════════════════════════════════════",
      "❌ [FileSync] ĐỒNG BỘ THẤT BẠI",
      `  Lỗi: ${INTERRUPTED_MESSAGE}`,
      "═══════════════════════════════════════════════",
    );

    await run.update({
      status: "failed",
      completedAt: now,
      duration,
      errors: JSON.stringify([INTERRUPTED_MESSAGE]),
      logs: JSON.stringify(logs),
    } as any);

    if (run.jobId) {
      await FileSyncJob.update(
        {
          lastRunAt: run.startedAt || now,
          lastStatus: "failed",
          lastLogs: logs,
        } as any,
        { where: { id: run.jobId } },
      );
    }
  }

  const runs = interruptedRuns.length;

  const [jobs] = await FileSyncJob.update(
    { lastStatus: "failed" } as any,
    { where: { lastStatus: "running" } },
  );

  if (backups + restores + runs + jobs > 0) {
    console.log(
      `🧯 Đã đánh dấu failed các job bị gián đoạn: ${backups} backup, ${restores} restore, ${runs} FileSync run, ${jobs} FileSync job`,
    );
  }

  // Dọn file tạm còn sót từ các lần chạy bị gián đoạn
  let removed = 0;
  if (fs.existsSync(RESTORE_TEMP_DIR)) {
    for (const entry of fs.readdirSync(RESTORE_TEMP_DIR)) {
      fs.rmSync(path.join(RESTORE_TEMP_DIR, entry), { recursive: true, force: true });
      removed++;
    }
  }
  if (fs.existsSync(BACKUP_DIR)) {
    for (const entry of fs.readdirSync(BACKUP_DIR)) {
      if (!DUMP_TEMP_PATTERN.test(entry)) continue;
      fs.rmSync(path.join(BACKUP_DIR, entry), { recursive: true, force: true });
      removed++;
    }
  }
  if (removed > 0) {
    console.log(`🧹 Đã dọn ${removed} file/thư mục tạm còn sót`);
  }
}
