import { DatabaseType } from "../modules/backup/types/backup.types";
import os from "os"
import fs from "fs"
import path from "path"
import {
  assertSafeArg,
  escapeSqlBracketIdent,
  escapeSqlString,
} from "./command-safety";


/**
 * Dump Command Utility
 * Tạo dump command cho các loại database.
 * Lệnh được chạy bằng spawn KHÔNG shell: mỗi phần tử args là 1 tham số,
 * mật khẩu truyền qua env (không nối vào chuỗi lệnh).
 */

interface DumpOptions {
  type: DatabaseType;
  host: string;
  port: number;
  username: string;
  password: string;
  databaseName: string;
  outputPath: string;
  uri?: string;
}

export interface DumpCommand {
  command: string;
  args: string[];
  env: Record<string, string>;
}

export function buildDumpCommand(options: DumpOptions): DumpCommand {
  const { type, host, port, username, password, databaseName, outputPath, uri } =
    options;

  assertSafeArg("host", host);
  assertSafeArg("username", username);
  assertSafeArg("databaseName", databaseName);

  switch (type) {
    case "postgresql":
      return {
        command: "pg_dump",
        args: [
          "-h", host,
          "-p", port.toString(),
          "-U", username,
          "-d", databaseName,
          "-f", outputPath,
          "--no-owner",
          "--no-acl",
          "-Fc",
        ],
        env: { PGPASSWORD: password },
      };

    case "mysql":
      return {
        command: "mysqldump",
        args: [
          "-h", host,
          "-P", port.toString(),
          "-u", username,
          "-r", outputPath,
          databaseName,
        ],
        env: { MYSQL_PWD: password },
      };

    case "mongodb":
      // Use URI for mongodb+srv (Atlas), otherwise use host/port
      if (uri) {
        return {
          command: "mongodump",
          args: [`--uri=${uri}`, `--db=${databaseName}`, `--out=${outputPath}`],
          env: {},
        };
      }
      return {
        command: "mongodump",
        args: [
          `--host=${host}`,
          `--port=${port.toString()}`,
          ...(username
            ? [
                `--username=${username}`,
                `--password=${password}`,
                "--authenticationDatabase=admin",
              ]
            : []),
          `--db=${databaseName}`,
          `--out=${outputPath}`,
        ],
        env: {},
      };

    case "mssql": {
      const mssqlOutputPath = outputPath.replace(/\//g, "\\");

      const sqlContent = `BACKUP DATABASE [${escapeSqlBracketIdent(databaseName)}] TO DISK = N'${escapeSqlString(mssqlOutputPath)}' WITH FORMAT;`;
      const tempSqlFile = path.join(os.tmpdir(), `backup_${Date.now()}.sql`);
      fs.writeFileSync(tempSqlFile, sqlContent, "utf8");

      return {
        command: "sqlcmd",
        args: [
          "-b", // lỗi SQL → exit code ≠ 0 (mặc định sqlcmd vẫn trả 0)
          "-S", `${host},${port}`,
          "-U", username,
          "-d", databaseName,
          "-i", tempSqlFile, // đọc từ file .sql tạm, KHÔNG phải outputPath
          "-o", `${mssqlOutputPath}.log`,
        ],
        env: { SQLCMDPASSWORD: password },
      };
    }

    default:
      throw new Error(`Unsupported database type: ${type}`);
  }
}

export function getDumpFileExtension(type: DatabaseType): string {
  switch (type) {
    case "postgresql":
      return ".dump";
    case "mysql":
      return ".sql";
    case "mongodb":
      return ".bson";
    case "mssql":
      return ".bak";
    default:
      return ".dump";
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}
