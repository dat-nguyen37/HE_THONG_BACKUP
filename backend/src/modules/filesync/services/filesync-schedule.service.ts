import filesyncScheduleRepository from '../repositories/filesync-schedule.repository';
import { CreateScheduleDTO, UpdateScheduleDTO, ScheduleResponse } from '../types';
import { NotFoundError } from '../../auth/types/auth.types';
import { CronExpressionParser } from 'cron-parser';

function toResponse(schedule: any): ScheduleResponse {
  return {
    id: schedule.id,
    destination_id: schedule.destinationId,
    cron_expression: schedule.cronExpression,
    is_active: schedule.isActive,
    last_run_at: schedule.lastRunAt?.toISOString() || null,
    next_run_at: schedule.nextRunAt?.toISOString() || null,
    created_by: schedule.createdBy,
    created_at: schedule.createdAt?.toISOString() || '',
  };
}

function calculateNextRun(cronExpression: string): Date {
  try {
    const interval = CronExpressionParser.parse(cronExpression);
    return interval.next().toDate();
  } catch (error) {
    throw new Error('Invalid cron expression');
  }
}

const filesyncScheduleService = {
  async getAll(userId: string): Promise<ScheduleResponse[]> {
    const schedules = await filesyncScheduleRepository.findAll(userId);
    return schedules.map(toResponse);
  },

  async getById(id: string, userId: string): Promise<ScheduleResponse> {
    const schedule = await filesyncScheduleRepository.findById(id, userId);
    if (!schedule) throw new NotFoundError('Schedule not found');
    return toResponse(schedule);
  },

  async create(data: CreateScheduleDTO, userId: string): Promise<ScheduleResponse> {
    // Validate cron expression
    const nextRunAt = calculateNextRun(data.cron_expression);

    const schedule = await filesyncScheduleRepository.create({
      destination_id: data.destination_id,
      cron_expression: data.cron_expression,
      createdBy: userId,
    });

    // Update next run
    await filesyncScheduleRepository.update(schedule.id, userId, { nextRunAt });

    return toResponse(schedule);
  },

  async update(id: string, data: UpdateScheduleDTO, userId: string): Promise<ScheduleResponse> {
    const updateData: any = { ...data };

    // Recalculate next run if cron expression changed
    if (data.cron_expression) {
      updateData.nextRunAt = calculateNextRun(data.cron_expression);
    }

    const schedule = await filesyncScheduleRepository.update(id, userId, updateData);
    if (!schedule) throw new NotFoundError('Schedule not found');
    return toResponse(schedule);
  },

  async delete(id: string, userId: string): Promise<void> {
    const deleted = await filesyncScheduleRepository.delete(id, userId);
    if (!deleted) throw new NotFoundError('Schedule not found');
  },

  async getActiveSchedules(): Promise<ScheduleResponse[]> {
    const schedules = await filesyncScheduleRepository.findActiveSchedules();
    return schedules.map(toResponse);
  },

  async markRunComplete(id: string): Promise<void> {
    const schedule = await filesyncScheduleRepository.findById(id, '');
    if (!schedule) return;

    const nextRunAt = calculateNextRun(schedule.cronExpression);
    await filesyncScheduleRepository.update(id, '', {
      lastRunAt: new Date(),
      nextRunAt,
    });
  },

  async validateCron(expression: string): Promise<boolean> {
    try {
      CronExpressionParser.parse(expression);
      return true;
    } catch {
      return false;
    }
  },
};

export default filesyncScheduleService;
