import { DatabaseType, CreateConnectionDTO } from "../../shared/types";

export const DB_TYPE_ICONS: Record<
  string,
  { icon: string; color: string; borderColor: string }
> = {
  postgresql: { icon: "pets", color: "#336791", borderColor: "#336791" },
  mysql: { icon: "water_drop", color: "#00758f", borderColor: "#00758f" },
  mongodb: { icon: "eco", color: "#47a248", borderColor: "#47a248" },
  mssql: { icon: "storage", color: "#cc2927", borderColor: "#cc2927" },
};

export const STATUS_MAP: Record<
  string,
  { label: string; color: string; dotColor: string }
> = {
  connected: {
    label: "Đã kết nối",
    color: "text-green-500",
    dotColor: "bg-green-500",
  },
  error: { label: "Lỗi", color: "text-error", dotColor: "bg-error" },
  disconnected: {
    label: "Mất kết nối",
    color: "text-on-surface-variant",
    dotColor: "bg-on-surface-variant",
  },
  testing: {
    label: "Đang kiểm tra...",
    color: "text-primary",
    dotColor: "bg-primary",
  },
};

export const STATUS_MAP_DETAIL: Record<
  string,
  { label: string; bgColor: string; textColor: string; dotColor: string }
> = {
  connected: {
    label: "CONNECTED",
    bgColor: "bg-green-500/10",
    textColor: "text-green-400",
    dotColor: "bg-green-400",
  },
  error: {
    label: "ERROR",
    bgColor: "bg-error/10",
    textColor: "text-error",
    dotColor: "bg-error",
  },
  disconnected: {
    label: "DISCONNECTED",
    bgColor: "bg-on-surface-variant/10",
    textColor: "text-on-surface-variant",
    dotColor: "bg-on-surface-variant",
  },
};

export const DB_TYPES: { value: DatabaseType; label: string; defaultPort: number }[] = [
  { value: "postgresql", label: "PostgreSQL", defaultPort: 5432 },
  { value: "mysql", label: "MySQL", defaultPort: 3306 },
  { value: "mongodb", label: "MongoDB", defaultPort: 27017 },
  { value: "mssql", label: "MS SQL Server", defaultPort: 1433 },
];

export const EMPTY_FORM: CreateConnectionDTO = {
  name: "",
  type: "postgresql",
  host: "localhost",
  port: 5432,
  username: "",
  password: "",
  databaseName: "",
  uri: "",
};
