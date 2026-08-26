import SftpConnector, { SftpConfig } from './sftp.connector';
import FtpConnector, { FtpConfig } from './ftp.connector';
import S3Connector, { S3Config } from './s3.connector';
import encryptionService from '../../connection/services/encryption.service';
import FileSyncSource from '../../../database/models/FileSyncSource';
import FileSyncDestination from '../../../database/models/FileSyncDestination';

export type ConnectorType = 'sftp' | 'ftp' | 's3';
export type Connector = SftpConnector | FtpConnector | S3Connector;

export interface ConnectorConfig {
  type: ConnectorType;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  privateKey?: string;
  passphrase?: string;
  bucket?: string;
  region?: string;
  endpoint?: string;
  accessKey?: string;
  secretKey?: string;
  basePath?: string;
}

/**
 * Create connector from config
 */
export function createConnector(config: ConnectorConfig): Connector {
  switch (config.type) {
    case 'sftp':
      return new SftpConnector({
        host: config.host!,
        port: config.port || 22,
        username: config.username!,
        password: config.password,
        privateKey: config.privateKey,
        passphrase: config.passphrase,
        basePath: config.basePath,
      });

    case 'ftp':
      return new FtpConnector({
        host: config.host!,
        port: config.port || 21,
        username: config.username!,
        password: config.password!,
        basePath: config.basePath,
      });

    case 's3':
      return new S3Connector({
        region: config.region!,
        accessKey: config.accessKey!,
        secretKey: config.secretKey!,
        bucket: config.bucket!,
        endpoint: config.endpoint,
        basePath: config.basePath,
      });

    default:
      throw new Error(`Unsupported connector type: ${config.type}`);
  }
}

/**
 * Create connector from FileSyncSource model
 */
export function createSourceConnector(source: FileSyncSource): Connector {
  const config: ConnectorConfig = {
    type: source.type as ConnectorType,
    host: source.host || undefined,
    port: source.port || undefined,
    username: source.username || undefined,
    bucket: source.bucket || undefined,
    region: source.region || undefined,
    endpoint: source.endpoint || undefined,
    // basePath: source.basePath || undefined,
  };

  // Decrypt credentials
  if (source.passwordEncrypted && source.passwordIv && source.passwordTag) {
    config.password = encryptionService.decrypt(
      source.passwordEncrypted,
      source.passwordIv,
      source.passwordTag
    );
  }

  if (source.privateKeyEncrypted && source.privateKeyIv && source.privateKeyTag) {
    config.privateKey = encryptionService.decrypt(
      source.privateKeyEncrypted,
      source.privateKeyIv,
      source.privateKeyTag
    );
  }

  if (source.accessKeyEncrypted && source.accessKeyIv && source.accessKeyTag) {
    config.accessKey = encryptionService.decrypt(
      source.accessKeyEncrypted,
      source.accessKeyIv,
      source.accessKeyTag
    );
  }

  if (source.secretKeyEncrypted && source.secretKeyIv && source.secretKeyTag) {
    config.secretKey = encryptionService.decrypt(
      source.secretKeyEncrypted,
      source.secretKeyIv,
      source.secretKeyTag
    );
  }

  return createConnector(config);
}

/**
 * Create connector from FileSyncDestination model
 */
export function createDestinationConnector(destination: FileSyncDestination): Connector {
  const config: ConnectorConfig = {
    type: destination.type as ConnectorType,
    host: destination.host,
    port: destination.port,
    username: destination.username,
    basePath: destination.basePath,
  };

  // Decrypt credentials
  if (destination.passwordEncrypted && destination.passwordIv && destination.passwordTag) {
    config.password = encryptionService.decrypt(
      destination.passwordEncrypted,
      destination.passwordIv,
      destination.passwordTag
    );
  }

  if (destination.privateKeyEncrypted && destination.privateKeyIv && destination.privateKeyTag) {
    config.privateKey = encryptionService.decrypt(
      destination.privateKeyEncrypted,
      destination.privateKeyIv,
      destination.privateKeyTag
    );
  }

  return createConnector(config);
}

export { SftpConnector, FtpConnector, S3Connector };
