/**
 * Restore Command Utility
 * Tạo restore command cho các loại database.
 * Lệnh được chạy bằng spawn KHÔNG shell: mỗi phần tử args là 1 tham số,
 * mật khẩu truyền qua env (không nối vào chuỗi lệnh).
 */

import {
  assertSafeArg,
  escapeSqlBracketIdent,
  escapeSqlString,
} from "./command-safety";
import { writeMongoToolConfig } from "./mongo-uri";

interface RestoreOptions {
  type: string;
  host: string;
  port: number;
  username: string;
  password: string;
  databaseName: string;
  filePath: string;
  uri?: string;
}

export interface RestoreCommand {
  command: string;
  args: string[];
  env: Record<string, string>;
  useStdin?: boolean;
  stdinFile?: string;
  /** Xoá file cấu hình tạm chứa mật khẩu — gọi sau khi lệnh chạy xong, kể cả khi lỗi */
  cleanup?: () => void;
}

export function buildRestoreCommand(options: RestoreOptions): RestoreCommand {
  const { type, host, port, username, password, databaseName, filePath, uri } = options;

  assertSafeArg("host", host);
  assertSafeArg("username", username);
  assertSafeArg("databaseName", databaseName);
  assertSafeArg("filePath", filePath);

  switch (type) {
    case "postgresql":
      return {
        command: "pg_restore",
        args: [
          "-h", host,
          "-p", port.toString(),
          "-U", username,
          "-d", databaseName,
          "--clean",
          "--if-exists",
          "--no-owner",
          "--no-acl",
          filePath,
        ],
        env: { PGPASSWORD: password },
      };

    case "mysql":
      return {
        command: "mysql",
        args: [
          "-h", host,
          "-P", port.toString(),
          "-u", username,
          databaseName,
        ],
        env: { MYSQL_PWD: password },
        useStdin: true,
        stdinFile: filePath,
      };

    case "mongodb":
    {
      // URI (có mật khẩu) và mật khẩu đi qua file --config tạm, không nằm trên argv
      if (uri) {
        const cfg = writeMongoToolConfig({ uri });
        return {
          command: "mongorestore",
          args: [`--config=${cfg.configPath}`, `--db=${databaseName}`, "--drop", filePath],
          env: {},
          cleanup: cfg.cleanup,
        };
      }
      const cfg = username ? writeMongoToolConfig({ password }) : null;
      return {
        command: "mongorestore",
        args: [
          `--host=${host}`,
          `--port=${port.toString()}`,
          // authenticationDatabase giống mongodump — user tạo ở DB admin (thường gặp) mới xác thực được
          ...(cfg
            ? [`--username=${username}`, `--config=${cfg.configPath}`, "--authenticationDatabase=admin"]
            : []),
          `--db=${databaseName}`,
          "--drop",
          filePath,
        ],
        env: {},
        cleanup: cfg?.cleanup,
      };
    }

    case "mssql":
      return {
        command: "sqlcmd",
        args: [
          "-b", // lỗi SQL → exit code ≠ 0 (mặc định sqlcmd vẫn trả 0)
          "-S", `${host},${port}`,
          "-U", username,
          "-d", databaseName,
          "-Q",
          `RESTORE DATABASE [${escapeSqlBracketIdent(databaseName)}] FROM DISK = N'${escapeSqlString(filePath)}' WITH REPLACE`,
        ],
        env: { SQLCMDPASSWORD: password },
      };

    default:
      throw new Error(`Unsupported database type: ${type}`);
  }
}
