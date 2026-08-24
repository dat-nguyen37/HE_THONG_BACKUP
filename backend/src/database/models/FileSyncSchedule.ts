import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';

interface FileSyncScheduleAttributes {
  id: string;
  destinationId: string;
  cronExpression: string;
  isActive: boolean;
  lastRunAt: Date | null;
  nextRunAt: Date | null;
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

type FileSyncScheduleCreationAttributes = Optional<
  FileSyncScheduleAttributes,
  'id' | 'isActive' | 'lastRunAt' | 'nextRunAt' | 'createdAt' | 'updatedAt'
>;

class FileSyncSchedule extends Model<FileSyncScheduleAttributes, FileSyncScheduleCreationAttributes>
  implements FileSyncScheduleAttributes {
  declare id: string;
  declare destinationId: string;
  declare cronExpression: string;
  declare isActive: boolean;
  declare lastRunAt: Date | null;
  declare nextRunAt: Date | null;
  declare createdBy: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

FileSyncSchedule.init(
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
    cronExpression: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    lastRunAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    nextRunAt: {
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
    modelName: 'FileSyncSchedule',
    tableName: 'filesync_schedules',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['destination_id'] },
      { fields: ['is_active'] },
      { fields: ['next_run_at'] },
    ],
  }
);

export default FileSyncSchedule;
