import filesyncDestinationRepository from '../repositories/filesync-destination.repository';
import filesyncRuleRepository from '../repositories/filesync-rule.repository';
import encryptionService from '../../connection/services/encryption.service';
import { createConnector } from '../connectors';
import {
  CreateDestinationDTO,
  UpdateDestinationDTO,
  DestinationResponse,
  TestDestinationConnectionDTO,
  TestConnectionResult,
  DiskSpaceInfo,
  CreateSyncRuleDTO,
  UpdateSyncRuleDTO,
  SyncRuleResponse,
} from '../types';
import { NotFoundError } from '../../auth/types/auth.types';

function toResponse(destination: any): DestinationResponse {
  return {
    id: destination.id,
    name: destination.name,
    type: destination.type,
    host: destination.host,
    port: destination.port,
    username: destination.username,
    base_path: destination.basePath,
    conflict_strategy: destination.conflictStrategy,
    is_active: destination.isActive,
    last_synced_at: destination.lastSyncedAt?.toISOString() || null,
    created_by: destination.createdBy,
    created_at: destination.createdAt?.toISOString() || '',
  };
}

function toRuleResponse(rule: any): SyncRuleResponse {
  return {
    id: rule.id,
    destination_id: rule.destinationId,
    name: rule.name,
    source_id: rule.sourceId,
    file_pattern: rule.filePattern,
    sub_directory: rule.subDirectory,
    priority: rule.priority,
    is_active: rule.isActive,
    created_at: rule.createdAt?.toISOString() || '',
  };
}

const filesyncDestinationService = {
  // ─── Destination CRUD ─────────────────────────────────────────────────────

  async getAll(userId: string): Promise<DestinationResponse[]> {
    const destinations = await filesyncDestinationRepository.findAll(userId);
    return destinations.map(toResponse);
  },

  async getById(id: string, userId: string): Promise<DestinationResponse> {
    const destination = await filesyncDestinationRepository.findById(id, userId);
    if (!destination) throw new NotFoundError('Destination not found');
    return toResponse(destination);
  },

  async create(data: CreateDestinationDTO, userId: string): Promise<DestinationResponse> {
    const createData: any = {
      ...data,
      createdBy: userId,
    };

    // Encrypt password
    if (data.password) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.password);
      createData.passwordEncrypted = encrypted;
      createData.passwordIv = iv;
      createData.passwordTag = tag;
    }

    // Encrypt private key
    if (data.private_key) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.private_key);
      createData.privateKeyEncrypted = encrypted;
      createData.privateKeyIv = iv;
      createData.privateKeyTag = tag;
    }

    const destination = await filesyncDestinationRepository.create(createData);
    return toResponse(destination);
  },

  async update(id: string, data: UpdateDestinationDTO, userId: string): Promise<DestinationResponse> {
    const updateData: any = { ...data };

    // Encrypt password if provided
    if (data.password) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.password);
      updateData.passwordEncrypted = encrypted;
      updateData.passwordIv = iv;
      updateData.passwordTag = tag;
      delete updateData.password;
    }

    // Encrypt private key if provided
    if (data.private_key) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.private_key);
      updateData.privateKeyEncrypted = encrypted;
      updateData.privateKeyIv = iv;
      updateData.privateKeyTag = tag;
      delete updateData.private_key;
    }

    const destination = await filesyncDestinationRepository.update(id, userId, updateData);
    if (!destination) throw new NotFoundError('Destination not found');
    return toResponse(destination);
  },

  async delete(id: string, userId: string): Promise<void> {
    // Delete all rules first
    await filesyncRuleRepository.deleteByDestination(id);

    const deleted = await filesyncDestinationRepository.delete(id, userId);
    if (!deleted) throw new NotFoundError('Destination not found');
  },

  async testConnection(data: TestDestinationConnectionDTO): Promise<TestConnectionResult> {
    const startTime = Date.now();
    const connector = createConnector({
      type: data.type,
      host: data.host,
      port: data.port,
      username: data.username,
      password: data.password,
      privateKey: data.private_key,
      basePath: data.base_path,
    });

    try {
      await connector.connect();

      // Try to list files to verify connection works
      const basePath = data.base_path || '/';
      await connector.listFiles(basePath);

      await connector.disconnect();

      return {
        success: true,
        latency_ms: Date.now() - startTime,
        message: `Connection to ${data.type} destination successful`,
        details: {
          type: data.type,
          host: data.host,
          port: data.port,
        },
      };
    } catch (error: any) {
      await connector.disconnect().catch(() => {});
      return {
        success: false,
        latency_ms: Date.now() - startTime,
        message: error.message || 'Connection failed',
      };
    }
  },

  async getDiskSpace(id: string, userId: string): Promise<DiskSpaceInfo> {
    const destination = await filesyncDestinationRepository.findById(id, userId);
    if (!destination) throw new NotFoundError('Destination not found');

    // TODO: Implement actual disk space check via SFTP/FTP
    return {
      total_bytes: 0,
      used_bytes: 0,
      available_bytes: 0,
      total_human: 'N/A',
      used_human: 'N/A',
      available_human: 'N/A',
    };
  },

  // ─── Rules CRUD ───────────────────────────────────────────────────────────

  async getRules(destinationId: string): Promise<SyncRuleResponse[]> {
    const rules = await filesyncRuleRepository.findAllByDestination(destinationId);
    return rules.map(toRuleResponse);
  },

  async getActiveRules(destinationId: string): Promise<SyncRuleResponse[]> {
    const rules = await filesyncRuleRepository.findActiveByDestination(destinationId);
    return rules.map(toRuleResponse);
  },

  async createRule(destinationId: string, data: CreateSyncRuleDTO): Promise<SyncRuleResponse> {
    const rule = await filesyncRuleRepository.create(destinationId, data);
    return toRuleResponse(rule);
  },

  async updateRule(ruleId: string, data: UpdateSyncRuleDTO): Promise<SyncRuleResponse> {
    const rule = await filesyncRuleRepository.update(ruleId, data);
    if (!rule) throw new NotFoundError('Rule not found');
    return toRuleResponse(rule);
  },

  async deleteRule(ruleId: string): Promise<void> {
    const deleted = await filesyncRuleRepository.delete(ruleId);
    if (!deleted) throw new NotFoundError('Rule not found');
  },

  async updateLastSynced(id: string, userId: string): Promise<void> {
    await filesyncDestinationRepository.update(id, userId, {
      lastSyncedAt: new Date(),
    });
  },
};

export default filesyncDestinationService;
