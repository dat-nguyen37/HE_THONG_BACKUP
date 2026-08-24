import FileSyncSchedule from '../../../database/models/FileSyncSchedule';
import { CreateScheduleDTO, UpdateScheduleDTO } from '../types';

const filesyncScheduleRepository = {
  async findAll(userId: string): Promise<FileSyncSchedule[]> {
    return FileSyncSchedule.findAll({
      where: { createdBy: userId },
      order: [['createdAt', 'DESC']],
    });
  },

  async findById(id: string, userId: string): Promise<FileSyncSchedule | null> {
    return FileSyncSchedule.findOne({
      where: { id, createdBy: userId },
    });
  },

  async findByDestination(destinationId: string): Promise<FileSyncSchedule[]> {
    return FileSyncSchedule.findAll({
      where: { destinationId },
      order: [['createdAt', 'DESC']],
    });
  },

  async findActiveSchedules(): Promise<FileSyncSchedule[]> {
    return FileSyncSchedule.findAll({
      where: { isActive: true },
    });
  },

  async create(data: CreateScheduleDTO & { createdBy: string }): Promise<FileSyncSchedule> {
    return FileSyncSchedule.create({
      destinationId: data.destination_id,
      cronExpression: data.cron_expression,
      createdBy: data.createdBy,
    });
  },

  async update(
    id: string,
    userId: string,
    data: Partial<UpdateScheduleDTO & { lastRunAt?: Date; nextRunAt?: Date }>
  ): Promise<FileSyncSchedule | null> {
    const schedule = await this.findById(id, userId);
    if (!schedule) return null;
    await schedule.update(data);
    return schedule;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const deleted = await FileSyncSchedule.destroy({
      where: { id, createdBy: userId },
    });
    return deleted > 0;
  },

  async count(userId: string): Promise<number> {
    return FileSyncSchedule.count({
      where: { createdBy: userId },
    });
  },
};

export default filesyncScheduleRepository;
