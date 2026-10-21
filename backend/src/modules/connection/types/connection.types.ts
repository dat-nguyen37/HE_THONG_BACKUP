/**
 * Connection Types
 * TypeScript interfaces cho database connection module
 */

export type DatabaseType = "postgresql" | "mysql" | "mongodb" | "mssql";

export type ConnectionStatus =
  | "connected"
  | "error"
  | "disconnected"
  | "testing";

export interface Connection {
  id: string;
  name: string;
  type: DatabaseType;
  host: string;
  port: number;
  username: string;
  passwordEncrypted: string;
  encryptionIv: string;
  encryptionTag: string;
  databaseName: string;
  uri?: string | null;
  status: ConnectionStatus;
  lastPingAt?: Date | null;
  lastPingMs?: number | null;
  sizeBytes?: number | null;
  sizeCheckedAt?: Date | null;
  errorMessage?: string | null;
  retentionDays: number;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateConnectionDTO {
  name: string;
  type: DatabaseType;
  host: string;
  port: number;
  username: string;
  password: string;
  databaseName: string;
  uri?: string;
  retentionDays?: number;
}

export interface UpdateConnectionDTO {
  name?: string;
  type?: DatabaseType;
  host?: string;
  port?: number;
  retentionDays?: number;
  username?: string;
  password?: string;
  databaseName?: string;
  uri?: string;
}

export interface ConnectionResponse {
  id: string;
  name: string;
  type: DatabaseType;
  host: string;
  port: number;
  username: string;
  databaseName: string;
  uri?: string | null;
  status: ConnectionStatus;
  lastPingAt?: Date | null;
  lastPingMs?: number | null;
  sizeBytes?: number | null;
  sizeCheckedAt?: Date | null;
  errorMessage?: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TestConnectionDTO {
  type: DatabaseType;
  host: string;
  port: number;
  username: string;
  password: string;
  databaseName: string;
  uri?: string;
}

export interface TestConnectionResult {
  success: boolean;
  message: string;
  latencyMs?: number;
  /** Dung lượng CSDL (byte) — chỉ có khi đọc được */
  sizeBytes?: number;
}

export interface ConnectionStats {
  totalConnections: number;
  connectedCount: number;
  errorCount: number;
  disconnectedCount: number;
}

export interface ConnectionHealth {
  total: number;
  connected: number;
  errors: string[];
  uptime: number;
  lastSync: string;
}
