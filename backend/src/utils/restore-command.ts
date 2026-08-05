/**
 * Restore Command Utility
 * Tạo restore command cho các loại database
 */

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
  useStdin?: boolean;
  stdinFile?: string;
}

export function buildRestoreCommand(options: RestoreOptions): RestoreCommand {
  const { type, host, port, username, password, databaseName, filePath, uri } = options;

  switch (type) {
    case "postgresql":
      return {
        command: "pg_restore",
        args: [
          `-h ${host}`,
          `-p ${port.toString()}`,
          `-U ${username}`,
          `-d ${databaseName}`,
          "--clean",
          "--if-exists",
          "--no-owner",
          "--no-acl",
          filePath,
        ],
      };

    case "mysql":
      return {
        command: "mysql",
        args: [
          `-h ${host}`,
          `-P ${port.toString()}`,
          `-u ${username}`,
          `-p${password}`,
          databaseName,
        ],
        useStdin: true,
        stdinFile: filePath,
      };

    case "mongodb":
      if (uri) {
        return {
          command: "mongorestore",
          args: [`--uri=${uri}`, `--db=${databaseName}`, "--drop", filePath],
        };
      }
      return {
        command: "mongorestore",
        args: [
          `--host ${host}`,
          `--port ${port.toString()}`,
          ...(username
            ? [`--username ${username}`, `--password ${password}`]
            : []),
          `--db=${databaseName}`,
          "--drop",
          filePath,
        ],
      };

    case "mssql":
      return {
        command: "sqlcmd",
        args: [
          `-S ${host},${port}`,
          `-U ${username}`,
          `-P ${password}`,
          `-d ${databaseName}`,
          `-Q "RESTORE DATABASE [${databaseName}] FROM DISK = N'${filePath}' WITH REPLACE"`,
        ],
      };

    default:
      throw new Error(`Unsupported database type: ${type}`);
  }
}
