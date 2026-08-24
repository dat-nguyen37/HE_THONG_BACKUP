import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';

interface FileSyncRuleAttributes {
  id: string;
  destinationId: string;
  name: string;
  sourceId: string | null;
  filePattern: string;
  subDirectory: string | null;
  priority: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

type FileSyncRuleCreationAttributes = Optional<
  FileSyncRuleAttributes,
  'id' | 'sourceId' | 'subDirectory' | 'priority' | 'isActive' | 'createdAt' | 'updatedAt'
>;

class FileSyncRule extends Model<FileSyncRuleAttributes, FileSyncRuleCreationAttributes>
  implements FileSyncRuleAttributes {
  declare id: string;
  declare destinationId: string;
  declare name: string;
  declare sourceId: string | null;
  declare filePattern: string;
  declare subDirectory: string | null;
  declare priority: number;
  declare isActive: boolean;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

FileSyncRule.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    destinationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'filesync_destinations',
        key: 'id',
      },
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    sourceId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'filesync_sources',
        key: 'id',
      },
    },
    filePattern: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    subDirectory: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    priority: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    sequelize,
    modelName: 'FileSyncRule',
    tableName: 'filesync_rules',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['destination_id'] },
      { fields: ['source_id'] },
      { fields: ['is_active'] },
      { fields: ['priority'] },
    ],
  }
);

export default FileSyncRule;
