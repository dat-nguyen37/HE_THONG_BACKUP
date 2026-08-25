import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';

interface FileSyncDestinationAttributes {
  id: string;
  name: string;
  sourceId: string;  // Link to Source
  type: 'sftp' | 'ftp';
  host: string;
  port: number;
  username: string;
  passwordEncrypted: string | null;
  passwordIv: string | null;
  passwordTag: string | null;
  privateKeyEncrypted: string | null;
  privateKeyIv: string | null;
  privateKeyTag: string | null;
  basePath: string;
  conflictStrategy: 'overwrite' | 'skip' | 'rename';
  isActive: boolean;
  lastSyncedAt: Date | null;
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

type FileSyncDestinationCreationAttributes = Optional<
  FileSyncDestinationAttributes,
  'id' | 'passwordEncrypted' | 'passwordIv' | 'passwordTag' |
  'privateKeyEncrypted' | 'privateKeyIv' | 'privateKeyTag' |
  'conflictStrategy' | 'isActive' | 'lastSyncedAt' | 'createdAt' | 'updatedAt'
>;

class FileSyncDestination extends Model<FileSyncDestinationAttributes, FileSyncDestinationCreationAttributes>
  implements FileSyncDestinationAttributes {
  declare id: string;
  declare name: string;
  declare sourceId: string;
  declare type: 'sftp' | 'ftp';
  declare host: string;
  declare port: number;
  declare username: string;
  declare passwordEncrypted: string | null;
  declare passwordIv: string | null;
  declare passwordTag: string | null;
  declare privateKeyEncrypted: string | null;
  declare privateKeyIv: string | null;
  declare privateKeyTag: string | null;
  declare basePath: string;
  declare conflictStrategy: 'overwrite' | 'skip' | 'rename';
  declare isActive: boolean;
  declare lastSyncedAt: Date | null;
  declare createdBy: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

FileSyncDestination.init(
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
    sourceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'filesync_sources',
        key: 'id',
      },
    },
    type: {
      type: DataTypes.ENUM('sftp', 'ftp'),
      allowNull: false,
    },
    host: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    port: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    username: {
      type: DataTypes.STRING(255),
      allowNull: false,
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
    basePath: {
      type: DataTypes.STRING(1000),
      allowNull: false,
    },
    conflictStrategy: {
      type: DataTypes.ENUM('overwrite', 'skip', 'rename'),
      defaultValue: 'skip',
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
  },
  {
    sequelize,
    modelName: 'FileSyncDestination',
    tableName: 'filesync_destinations',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['created_by'] },
      { fields: ['source_id'] },
      { fields: ['type'] },
      { fields: ['is_active'] },
    ],
  }
);

export default FileSyncDestination;
