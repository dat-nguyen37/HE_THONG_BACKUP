/** Đuôi file theo loại CSDL (khớp getDumpFileExtension ở backend; MongoDB được nén thành .tar.gz) */
export const RETENTION_FILE_TYPES = [
  { value: "dump", label: ".dump", hint: "PostgreSQL" },
  { value: "sql", label: ".sql", hint: "MySQL" },
  { value: "gz", label: ".tar.gz", hint: "MongoDB" },
  { value: "bak", label: ".bak", hint: "MSSQL" },
];

export function fileTypesLabel(types: string[]): string {
  if (!types.length || types.includes("*")) return "Mọi loại file";
  return types.map((t) => RETENTION_FILE_TYPES.find((r) => r.value === t)?.label ?? `.${t}`).join(", ");
}
