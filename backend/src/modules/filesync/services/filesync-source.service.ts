import { Op } from 'sequelize';
import sequelize from '../../../database/config';
import FileSyncSource from '../../../database/models/FileSyncSource';
import FileSyncJob from '../../../database/models/FileSyncJob';
import FileSyncRun from '../../../database/models/FileSyncRun';
import FileSyncRunFile from '../../../database/models/FileSyncRunFile';
import BackupSchedule from '../../../database/models/BackupSchedule';
import filesyncSourceRepository from '../repositories/filesync-source.repository';
import encryptionService from '../../connection/services/encryption.service';
import { createConnector, gdriveConfigFromSource } from '../connectors';
import googleAuthService from './filesync-google-auth.service';
import {
  CreateCloudSourceDTO,
  UpdateCloudSourceDTO,
  CloudSourceResponse,
  TestSourceConnectionDTO,
  TestConnectionResult,
} from '../types';
import { NotFoundError, ValidationError } from '../../auth/types/auth.types';

/** Nhận ID hoặc link Drive (…/folders/<id>, …/drives/<id>, ?id=<id>) → ID; rỗng → null */
export function extractDriveId(input: string | null | undefined): string | null {
  const s = (input || '').trim();
  if (!s) return null;
  const m = s.match(/\/(?:folders|drives)\/([A-Za-z0-9_-]+)/) || s.match(/[?&]id=([A-Za-z0-9_-]+)/);
  return m ? m[1] : s;
}

/**
 * Trường model cho thông tin đăng nhập Google Drive từ dữ liệu form.
 * consume=true: dùng hẳn connectToken (khi lưu); false: chỉ đọc (khi test).
 */
function gdriveCredentialFields(data: any, userId: string, consume: boolean): Record<string, any> {
  const out: Record<string, any> = {};
  if (data.service_account_json) {
    let key: any;
    try {
      key = JSON.parse(data.service_account_json);
    } catch {
      throw new ValidationError('JSON service account không hợp lệ');
    }
    const { encrypted, iv, tag } = encryptionService.encrypt(JSON.stringify(key));
    Object.assign(out, {
      gdriveAuthType: 'service_account',
      gdriveCredentialsEncrypted: encrypted,
      gdriveCredentialsIv: iv,
      gdriveCredentialsTag: tag,
      gdriveAccountEmail: key.client_email || null,
    });
  } else if (data.google_connect_token) {
    const { refreshToken, email } = googleAuthService.takeRefreshToken(data.google_connect_token, userId, consume);
    const { encrypted, iv, tag } = encryptionService.encrypt(refreshToken);
    Object.assign(out, {
      gdriveAuthType: 'oauth',
      gdriveCredentialsEncrypted: encrypted,
      gdriveCredentialsIv: iv,
      gdriveCredentialsTag: tag,
      gdriveAccountEmail: email || null,
    });
  }
  if (data.gdrive_drive_id !== undefined) out.gdriveDriveId = extractDriveId(data.gdrive_drive_id);
  if (data.gdrive_root_folder_id !== undefined) out.gdriveRootFolderId = extractDriveId(data.gdrive_root_folder_id);
  return out;
}

/** ftp_tls_mode / ftp_allow_self_signed từ form → trường model */
function ftpTlsFields(data: any): Record<string, any> {
  const out: Record<string, any> = {};
  if (data.ftp_tls_mode !== undefined) out.ftpTlsMode = data.ftp_tls_mode === 'explicit' || data.ftp_tls_mode === 'implicit' ? data.ftp_tls_mode : null;
  if (data.ftp_allow_self_signed !== undefined) out.ftpAllowSelfSigned = !!data.ftp_allow_self_signed;
  return out;
}

