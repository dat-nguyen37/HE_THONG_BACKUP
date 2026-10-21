/**
 * Xoá 4 bảng của kiến trúc FileSync cũ (destinations/rules/schedules/job_files — đã gỡ code 2026-10-21).
 * `sequelize.sync({ alter: true })` không tự xoá bảng nên DB cài trước đó vẫn còn chúng.
 *
 *   # Chạy thử (chỉ in số dòng mỗi bảng):
 *   node dist/scripts/drop-legacy-filesync-tables.js
 *   # Xoá thật (trong 1 transaction):
 *   node dist/scripts/drop-legacy-filesync-tables.js --apply
 *
 * Chỉ xoá khi cả 4 bảng đều rỗng. Bảng còn dữ liệu → dừng, không xoá gì;
 * thêm --force nếu chắc chắn bỏ dữ liệu cũ (nên backup DB quản lý trước).
 */
import dotenv from "dotenv";
dotenv.config();

import { QueryTypes } from "sequelize";
import sequelize from "../database/config";

// Thứ tự: bảng con trước bảng cha (khoá ngoại)
const LEGACY_TABLES = ["filesync_job_files", "filesync_rules", "filesync_schedules", "filesync_destinations"];

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const force = process.argv.includes("--force");
  console.log(apply ? "🔧 Chế độ GHI (--apply)" : "🔎 Chế độ chạy thử (thêm --apply để xoá)");
  await sequelize.authenticate();

  try {
    const existing: { name: string; rows: number }[] = [];
    for (const name of LEGACY_TABLES) {
      const [{ reg }] = await sequelize.query<{ reg: string | null }>("SELECT to_regclass(:name) AS reg", {
        replacements: { name: `public.${name}` },
        type: QueryTypes.SELECT,
      });
      if (!reg) {
        console.log(`  ⚪ ${name}: không có`);
        continue;
      }
      // Tên bảng lấy từ hằng LEGACY_TABLES, không từ input
      const [{ count }] = await sequelize.query<{ count: string }>(`SELECT count(*) AS count FROM "${name}"`, { type: QueryTypes.SELECT });
      existing.push({ name, rows: Number(count) });
      console.log(`  ${Number(count) ? "🟠" : "🟢"} ${name}: ${count} dòng`);
    }

    if (existing.length === 0) {
      console.log("✅ Không còn bảng cũ nào — không cần làm gì");
      return;
    }
    const withData = existing.filter((t) => t.rows > 0);
    if (withData.length > 0 && !force) {
      console.log(`❌ ${withData.map((t) => t.name).join(", ")} còn dữ liệu — dừng. Thêm --force nếu chắc chắn muốn xoá.`);
      process.exitCode = 1;
      return;
    }
    if (!apply) {
      console.log(`ℹ️ Sẽ xoá: ${existing.map((t) => t.name).join(", ")}. Chạy lại với --apply để xoá.`);
      return;
    }

    await sequelize.transaction(async (transaction) => {
      for (const t of existing) {
        await sequelize.query(`DROP TABLE IF EXISTS "${t.name}" CASCADE`, { transaction });
      }
    });
    console.log(`✅ Đã xoá ${existing.length} bảng: ${existing.map((t) => t.name).join(", ")}`);
  } finally {
    await sequelize.close();
  }
}

main().catch((error) => {
  console.error("❌ Lỗi:", error.message);
  process.exit(1);
});
