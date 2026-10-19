/**
 * Mã hoá lại toàn bộ secret trong DB bằng khoá mới.
 *
 * Dùng khi chuyển từ khoá mặc định (ENCRYPTION_KEY chưa đặt) sang khoá riêng,
 * hoặc khi cần xoay vòng khoá.
 *
 *   # Chạy thử (không ghi DB):
 *   NEW_ENCRYPTION_KEY=<khoá mới ≥ 32 ký tự> node dist/scripts/rotate-encryption-key.js
 *   # Ghi thật (trong 1 transaction):
 *   NEW_ENCRYPTION_KEY=<khoá mới> node dist/scripts/rotate-encryption-key.js --apply
 *
 * Khoá cũ: OLD_ENCRYPTION_KEY → ENCRYPTION_KEY hiện tại → khoá mặc định cũ.
 * Sau khi chạy --apply thành công: đặt ENCRYPTION_KEY=<khoá mới> trong .env rồi khởi động lại backend.
 * Nên backup DB quản lý trước khi chạy.
 */
import dotenv from "dotenv";
dotenv.config();

import sequelize from "../database/config";
import Connection from "../database/models/Connection";
import EmailConfig from "../database/models/EmailConfig";
import TwoFactorConfig from "../database/models/TwoFactorConfig";
import FileSyncSource from "../database/models/FileSyncSource";
import FileSyncDestination from "../database/models/FileSyncDestination";
import SshServer from "../database/models/SshServer";
import encryptionService, {
  LEGACY_DEFAULT_ENCRYPTION_KEY,
} from "../modules/connection/services/encryption.service";

type Triple = [encrypted: string, iv: string, tag: string];

const TARGETS: { name: string; model: any; triples: Triple[] }[] = [
  { name: "connections", model: Connection, triples: [["passwordEncrypted", "encryptionIv", "encryptionTag"]] },
  { name: "email_configs", model: EmailConfig, triples: [["smtpPasswordEncrypted", "encryptionIv", "encryptionTag"]] },
  { name: "two_factor_configs", model: TwoFactorConfig, triples: [["secretEncrypted", "encryptionIv", "encryptionTag"]] },
  {
    name: "filesync_sources",
    model: FileSyncSource,
    triples: [
      ["passwordEncrypted", "passwordIv", "passwordTag"],
      ["privateKeyEncrypted", "privateKeyIv", "privateKeyTag"],
      ["accessKeyEncrypted", "accessKeyIv", "accessKeyTag"],
      ["secretKeyEncrypted", "secretKeyIv", "secretKeyTag"],
    ],
  },
  {
    name: "filesync_destinations",
    model: FileSyncDestination,
    triples: [
      ["passwordEncrypted", "passwordIv", "passwordTag"],
      ["privateKeyEncrypted", "privateKeyIv", "privateKeyTag"],
    ],
  },
  {
    name: "ssh_servers",
    model: SshServer,
    triples: [
      ["password_encrypted", "password_iv", "password_tag"],
      ["private_key_encrypted", "private_key_iv", "private_key_tag"],
      ["passphrase_encrypted", "passphrase_iv", "passphrase_tag"],
    ],
  },
];

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const oldKey =
    process.env.OLD_ENCRYPTION_KEY ||
    process.env.ENCRYPTION_KEY ||
    LEGACY_DEFAULT_ENCRYPTION_KEY;
  const newKey = process.env.NEW_ENCRYPTION_KEY;

  if (!newKey || Buffer.from(newKey, "utf-8").length < 32) {
    throw new Error("NEW_ENCRYPTION_KEY bắt buộc và phải dài tối thiểu 32 byte");
  }
  if (newKey === oldKey) {
    throw new Error("NEW_ENCRYPTION_KEY trùng với khoá cũ");
  }

  console.log(apply ? "🔐 Chế độ GHI (--apply)" : "🔎 Chế độ chạy thử (thêm --apply để ghi)");
  await sequelize.authenticate();

  const transaction = await sequelize.transaction();
  let total = 0;
  const failures: string[] = [];

  try {
    for (const target of TARGETS) {
      const rows = await target.model.findAll({ transaction });
      let count = 0;

      for (const row of rows) {
        const changes: Record<string, string> = {};

        for (const [encField, ivField, tagField] of target.triples) {
          const encrypted = row.get(encField);
          const iv = row.get(ivField);
          const tag = row.get(tagField);
          if (!encrypted || !iv || !tag) continue;

          try {
            const plain = encryptionService.decryptWithKey(encrypted, iv, tag, oldKey);
            const next = encryptionService.encryptWithKey(plain, newKey);
            changes[encField] = next.encrypted;
            changes[ivField] = next.iv;
            changes[tagField] = next.tag;
          } catch {
            failures.push(`${target.name}#${row.get("id")}.${encField}`);
          }
        }

        if (Object.keys(changes).length > 0) {
          count++;
          if (apply) {
            await row.update(changes, { transaction, hooks: false, silent: true });
          }
        }
      }

      console.log(`   ${target.name}: ${count}/${rows.length} bản ghi`);
      total += count;
    }

    if (failures.length > 0) {
      // Không ghi nửa vời: khoá cũ sai cho một phần dữ liệu → huỷ toàn bộ
      throw new Error(
        `Không giải mã được ${failures.length} trường bằng khoá cũ: ${failures.join(", ")}`,
      );
    }

    if (apply) {
      await transaction.commit();
      console.log(`✅ Đã mã hoá lại ${total} bản ghi. Đặt ENCRYPTION_KEY=<khoá mới> trong .env rồi khởi động lại backend.`);
    } else {
      await transaction.rollback();
      console.log(`✅ Chạy thử OK: ${total} bản ghi sẽ được mã hoá lại.`);
    }
  } catch (error) {
    await transaction.rollback();
    throw error;
  } finally {
    await sequelize.close();
  }
}

main().catch((error) => {
  console.error("❌", error.message || error);
  process.exit(1);
});
