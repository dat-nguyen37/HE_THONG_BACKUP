/**
 * Schedules API Service
 * Matches backend schedule.routes.ts
 */

import { request } from "./api";

// ─── Types ──────────────────────────────────────────────────────────────────

export type ScheduleStatus = "completed" | "failed" | "skipped";

export interface Schedule {
  id: string;
  connectionId: string | null;
  connectionName: string | null;
  connectionType: string | null;
  filesyncJobId: string | null;
  type: 'db' | 'file';
  name: string;
  cronExpression: string;
  timezone: string;
  isActive: boolean;
  lastRunAt: string | null;
  lastRunStatus: ScheduleStatus | null;
  nextRunAt: string | null;
  consecutiveFailures: number;
  lastErrorMessage: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateScheduleDTO {
  connectionId?: string;
  filesyncJobId?: string;
  type?: 'db' | 'file';
  name: string;
  cronExpression: string;
  timezone?: string;
}

export interface UpdateScheduleDTO {
  name?: string;
  cronExpression?: string;
  timezone?: string;
}

export interface CronValidation {
  valid: boolean;
  error?: string;
  description: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

export function describeCron(expression: string): string {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) return expression;

  const [min, hour, dom, month, dow] = parts;

  if (
    min === "0" &&
    hour === "*" &&
    dom === "*" &&
    month === "*" &&
    dow === "*"
  )
    return "Every hour";
  if (
    min === "0" &&
    hour === "0" &&
    dom === "*" &&
    month === "*" &&
    dow === "*"
  )
    return "Every day at midnight";
  if (
    min === "0" &&
    hour === "2" &&
    dom === "*" &&
    month === "*" &&
    dow === "*"
  )
    return "Every day at 2:00 AM";
  if (
    min === "0" &&
    hour === "2" &&
    dom === "*" &&
    month === "*" &&
    dow === "0"
  )
    return "Every Sunday at 2:00 AM";
  if (
    min === "0" &&
    hour === "2" &&
    dom === "1" &&
    month === "*" &&
    dow === "*"
  )
    return "1st of every month at 2:00 AM";

  return expression;
}

export function formatNextRun(date: string | null): string {
  if (!date) return "N/A";
  const d = new Date(date);
  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMs < 0) return "Overdue";
  if (diffMins < 60) return `in ${diffMins}m`;
  if (diffHours < 24) return `in ${diffHours}h`;
  return `in ${diffDays}d`;
}

// ─── Preset cron expressions ────────────────────────────────────────────────

export const CRON_PRESETS = [
  { label: "Every hour", value: "0 * * * *" },
  { label: "Every day at 2:00 AM", value: "0 2 * * *" },
  { label: "Every Sunday at 2:00 AM", value: "0 2 * * 0" },
  { label: "1st of every month at 2:00 AM", value: "0 2 1 * *" },
  { label: "Every weekday at 2:00 AM", value: "0 2 * * 1-5" },
  { label: "Every 6 hours", value: "0 */6 * * *" },
  { label: "Every 12 hours", value: "0 */12 * * *" },
];

// ─── API Calls ──────────────────────────────────────────────────────────────

export interface PaginatedSchedules {
  items: Schedule[];
  total: number;
  page: number;
  limit: number | null;
}

export const schedulesApi = {
  /** GET /api/schedules */
  getAll: async (
    page?: number,
    limit?: number,
  ): Promise<Schedule[] | PaginatedSchedules> => {
    const query = page && limit ? `?page=${page}&limit=${limit}` : "";
    const res = await request<{
      success: boolean;
      data: Schedule[] | PaginatedSchedules;
    }>(`/schedules${query}`, { method: "GET" });
    return res.data as Schedule[] | PaginatedSchedules;
  },

  /** GET /api/schedules/:id */
  getById: async (id: string) => {
    const res = await request<{ success: boolean; data: Schedule }>(
      `/schedules/${id}`,
      { method: "GET" },
    );
    return res.data;
  },

  /** POST /api/schedules */
  create: async (data: CreateScheduleDTO) => {
    const res = await request<{ success: boolean; data: Schedule }>(
      "/schedules",
      { method: "POST", body: data },
    );
    return res.data;
  },

  /** PUT /api/schedules/:id */
  update: async (id: string, data: UpdateScheduleDTO) => {
    const res = await request<{ success: boolean; data: Schedule }>(
      `/schedules/${id}`,
      { method: "PUT", body: data },
    );
    return res.data;
  },

  /** DELETE /api/schedules/:id */
  delete: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(
      `/schedules/${id}`,
      { method: "DELETE" },
    );
    return res.data;
  },

  /** PATCH /api/schedules/:id/toggle */
  toggle: async (id: string) => {
    const res = await request<{ success: boolean; data: Schedule }>(
      `/schedules/${id}/toggle`,
      { method: "PATCH" },
    );
    return res.data;
  },

  /** GET /api/schedules/:id/history */
  getHistory: async (id: string) => {
    const res = await request<{ success: boolean; data: any[] }>(
      `/schedules/${id}/history`,
      { method: "GET" },
    );
    return res.data;
  },

  /** POST /api/schedules/validate-cron */
  validateCron: async (cronExpression: string) => {
    const res = await request<{ success: boolean; data: CronValidation }>(
      "/schedules/validate-cron",
      { method: "POST", body: { cronExpression } },
    );
    return res.data;
  },
};
