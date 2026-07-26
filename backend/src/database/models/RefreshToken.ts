import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';
import User from './User';

// RefreshToken attributes interface
interface RefreshTokenAttributes {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  is_revoked: boolean;
  created_at: Date;

  // Metadata
  ip_address: string | null;
  user_agent: string | null;
}

interface RefreshTokenCreationAttributes extends Optional<RefreshTokenAttributes,
  'id' | 'is_revoked' | 'created_at' | 'ip_address' | 'user_agent'
> {}

/**
 * RefreshToken Model
 * Sequelize model for refresh_tokens table
 */
class RefreshToken extends Model<RefreshTokenAttributes, RefreshTokenCreationAttributes>
  implements RefreshTokenAttributes {
  declare id: string;
  declare user_id: string;
  declare token_hash: string;
  declare expires_at: Date;
  declare is_revoked: boolean;
  declare created_at: Date;

  declare ip_address: string | null;
  declare user_agent: string | null;

  // Instance method to check if token is expired
  isExpired(): boolean {
    return new Date() > this.expires_at;
  }

  // Instance method to check if token is valid
  isValid(): boolean {
    return !this.is_revoked && !this.isExpired();
  }
}

// Initialize RefreshToken model
RefreshToken.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: User,
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    token_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    is_revoked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    ip_address: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'refresh_tokens',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false, // No updated_at for refresh tokens
  }
);

// Set up associations
User.hasMany(RefreshToken, { foreignKey: 'user_id', as: 'refreshTokens' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

export default RefreshToken;
