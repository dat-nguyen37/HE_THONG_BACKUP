import BackupSchedule from "../../../database/models/BackupSchedule";
import Connection from "../../../database/models/Connection";
import Backup from "../../../database/models/Backup";

/**
 * Schedule Repository
 * Database operations cho backup schedules
 */
const scheduleRepository = {
  async findAll(
    userId: string,
    options?: { page?: number; limit?: number },
  ): Promise<any[]> {
    const query: any = {
      where: { createdBy: userId },
      include: [
        { model: Connection, as: "connection", attributes: ["name", "type"] },
      ],
      order: [["createdAt", "DESC"]],
    };

    if (options?.page && options?.limit) {
      query.limit = options.limit;
      query.offset = (options.page - 1) * options.limit;
    }

    return BackupSchedule.findAll(query);
  },

  async findById(id: string, userId: string): Promise<any | null> {
    return BackupSchedule.findOne({
      where: { id, createdBy: userId },
      include: [
        { model: Connection, as: "connection", attributes: ["name", "type"] },
      ],
    });
  },

  async findActiveSchedules(): Promise<any[]> {
    return BackupSchedule.findAll({
      where: { isActive: true },
      attributes: [
        'id', 'connectionId', 'filesyncJobId', 'type', 'name',
        'cronExpression', 'timezone', 'isActive', 'lastRunAt',
        'lastRunStatus', 'nextRunAt', 'consecutiveFailures',
        'lastErrorMessage', 'createdBy',
      ],
      include: [
        {
          model: Connection,
          as: "connection",
          attributes: ["name", "type", "host", "port", "username", "passwordEncrypted", "encryptionIv", "encryptionTag", "databaseName", "uri"],
          required: false,
        },
      ],
    });
  },

  async findByConnectionId(
    connectionId: string,
    userId: string,
  ): Promise<any[]> {
    return BackupSchedule.findAll({
      where: { connectionId, createdBy: userId },
      order: [["createdAt", "DESC"]],
    });
  },

  async create(data: {
    connectionId: string;
    name: string;
    cronExpression: string;
    timezone: string;
    nextRunAt: Date;
    createdBy: string;
  }): Promise<any> {
    return BackupSchedule.create(data);
  },

  async update(
    id: string,
    userId: string,
    data: Partial<{
      name: string;
      cronExpression: string;
      timezone: string;
      nextRunAt: Date | null;
      isActive: boolean;
      lastRunAt: Date;
      lastRunStatus: string;
      consecutiveFailures: number;
      retryAttempt: number;
      lastErrorMessage: string | null;
    }>,
  ): Promise<any | null> {
    const schedule = await BackupSchedule.findOne({
      where: { id, createdBy: userId },
    });
    if (!schedule) return null;
    await schedule.update(data);
    return schedule;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const deleted = await BackupSchedule.destroy({
      where: { id, createdBy: userId },
    });
    return deleted > 0;
  },

  async getHistory(
    connectionId: string,
    userId: string,
    limit = 20,
  ): Promise<any[]> {
    return Backup.findAll({
      where: { connectionId, createdBy: userId, type: "scheduled" },
      order: [["createdAt", "DESC"]],
      limit,
      attributes: [
        "id",
        "status",
        "startedAt",
        "completedAt",
        "durationMs",
        "fileSize",
        "errorMessage",
      ],
    });
  },

  async count(userId: string): Promise<number> {
    return BackupSchedule.count({ where: { createdBy: userId } });
  },
};

export default scheduleRepository;
