import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';

interface FileSyncSourceAttributes {
  id: string;
  name: string;
  type: 'sftp' | 'ftp' | 's3' | 'gdrive';
  host: string | null;
  port: number | null;
  username: string | null;
  passwordEncrypted: string | null;
  passwordIv: string | null;
  passwordTag: string | null;
  privateKeyEncrypted: string | null;
  privateKeyIv: string | null;
  privateKeyTag: string | null;
  bucket: string | null;
  region: string | null;
  endpoint: string | null;
  accessKeyEncrypted: string | null;
  accessKeyIv: string | null;
  accessKeyTag: string | null;
  secretKeyEncrypted: string | null;
  secretKeyIv: string | null;
  secretKeyTag: string | null;
  gdriveAuthType: 'service_account' | 'oauth' | null;
  gdriveCredentialsEncrypted: string | null;
  gdriveCredentialsIv: string | null;
  gdriveCredentialsTag: string | null;
  gdriveAccountEmail: string | null;
  gdriveDriveId: string | null;
  gdriveRootFolderId: string | null;
  ftpTlsMode: 'explicit' | 'implicit' | null;
  ftpAllowSelfSigned: boolean;
  status: string;
  lastTestedAt: Date | null;
  lastTestStatus: string | null;
  isActive: boolean;
  lastSyncedAt: Date | null;
  companyId?: string | null;
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

type FileSyncSourceCreationAttributes = Optional<
  FileSyncSourceAttributes,
  'id' | 'host' | 'port' | 'username' | 'passwordEncrypted' | 'passwordIv' | 'passwordTag' |
  'privateKeyEncrypted' | 'privateKeyIv' | 'privateKeyTag' |
  'bucket' | 'region' | 'endpoint' |
  'accessKeyEncrypted' | 'accessKeyIv' | 'accessKeyTag' |
  'secretKeyEncrypted' | 'secretKeyIv' | 'secretKeyTag' |
  'gdriveAuthType' | 'gdriveCredentialsEncrypted' | 'gdriveCredentialsIv' | 'gdriveCredentialsTag' |
  'gdriveAccountEmail' | 'gdriveDriveId' | 'gdriveRootFolderId' |
  'ftpTlsMode' | 'ftpAllowSelfSigned' |
  'status' | 'lastTestedAt' | 'lastTestStatus' | 'isActive' | 'lastSyncedAt' | 'companyId' | 'createdAt' | 'updatedAt'
>;

class FileSyncSource extends Model<FileSyncSourceAttributes, FileSyncSourceCreationAttributes>
  implements FileSyncSourceAttributes {
  declare id: string;
  declare name: string;
  declare type: 'sftp' | 'ftp' | 's3' | 'gdrive';
  declare host: string | null;
  declare port: number | null;
  declare username: string | null;
  declare passwordEncrypted: string | null;
  declare passwordIv: string | null;
  declare passwordTag: string | null;
  declare privateKeyEncrypted: string | null;
  declare privateKeyIv: string | null;
  declare privateKeyTag: string | null;
  declare bucket: string | null;
  declare region: string | null;
  declare endpoint: string | null;
  declare accessKeyEncrypted: string | null;
  declare accessKeyIv: string | null;
  declare accessKeyTag: string | null;
  declare secretKeyEncrypted: string | null;
  declare secretKeyIv: string | null;
  declare secretKeyTag: string | null;
  // Google Drive: service account JSON hoặc OAuth refresh token (mã hoá AES-256-GCM)
  declare gdriveAuthType: 'service_account' | 'oauth' | null;
  declare gdriveCredentialsEncrypted: string | null;
  declare gdriveCredentialsIv: string | null;
  declare gdriveCredentialsTag: string | null;
  declare gdriveAccountEmail: string | null;
  declare gdriveDriveId: string | null;
  declare gdriveRootFolderId: string | null;
  // FTPS: null = FTP thường (không mã hoá)
  declare ftpTlsMode: 'explicit' | 'implicit' | null;
  declare ftpAllowSelfSigned: boolean;
  declare status: string;
  declare lastTestedAt: Date | null;
  declare lastTestStatus: string | null;
  declare isActive: boolean;
  declare lastSyncedAt: Date | null;
  declare companyId: string | null;
  declare createdBy: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

FileSyncSource.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM('sftp', 'ftp', 's3', 'gdrive'),
      allowNull: false,
    },
    host: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    port: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    username: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    passwordEncrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    passwordIv: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    passwordTag: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    privateKeyEncrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    privateKeyIv: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    privateKeyTag: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    bucket: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    region: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    endpoint: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    accessKeyEncrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    accessKeyIv: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    accessKeyTag: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    secretKeyEncrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    secretKeyIv: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    secretKeyTag: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    gdriveAuthType: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    gdriveCredentialsEncrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    gdriveCredentialsIv: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    gdriveCredentialsTag: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    gdriveAccountEmail: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    gdriveDriveId: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    gdriveRootFolderId: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    ftpTlsMode: {
      type: DataTypes.STRING(10),
      allowNull: true,
    },
    ftpAllowSelfSigned: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    status: {
      type: DataTypes.STRING(50),
      defaultValue: 'unknown',
    },
    lastTestedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastTestStatus: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    lastSyncedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'companies',
        key: 'id',
      },
    },
  },
  {
    sequelize,
    modelName: 'FileSyncSource',
    tableName: 'filesync_sources',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['created_by'] },
      { fields: ['company_id'] },
      { fields: ['type'] },
      { fields: ['is_active'] },
    ],
  }
);

export default FileSyncSource;
