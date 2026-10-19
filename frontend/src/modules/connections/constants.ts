import { DatabaseType, CreateConnectionDTO, DB_TYPE_CONFIG } from "../../shared/types";

export const DB_TYPES: { value: DatabaseType; label: string; defaultPort: number }[] = (
  Object.keys(DB_TYPE_CONFIG) as DatabaseType[]
).map((value) => ({ value, label: DB_TYPE_CONFIG[value].label, defaultPort: DB_TYPE_CONFIG[value].port }));

export function defaultPort(type: DatabaseType): number {
  return DB_TYPE_CONFIG[type]?.port || 5432;
}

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
