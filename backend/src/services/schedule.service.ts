import scheduleRepository from "../repositories/schedule.repository";
import connectionRepository from "../repositories/connection.repository";
import {
  getNextRunTime,
  parseCronExpression,
  describeCronExpression,
} from "./cron.service";
import { NotFoundError, ConflictError, AppError } from "../types/auth.types";
import {
  CreateScheduleDTO,
  UpdateScheduleDTO,
  ScheduleResponse,
} from "../types/schedule.types";

/**
 * Schedule Service
 * Business logic cho backup schedules
 */
const scheduleService = {
  async getAll(
    userId: string,
    page?: number,
    limit?: number,
  ): Promise<{
    items: ScheduleResponse[];
    total: number;
    page: number;
    limit: number | null;
  }> {
    const total = await scheduleRepository.count(userId);

    if (page && limit) {
      const schedules = await scheduleRepository.findAll(userId, {
        page,
        limit,
      });
      return {
        items: schedules.map(this.toResponse),
        total,
        page,
        limit,
      };
    }

    const schedules = await scheduleRepository.findAll(userId);
    return {
      items: schedules.map(this.toResponse),
      total,
      page: 1,
      limit: null,
    };
  },

  async getById(id: string, userId: string): Promise<ScheduleResponse> {
    const schedule = await scheduleRepository.findById(id, userId);
    if (!schedule) {
      throw new NotFoundError("Schedule not found");
    }
    return this.toResponse(schedule);
  },

  async create(
    data: CreateScheduleDTO,
    userId: string,
  ): Promise<ScheduleResponse> {
    // Validate cron expression
    const cronResult = parseCronExpression(data.cronExpression);
    if (!cronResult.valid) {
      throw new AppError(
        `Invalid cron expression: ${cronResult.error}`,
        400,
        "INVALID_CRON",
      );
    }

    // Check duplicate name for same connection
    const existing = await scheduleRepository.findByConnectionId(
      data.connectionId,
      userId,
    );
    if (existing.some((s: any) => s.name === data.name)) {
      throw new ConflictError(
        "Schedule name already exists for this connection",
      );
    }

    // Calculate next run time
    const nextRunAt = getNextRunTime(data.cronExpression);
    if (!nextRunAt) {
      throw new AppError(
        "Could not calculate next run time",
        400,
        "INVALID_CRON",
      );
    }

    const schedule = await scheduleRepository.create({
      connectionId: data.connectionId,
      name: data.name,
      cronExpression: data.cronExpression,
      timezone: data.timezone || "Asia/Ho_Chi_Minh",
      maxBackups: data.maxBackups || 7,
      nextRunAt,
      createdBy: userId,
    });

    // Fetch the created schedule with connection info
    const createdSchedule = await scheduleRepository.findById(
      schedule.id,
      userId,
    );
    return this.toResponse(createdSchedule!);
  },

  async update(
    id: string,
    data: UpdateScheduleDTO,
    userId: string,
  ): Promise<ScheduleResponse> {
    const existing = await scheduleRepository.findById(id, userId);
    if (!existing) {
      throw new NotFoundError("Schedule not found");
    }

    // Validate cron if changed
    let nextRunAt = existing.nextRunAt;
    if (data.cronExpression) {
      const cronResult = parseCronExpression(data.cronExpression);
      if (!cronResult.valid) {
        throw new AppError(
          `Invalid cron expression: ${cronResult.error}`,
          400,
          "INVALID_CRON",
        );
      }
      nextRunAt = getNextRunTime(data.cronExpression);
    }

    const schedule = await scheduleRepository.update(id, userId, {
      ...data,
      nextRunAt,
    });

    return this.toResponse(schedule!);
  },

  async toggle(id: string, userId: string): Promise<ScheduleResponse> {
    const schedule = await scheduleRepository.findById(id, userId);
    if (!schedule) {
      throw new NotFoundError("Schedule not found");
    }

    const newActive = !schedule.isActive;
    const nextRunAt = newActive
      ? getNextRunTime(schedule.cronExpression)
      : null;

    const updated = await scheduleRepository.update(id, userId, {
      isActive: newActive,
      nextRunAt,
      consecutiveFailures: newActive ? 0 : schedule.consecutiveFailures,
    });

    return this.toResponse(updated!);
  },

  async delete(id: string, userId: string): Promise<void> {
    const schedule = await scheduleRepository.findById(id, userId);
    if (!schedule) {
      throw new NotFoundError("Schedule not found");
    }

    await scheduleRepository.delete(id, userId);
  },

  async getHistory(connectionId: string, userId: string): Promise<any[]> {
    return scheduleRepository.getHistory(connectionId, userId);
  },

  async getSchedulesDue(): Promise<any[]> {
    const schedules = await scheduleRepository.findActiveSchedules();
    const now = new Date();

    return schedules.filter((s: any) => {
      if (!s.nextRunAt) return false;
      return new Date(s.nextRunAt) <= now;
    });
  },

  describeCron(expression: string): string {
    return describeCronExpression(expression);
  },

  toResponse(schedule: any): ScheduleResponse {
    return {
      id: schedule.id,
      connectionId: schedule.connectionId,
      connectionName: schedule.connection?.name || "Unknown",
      connectionType: schedule.connection?.type || "unknown",
      name: schedule.name,
      cronExpression: schedule.cronExpression,
      timezone: schedule.timezone,
      maxBackups: schedule.maxBackups,
      isActive: schedule.isActive,
      lastRunAt: schedule.lastRunAt,
      lastRunStatus: schedule.lastRunStatus,
      nextRunAt: schedule.nextRunAt,
      consecutiveFailures: schedule.consecutiveFailures,
      lastErrorMessage: schedule.lastErrorMessage,
      createdBy: schedule.createdBy,
      createdAt: schedule.createdAt,
      updatedAt: schedule.updatedAt,
    };
  },
};

export default scheduleService;
