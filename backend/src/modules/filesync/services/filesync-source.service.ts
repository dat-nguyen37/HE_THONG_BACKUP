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
    status: source.status || 'unknown',
    last_tested_at: source.lastTestedAt?.toISOString() || null,
    last_test_status: source.lastTestStatus || null,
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

  async testConnection(data: TestSourceConnectionDTO, userId?: string): Promise<TestConnectionResult> {
    const startTime = Date.now();

    // Nếu có source_id, lấy từ DB và decrypt credentials
    let config: any;
    // Form sửa nguồn gửi kèm giá trị đang nhập → kết quả test không phản ánh nguồn đã lưu
    let usesFormOverrides = false;
    if ((data as any).source_id && userId) {
      const source = await filesyncSourceRepository.findById((data as any).source_id, userId);
      if (!source) throw new Error('Source not found');

      config = {
        type: source.type,
        host: source.host,
        port: source.port,
        username: source.username,
        bucket: source.bucket,
        region: source.region,
        endpoint: source.endpoint,
      };

      // Decrypt password if exists
      if (source.passwordEncrypted && source.passwordIv && source.passwordTag) {
        config.password = encryptionService.decrypt(
          source.passwordEncrypted,
          source.passwordIv,
          source.passwordTag
        );
      }

      // Decrypt private key if exists
      if (source.privateKeyEncrypted && source.privateKeyIv && source.privateKeyTag) {
        config.privateKey = encryptionService.decrypt(
          source.privateKeyEncrypted,
          source.privateKeyIv,
          source.privateKeyTag
        );
      }

      // Decrypt access key if exists
      if (source.accessKeyEncrypted && source.accessKeyIv && source.accessKeyTag) {
        config.accessKey = encryptionService.decrypt(
          source.accessKeyEncrypted,
          source.accessKeyIv,
          source.accessKeyTag
        );
      }

      // Decrypt secret key if exists
      if (source.secretKeyEncrypted && source.secretKeyIv && source.secretKeyTag) {
        config.secretKey = encryptionService.decrypt(
          source.secretKeyEncrypted,
          source.secretKeyIv,
          source.secretKeyTag
        );
      }

      // Form "Sửa nguồn": secret để trống = giữ nguyên giá trị đã lưu;
      // trường nào người dùng đã nhập thì dùng giá trị mới để test trước khi lưu
      const overrides: Record<string, unknown> = {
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
      };
      for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined || value === null || value === '' || value === 0) continue;
        if (config[key] !== value) {
          config[key] = value;
          usesFormOverrides = true;
        }
      }
    } else {
      config = {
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
      };
    }

    const connector = createConnector(config);

    try {
      await connector.connect();

      // Try to list files to verify connection works
      const basePath = data.type === 's3' ? '' : '/';
      await connector.listFiles(basePath);

      await connector.disconnect();

      // Cập nhật trạng thái nếu test từ source_id
      if ((data as any).source_id && !usesFormOverrides) {
        await filesyncSourceRepository.update((data as any).source_id, userId || '', {
          status: 'connected',
          lastTestedAt: new Date(),
          lastTestStatus: 'success',
        } as any);
      }

      return {
        success: true,
        latency_ms: Date.now() - startTime,
        message: `Kết nối ${data.type} thành công`,
        details: {
          type: data.type,
          host: data.host,
          bucket: data.bucket,
        },
      };
    } catch (error: any) {
      await connector.disconnect().catch(() => {});

      // Dịch lỗi sang tiếng Việt rõ hơn
      let friendlyMessage = error.message || 'Connection failed';
      if (error.message?.includes('ECONNRESET')) {
        friendlyMessage = `Kết nối bị từ chối - Kiểm tra lại Host, Port và đảm bảo server đang chạy`;
      } else if (error.message?.includes('ECONNREFUSED')) {
        friendlyMessage = `Không thể kết nối - Server không mở port ${data.port}`;
      } else if (error.message?.includes('ETIMEDOUT')) {
        friendlyMessage = `Hết thời gian kết nối - Kiểm tra lại Host và Port`;
      } else if (error.message?.includes('InvalidAccessKeyId') || error.message?.includes('Invalid') && data.type === 's3') {
        friendlyMessage = `Sai Access Key hoặc Secret Key`;
      } else if (error.message?.includes('SignatureDoesNotMatch')) {
        friendlyMessage = `Secret Key không chính xác`;
      }

      // Cập nhật trạng thái nếu test từ source_id
      if ((data as any).source_id && !usesFormOverrides) {
        await filesyncSourceRepository.update((data as any).source_id, userId || '', {
          status: 'error',
          lastTestedAt: new Date(),
          lastTestStatus: 'failed',
        } as any);
      }

      return {
        success: false,
        latency_ms: Date.now() - startTime,
        message: friendlyMessage,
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
