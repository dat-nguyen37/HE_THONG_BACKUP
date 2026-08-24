import filesyncSourceRepository from '../repositories/filesync-source.repository';
import encryptionService from '../../connection/services/encryption.service';
import { createConnector } from '../connectors';
import {
  CreateCloudSourceDTO,
  UpdateCloudSourceDTO,
  CloudSourceResponse,
  TestSourceConnectionDTO,
  TestConnectionResult,
} from '../types';
import { NotFoundError } from '../../auth/types/auth.types';

function toResponse(source: any): CloudSourceResponse {
  return {
    id: source.id,
    name: source.name,
    type: source.type,
    host: source.host,
    port: source.port,
    username: source.username,
    bucket: source.bucket,
    region: source.region,
    endpoint: source.endpoint,
    base_path: source.basePath,
    is_active: source.isActive,
    last_synced_at: source.lastSyncedAt?.toISOString() || null,
    created_by: source.createdBy,
    created_at: source.createdAt?.toISOString() || '',
  };
}

const filesyncSourceService = {
  async getAll(userId: string): Promise<CloudSourceResponse[]> {
    const sources = await filesyncSourceRepository.findAll(userId);
    return sources.map(toResponse);
  },

  async getById(id: string, userId: string): Promise<CloudSourceResponse> {
    const source = await filesyncSourceRepository.findById(id, userId);
    if (!source) throw new NotFoundError('Cloud source not found');
    return toResponse(source);
  },

  async create(data: CreateCloudSourceDTO, userId: string): Promise<CloudSourceResponse> {
    const createData: any = {
      ...data,
      createdBy: userId,
    };

    // Encrypt SFTP/FTP password
    if (data.password && (data.type === 'sftp' || data.type === 'ftp')) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.password);
      createData.passwordEncrypted = encrypted;
      createData.passwordIv = iv;
      createData.passwordTag = tag;
    }

    // Encrypt SFTP private key
    if (data.private_key) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.private_key);
      createData.privateKeyEncrypted = encrypted;
      createData.privateKeyIv = iv;
      createData.privateKeyTag = tag;
    }

    // Encrypt S3 access key
    if (data.access_key && data.type === 's3') {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.access_key);
      createData.accessKeyEncrypted = encrypted;
      createData.accessKeyIv = iv;
      createData.accessKeyTag = tag;
    }

    // Encrypt S3 secret key
    if (data.secret_key && data.type === 's3') {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.secret_key);
      createData.secretKeyEncrypted = encrypted;
      createData.secretKeyIv = iv;
      createData.secretKeyTag = tag;
    }

    const source = await filesyncSourceRepository.create(createData);
    return toResponse(source);
  },

  async update(id: string, data: UpdateCloudSourceDTO, userId: string): Promise<CloudSourceResponse> {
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

    // Encrypt access key if provided
    if (data.access_key) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.access_key);
      updateData.accessKeyEncrypted = encrypted;
      updateData.accessKeyIv = iv;
      updateData.accessKeyTag = tag;
      delete updateData.access_key;
    }

    // Encrypt secret key if provided
    if (data.secret_key) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.secret_key);
      updateData.secretKeyEncrypted = encrypted;
      updateData.secretKeyIv = iv;
      updateData.secretKeyTag = tag;
      delete updateData.secret_key;
    }

    const source = await filesyncSourceRepository.update(id, userId, updateData);
    if (!source) throw new NotFoundError('Cloud source not found');
    return toResponse(source);
  },

  async delete(id: string, userId: string): Promise<void> {
    const deleted = await filesyncSourceRepository.delete(id, userId);
    if (!deleted) throw new NotFoundError('Cloud source not found');
  },

  async testConnection(data: TestSourceConnectionDTO): Promise<TestConnectionResult> {
    const startTime = Date.now();
    const connector = createConnector({
      type: data.type,
      host: data.host,
      port: data.port,
      username: data.username,
      password: data.password,
      privateKey: data.private_key,
      bucket: data.bucket,
      region: data.region,
      endpoint: data.endpoint,
      accessKey: data.access_key,
      secretKey: data.secret_key,
      basePath: data.base_path,
    });

    try {
      await connector.connect();

      // Try to list files to verify connection works
      const basePath = data.base_path || (data.type === 's3' ? '' : '/');
      await connector.listFiles(basePath);

      await connector.disconnect();

      return {
        success: true,
        latency_ms: Date.now() - startTime,
        message: `Connection to ${data.type} source successful`,
        details: {
          type: data.type,
          host: data.host,
          bucket: data.bucket,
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

  async updateLastSynced(id: string, userId: string): Promise<void> {
    await filesyncSourceRepository.update(id, userId, {
      lastSyncedAt: new Date(),
    });
  },
};

export default filesyncSourceService;
