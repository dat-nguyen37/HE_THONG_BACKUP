import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';
import User from './User';

// LoginHistory attributes interface
interface LoginHistoryAttributes {
  id: string;
  user_id: string | null;
  username: string;
  ip_address: string;
  user_agent: string | null;
  status: 'success' | 'failed_password' | 'failed_locked' | 'failed_inactive' | 'pending_2fa' | 'failed_2fa';
  failure_reason: string | null;
  created_at: Date;
}

interface LoginHistoryCreationAttributes extends Optional<LoginHistoryAttributes,
  'id' | 'user_id' | 'user_agent' | 'failure_reason' | 'created_at'
> {}

/**
 * LoginHistory Model
 * Sequelize model for login_history table
 */
class LoginHistory extends Model<LoginHistoryAttributes, LoginHistoryCreationAttributes>
  implements LoginHistoryAttributes {
  declare id: string;
  declare user_id: string | null;
  declare username: string;
  declare ip_address: string;
  declare user_agent: string | null;
  declare status: 'success' | 'failed_password' | 'failed_locked' | 'failed_inactive' | 'pending_2fa' | 'failed_2fa';
  declare failure_reason: string | null;
  declare created_at: Date;
}

// Initialize LoginHistory model
LoginHistory.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: User,
        key: "id",
      },
      onDelete: "SET NULL",
    },
    username: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    ip_address: {
      type: DataTypes.STRING(45),
      allowNull: false,
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: {
        isIn: [
          ["success", "failed_password", "failed_locked", "failed_inactive", "pending_2fa", "failed_2fa"],
        ],
      },
    },
    failure_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: "login_history",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false, // No updated_at for login history
    indexes: [
      {
        fields: ["user_id"],
      },
      {
        fields: [
          {
            name: "created_at",
            order: "DESC",
          },
        ],
      },
      {
        fields: ["status"],
      },
    ],
  },
);

// Set up associations
User.hasMany(LoginHistory, { foreignKey: 'user_id', as: 'loginHistory' });
LoginHistory.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

export default LoginHistory;
