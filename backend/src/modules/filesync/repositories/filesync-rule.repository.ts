import FileSyncRule from '../../../database/models/FileSyncRule';
import { CreateSyncRuleDTO, UpdateSyncRuleDTO } from '../types';

const filesyncRuleRepository = {
  async findAllByDestination(destinationId: string): Promise<FileSyncRule[]> {
    return FileSyncRule.findAll({
      where: { destinationId },
      order: [['priority', 'ASC'], ['createdAt', 'DESC']],
    });
  },

  async findActiveByDestination(destinationId: string): Promise<FileSyncRule[]> {
    return FileSyncRule.findAll({
      where: { destinationId, isActive: true },
      order: [['priority', 'ASC'], ['createdAt', 'DESC']],
    });
  },

  async findById(id: string): Promise<FileSyncRule | null> {
    return FileSyncRule.findByPk(id);
  },

  async create(destinationId: string, data: CreateSyncRuleDTO): Promise<FileSyncRule> {
    return FileSyncRule.create({
      destinationId,
      name: data.name,
      sourceId: data.source_id,
      filePattern: data.file_pattern,
      subDirectory: data.sub_directory,
      priority: data.priority,
    });
  },

  async update(id: string, data: UpdateSyncRuleDTO): Promise<FileSyncRule | null> {
    const rule = await this.findById(id);
    if (!rule) return null;
    await rule.update(data);
    return rule;
  },

  async delete(id: string): Promise<boolean> {
    const deleted = await FileSyncRule.destroy({
      where: { id },
    });
    return deleted > 0;
  },

  async deleteByDestination(destinationId: string): Promise<number> {
    return FileSyncRule.destroy({
      where: { destinationId },
    });
  },
};

export default filesyncRuleRepository;
