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
  isRunning?: boolean;
  lastRunAt: string | null;
  lastRunStatus: ScheduleStatus | null;
  nextRunAt: string | null;
  consecutiveFailures: number;
  /** >0: lần chạy trước lỗi, đang chờ tự thử lại (tối đa 3 lần: 5 → 15 → 30 phút) */
  retryAttempt?: number;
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

// ─── Preset cron expressions ────────────────────────────────────────────────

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
