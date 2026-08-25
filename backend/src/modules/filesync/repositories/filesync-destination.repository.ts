import FileSyncDestination from '../../../database/models/FileSyncDestination';
import { CreateDestinationDTO, UpdateDestinationDTO } from '../types';

const filesyncDestinationRepository = {
  async findAll(userId: string): Promise<FileSyncDestination[]> {
    return FileSyncDestination.findAll({
      where: { createdBy: userId },
      order: [['createdAt', 'DESC']],
    });
  },

  async findById(id: string, userId: string): Promise<FileSyncDestination | null> {
    return FileSyncDestination.findOne({
      where: { id, createdBy: userId },
    });
  },

  async create(data: any): Promise<FileSyncDestination> {
    return FileSyncDestination.create(data);
  },

  async update(
    id: string,
    userId: string,
    data: any
  ): Promise<FileSyncDestination | null> {
    const destination = await this.findById(id, userId);
    if (!destination) return null;
    await destination.update(data);
    return destination;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const deleted = await FileSyncDestination.destroy({
      where: { id, createdBy: userId },
    });
    return deleted > 0;
  },

  async count(userId: string): Promise<number> {
    return FileSyncDestination.count({
      where: { createdBy: userId },
    });
  },

  async findActive(userId: string): Promise<FileSyncDestination[]> {
    return FileSyncDestination.findAll({
      where: { createdBy: userId, isActive: true },
      order: [['createdAt', 'DESC']],
    });
  },
};

export default filesyncDestinationRepository;
