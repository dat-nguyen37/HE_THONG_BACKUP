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

  async create(data: CreateDestinationDTO & {
    passwordEncrypted?: string;
    passwordIv?: string;
    passwordTag?: string;
    privateKeyEncrypted?: string;
    privateKeyIv?: string;
    privateKeyTag?: string;
    createdBy: string;
  }): Promise<FileSyncDestination> {
    return FileSyncDestination.create({
      name: data.name,
      type: data.type,
      host: data.host,
      port: data.port,
      username: data.username,
      basePath: data.base_path,
      passwordEncrypted: data.passwordEncrypted,
      passwordIv: data.passwordIv,
      passwordTag: data.passwordTag,
      privateKeyEncrypted: data.privateKeyEncrypted,
      privateKeyIv: data.privateKeyIv,
      privateKeyTag: data.privateKeyTag,
      createdBy: data.createdBy,
    });
  },

  async update(
    id: string,
    userId: string,
    data: Partial<UpdateDestinationDTO & {
      passwordEncrypted?: string;
      passwordIv?: string;
      passwordTag?: string;
      privateKeyEncrypted?: string;
      privateKeyIv?: string;
      privateKeyTag?: string;
      lastSyncedAt?: Date;
    }>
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