/** Trường chỉ có trong form (đã chuyển sang cột model) — bỏ khỏi dữ liệu ghi DB */
const FORM_ONLY_KEYS = ['ftp_tls_mode', 'ftp_allow_self_signed', 'gdrive_auth_type', 'service_account_json', 'google_connect_token', 'gdrive_drive_id', 'gdrive_root_folder_id'];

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
    gdrive_auth_type: source.gdriveAuthType || null,
    gdrive_account_email: source.gdriveAccountEmail || null,
    gdrive_drive_id: source.gdriveDriveId || null,
    gdrive_root_folder_id: source.gdriveRootFolderId || null,
    ftp_tls_mode: source.ftpTlsMode || null,
    ftp_allow_self_signed: !!source.ftpAllowSelfSigned,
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

    if (data.type === 'gdrive') {
      Object.assign(createData, gdriveCredentialFields(data, userId, true));
    }
    if (data.type === 'ftp') Object.assign(createData, ftpTlsFields(data));
    for (const k of FORM_ONLY_KEYS) delete createData[k];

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

    if (FORM_ONLY_KEYS.some((k) => (data as any)[k] !== undefined)) {
      const existing = await filesyncSourceRepository.findById(id, userId);
      if (!existing) throw new NotFoundError('Cloud source not found');
      if (existing.type === 'gdrive') Object.assign(updateData, gdriveCredentialFields(data, userId, true));
    }
    Object.assign(updateData, ftpTlsFields(data));
    for (const k of FORM_ONLY_KEYS) delete updateData[k];

    const source = await filesyncSourceRepository.update(id, userId, updateData);
    if (!source) throw new NotFoundError('Cloud source not found');
    return toResponse(source);
  },

  async delete(id: string, userId: string): Promise<void> {
    const existing = await filesyncSourceRepository.findById(id, userId);
    if (!existing) throw new NotFoundError('Cloud source not found');

    await sequelize.transaction(async (transaction) => {
      // 1. Tìm các FileSyncJob đang sử dụng kho lưu trữ này làm nguồn hoặc đích
      const relatedJobs = await FileSyncJob.findAll({
        where: { [Op.or]: [{ sourceId: id }, { destId: id }] },
        attributes: ['id'],
        transaction,
      });
      const jobIds = relatedJobs.map((j) => j.id);

      // 2. Xoá lịch chạy, chi tiết file và lượt chạy của các job liên quan
      if (jobIds.length > 0) {
        await BackupSchedule.destroy({
          where: { filesyncJobId: { [Op.in]: jobIds } },
          transaction,
        });
        await FileSyncRunFile.destroy({
          where: { jobId: { [Op.in]: jobIds } },
          transaction,
        });
        await FileSyncRun.destroy({
          where: { jobId: { [Op.in]: jobIds } },
          transaction,
        });
        await FileSyncJob.destroy({
          where: { id: { [Op.in]: jobIds } },
          transaction,
        });
      }

      // 3. Xoá FileSyncRunFile tham chiếu trực tiếp đến sourceId này
      await FileSyncRunFile.destroy({
        where: { sourceId: id },
        transaction,
      });

      // 4. Dọn dẹp các bảng legacy (nếu còn tồn tại trong DB) tham chiếu đến source này
      const tableExists = async (tableName: string): Promise<boolean> => {
        const [rows]: any = await sequelize.query(
          `SELECT to_regclass(:tableName) IS NOT NULL AS exists`,
          { replacements: { tableName: `public.${tableName}` }, transaction },
        );
        return Boolean(rows?.[0]?.exists);
      };

      if (await tableExists('filesync_rules')) {
        await sequelize.query(`DELETE FROM filesync_rules WHERE source_id = :id`, { replacements: { id }, transaction });
      }

      if (await tableExists('filesync_destinations')) {
        const [destRows]: any = await sequelize.query(
          `SELECT id FROM filesync_destinations WHERE source_id = :id`,
          { replacements: { id }, transaction },
        );
        const destIds: string[] = (destRows || []).map((r: any) => r.id);
        if (destIds.length > 0) {
          if (await tableExists('filesync_rules')) {
            await sequelize.query(`DELETE FROM filesync_rules WHERE destination_id IN (:destIds)`, { replacements: { destIds }, transaction });
          }
          if (await tableExists('filesync_schedules')) {
            await sequelize.query(`DELETE FROM filesync_schedules WHERE destination_id IN (:destIds)`, { replacements: { destIds }, transaction });
          }
          if (await tableExists('filesync_runs')) {
            await sequelize.query(`DELETE FROM filesync_runs WHERE destination_id IN (:destIds)`, { replacements: { destIds }, transaction });
          }
        }
        await sequelize.query(`DELETE FROM filesync_destinations WHERE source_id = :id`, { replacements: { id }, transaction });
      }

      // 5. Xoá kho lưu trữ cha
      await FileSyncSource.destroy({
        where: { id, createdBy: userId },
        transaction,
      });
    });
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
        ftpTlsMode: source.ftpTlsMode,
        ftpAllowSelfSigned: source.ftpAllowSelfSigned,
      };

      // FTPS: form đang sửa có thể đổi chế độ TLS → test theo giá trị form
      if (source.type === 'ftp') {
        const t = ftpTlsFields(data);
        for (const k of ['ftpTlsMode', 'ftpAllowSelfSigned'] as const) {
          if (t[k] !== undefined && t[k] !== config[k]) {
            config[k] = t[k];
            usesFormOverrides = true;
          }
        }
      }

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

      // Google Drive: credentials đã lưu, form có thể thay JSON / kết nối lại / đổi thư mục
      if (source.type === 'gdrive') {
        Object.assign(config, gdriveConfigFromSource(source));
        const f = gdriveCredentialFields(data, userId, false);
        if (f.gdriveCredentialsEncrypted) {
          config.gdriveAuthType = f.gdriveAuthType;
          config.gdriveCredentials = encryptionService.decrypt(f.gdriveCredentialsEncrypted, f.gdriveCredentialsIv, f.gdriveCredentialsTag);
          usesFormOverrides = true;
        }
        for (const k of ['gdriveDriveId', 'gdriveRootFolderId'] as const) {
          if (f[k] !== undefined && f[k] !== config[k]) {
            config[k] = f[k];
            usesFormOverrides = true;
          }
        }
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
        ...ftpTlsFields(data),
      };
      if (data.type === 'gdrive') {
        const f = gdriveCredentialFields(data, userId || '', false);
        config.gdriveAuthType = f.gdriveAuthType;
        config.gdriveCredentials = f.gdriveCredentialsEncrypted
          ? encryptionService.decrypt(f.gdriveCredentialsEncrypted, f.gdriveCredentialsIv, f.gdriveCredentialsTag)
          : undefined;
        config.gdriveDriveId = f.gdriveDriveId ?? null;
        config.gdriveRootFolderId = f.gdriveRootFolderId ?? null;
      }
    }

    let connector: ReturnType<typeof createConnector>;
    try {
      connector = createConnector(config);
    } catch (error: any) {
      return { success: false, latency_ms: Date.now() - startTime, message: error.message };
    }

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
        message:
          config.type === 'gdrive'
            ? `Kết nối Google Drive thành công${config.gdriveDriveId ? ' (Shared Drive)' : ''}`
            : `Kết nối ${data.type} thành công`,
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
