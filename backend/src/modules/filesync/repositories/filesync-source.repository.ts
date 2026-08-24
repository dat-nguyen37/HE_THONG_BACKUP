import FileSyncSource from '../../../database/models/FileSyncSource';
import { CreateCloudSourceDTO, UpdateCloudSourceDTO } from '../types';

const filesyncSourceRepository = {
  async findAll(userId: string): Promise<FileSyncSource[]> {
    return FileSyncSource.findAll({
      where: { createdBy: userId },
      order: [['createdAt', 'DESC']],
    });
  },

  async findById(id: string, userId: string): Promise<FileSyncSource | null> {
    return FileSyncSource.findOne({
      where: { id, createdBy: userId },
    });
  },

  async create(data: CreateCloudSourceDTO & {
    passwordEncrypted?: string;
    passwordIv?: string;
    passwordTag?: string;
    privateKeyEncrypted?: string;
    privateKeyIv?: string;
    privateKeyTag?: string;
    accessKeyEncrypted?: string;
    accessKeyIv?: string;
    accessKeyTag?: string;
    secretKeyEncrypted?: string;
    secretKeyIv?: string;
    secretKeyTag?: string;
    createdBy: string;
  }): Promise<FileSyncSource> {
    return FileSyncSource.create(data);
  },

  async update(
    id: string,
    userId: string,
    data: Partial<UpdateCloudSourceDTO & {
      passwordEncrypted?: string;
      passwordIv?: string;
      passwordTag?: string;
      privateKeyEncrypted?: string;
      privateKeyIv?: string;
      privateKeyTag?: string;
      accessKeyEncrypted?: string;
      accessKeyIv?: string;
      accessKeyTag?: string;
      secretKeyEncrypted?: string;
      secretKeyIv?: string;
      secretKeyTag?: string;
      lastSyncedAt?: Date;
    }>
  ): Promise<FileSyncSource | null> {
    const source = await this.findById(id, userId);
    if (!source) return null;
    await source.update(data);
    return source;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const deleted = await FileSyncSource.destroy({
      where: { id, createdBy: userId },
    });
    return deleted > 0;
  },

  async count(userId: string): Promise<number> {
    return FileSyncSource.count({
      where: { createdBy: userId },
    });
  },
};

export default filesyncSourceRepository;
