import { DatabaseType } from '../types/backup.types';

/**
 * Dump Command Utility
 * Tạo dump command cho các loại database
 */

interface DumpOptions {
  type: DatabaseType;
  host: string;
  port: number;
  username: string;
  password: string;
  databaseName: string;
  outputPath: string;
}

export function buildDumpCommand(options: DumpOptions): { command: string; args: string[] } {
  const { type, host, port, username, password, databaseName, outputPath } = options;

  switch (type) {
    case 'postgresql':
      return {
        command: 'pg_dump',
        args: [
          `-h ${host}`,
          `-p ${port.toString()}`,
          `-U ${username}`,
          `-d ${databaseName}`,
          `-f ${outputPath}`,
          '--no-owner',
          '--no-acl',
          '-Fc',
        ],
      };

    case 'mysql':
      return {
        command: 'mysqldump',
        args: [
          `-h ${host}`,
          `-P ${port.toString()}`,
          `-u ${username}`,
          `-p${password}`,
          databaseName,
          `-r ${outputPath}`,
        ],
      };

    case 'mongodb':
      return {
        command: 'mongodump',
        args: username ? [
          `--host ${host}`,
          `--port ${port.toString()}`,
          `--username ${username}`,
          `--password ${password}`,
          `--db ${databaseName}`,
          `--out ${outputPath}`,
          '--authenticationDatabase admin',
        ] : [
          `--host ${host}`,
          `--port ${port.toString()}`,
          `--db ${databaseName}`,
          `--out ${outputPath}`,
        ],
      };

    case 'mssql':
      return {
        command: 'sqlcmd',
        args: [
          `-S ${host},${port}`,
          `-U ${username}`,
          `-P ${password}`,
          `-d ${databaseName}`,
          `-Q "BACKUP DATABASE [${databaseName}] TO DISK = N'${outputPath}' WITH FORMAT, COMPRESSION"`,
          `-o ${outputPath}.log`,
        ],
      };

    default:
      throw new Error(`Unsupported database type: ${type}`);
  }
}

export function getDumpFileExtension(type: DatabaseType): string {
  switch (type) {
    case 'postgresql': return '.dump';
    case 'mysql': return '.sql';
    case 'mongodb': return '.bson';
    case 'mssql': return '.bak';
    default: return '.dump';
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}
