/**
 * SshServer Model
 * Stores SSH connection configs for remote servers
 */

import { DataTypes, Model, Optional } from 'sequelize'
import sequelize from '../config'
import encryptionService from '../../modules/connection/services/encryption.service'

interface SshServerAttributes {
  id: string
  name: string
  host: string
  port: number
  username: string
  auth_type: 'password' | 'key'
  password_encrypted: string | null
  password_iv: string | null
  password_tag: string | null
  private_key_encrypted: string | null
  private_key_iv: string | null
  private_key_tag: string | null
  passphrase_encrypted: string | null
  passphrase_iv: string | null
  passphrase_tag: string | null
  status: 'connected' | 'disconnected' | 'error'
  last_connected_at: Date | null
  host_key_fingerprint: string | null
  company_id: string | null
  created_by: string
  createdAt?: Date
  updatedAt?: Date
}

type SshServerCreationAttributes = Optional<SshServerAttributes,
  'id' | 'status' | 'last_connected_at' | 'host_key_fingerprint' | 'company_id' | 'createdAt' | 'updatedAt'
>

class SshServer extends Model<SshServerAttributes, SshServerCreationAttributes>
  implements SshServerAttributes {
  declare id: string
  declare name: string
  declare host: string
  declare port: number
  declare username: string
  declare auth_type: 'password' | 'key'
  declare password_encrypted: string | null
  declare password_iv: string | null
  declare password_tag: string | null
  declare private_key_encrypted: string | null
  declare private_key_iv: string | null
  declare private_key_tag: string | null
  declare passphrase_encrypted: string | null
  declare passphrase_iv: string | null
  declare passphrase_tag: string | null
  declare status: 'connected' | 'disconnected' | 'error'
  declare last_connected_at: Date | null
  // Vân tay host key (SHA256) ghi nhận ở lần kết nối đầu — phát hiện MITM / server bị thay
  declare host_key_fingerprint: string | null
  declare company_id: string | null
  declare created_by: string
  declare readonly createdAt: Date
  declare readonly updatedAt: Date

  setPassword(plainPassword: string) {
    const { encrypted, iv, tag } = encryptionService.encrypt(plainPassword)
    this.password_encrypted = encrypted
    this.password_iv = iv
    this.password_tag = tag
  }

  getPassword(): string | null {
    if (!this.password_encrypted || !this.password_iv || !this.password_tag) return null
    return encryptionService.decrypt(this.password_encrypted, this.password_iv, this.password_tag)
  }

  setPrivateKey(plainKey: string) {
    const { encrypted, iv, tag } = encryptionService.encrypt(plainKey)
    this.private_key_encrypted = encrypted
    this.private_key_iv = iv
    this.private_key_tag = tag
  }

  getPrivateKey(): string | null {
    if (!this.private_key_encrypted || !this.private_key_iv || !this.private_key_tag) return null
    return encryptionService.decrypt(this.private_key_encrypted, this.private_key_iv, this.private_key_tag)
  }

  setPassphrase(plainPassphrase: string) {
    const { encrypted, iv, tag } = encryptionService.encrypt(plainPassphrase)
    this.passphrase_encrypted = encrypted
    this.passphrase_iv = iv
    this.passphrase_tag = tag
  }

  getPassphrase(): string | null {
    if (!this.passphrase_encrypted || !this.passphrase_iv || !this.passphrase_tag) return null
    return encryptionService.decrypt(this.passphrase_encrypted, this.passphrase_iv, this.passphrase_tag)
  }
}

SshServer.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  host: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  port: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 22,
  },
  username: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  auth_type: {
    type: DataTypes.ENUM('password', 'key'),
    allowNull: false,
    defaultValue: 'password',
  },
  password_encrypted: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  password_iv: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  password_tag: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  private_key_encrypted: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  private_key_iv: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  private_key_tag: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  passphrase_encrypted: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  passphrase_iv: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  passphrase_tag: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('connected', 'disconnected', 'error'),
    defaultValue: 'disconnected',
  },
  last_connected_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  host_key_fingerprint: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  created_by: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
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
}, {
  sequelize,
  modelName: 'SshServer',
  tableName: 'ssh_servers',
  timestamps: true,
  indexes: [
    { fields: ['created_by'] },
    { fields: ['company_id'] },
    { fields: ['host', 'port'], unique: true },
  ],
})

export default SshServer
