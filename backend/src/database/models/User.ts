import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';
import bcrypt from 'bcryptjs';

// User attributes interface
interface UserAttributes {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  full_name: string | null;
  role: 'admin' | 'user' | 'viewer';
  company_id: string | null;
  status: 'active' | 'locked' | 'inactive';

  // Password reset
  reset_token: string | null;
  reset_token_expires: Date | null;

  // Login attempts
  login_attempts: number;
  locked_until: Date | null;

  // Token version for revocation
  token_version: number;

  // Metadata
  last_login_at: Date | null;
  last_login_ip: string | null;
  created_at: Date;
  updated_at: Date;
}

interface UserCreationAttributes extends Optional<UserAttributes,
  'id' | 'full_name' | 'role' | 'company_id' | 'status' |
  'reset_token' | 'reset_token_expires' |
  'login_attempts' | 'locked_until' | 'token_version' |
  'last_login_at' | 'last_login_ip' | 'created_at' | 'updated_at'
> {}

/**
 * User Model
 * Sequelize model for users table
 */
class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  declare id: string;
  declare username: string;
  declare email: string;
  declare password_hash: string;
  declare full_name: string | null;
  declare role: 'admin' | 'user' | 'viewer';
  declare company_id: string | null;
  declare status: 'active' | 'locked' | 'inactive';

  declare reset_token: string | null;
  declare reset_token_expires: Date | null;

  declare login_attempts: number;
  declare locked_until: Date | null;

  declare token_version: number;

  declare last_login_at: Date | null;
  declare last_login_ip: string | null;
  declare created_at: Date;
  declare updated_at: Date;

  // Instance method to check password
  async comparePassword(candidatePassword: string): Promise<boolean> {
    return bcrypt.compare(candidatePassword, this.password_hash);
  }

  // Instance method to hash password
  async hashPassword(): Promise<void> {
    this.password_hash = await bcrypt.hash(this.password_hash, 10);
  }

  // Check if account is locked
  isLocked(): boolean {
    if (this.status !== 'locked') return false;
    if (!this.locked_until) return false;
    return new Date() < this.locked_until;
  }

  // Check if reset token is valid
  isResetTokenValid(): boolean {
    if (!this.reset_token || !this.reset_token_expires) return false;
    return new Date() < this.reset_token_expires;
  }
}

// Initialize User model
User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    username: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
        len: [3, 100],
      },
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
        notEmpty: true,
      },
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    full_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    role: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'viewer',
      validate: {
        isIn: [['admin', 'user', 'viewer']],
      },
    },
    company_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'companies',
        key: 'id',
      },
    },
    status: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'active',
      validate: {
        isIn: [['active', 'locked', 'inactive']],
      },
    },
    reset_token: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    reset_token_expires: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    login_attempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    locked_until: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    token_version: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    last_login_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    last_login_ip: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'users',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['company_id'] },
    ],
    hooks: {
      beforeCreate: async (user: User) => {
        // Hash password before creating
        await user.hashPassword();
      },
      beforeUpdate: async (user: User) => {
        // Hash password before updating if changed
        if (user.changed('password_hash')) {
          await user.hashPassword();
        }
      },
    },
  }
);

export default User;
