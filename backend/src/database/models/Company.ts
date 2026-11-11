import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config';

interface CompanyAttributes {
  id: string;
  code: string;
  name: string;
  description: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

type CompanyCreationAttributes = Optional<
  CompanyAttributes,
  'id' | 'description' | 'contactEmail' | 'contactPhone' | 'isActive' | 'createdAt' | 'updatedAt'
>;

/**
 * Company Model
 * Danh mục công ty (đa công ty / multi-tenant)
 */
class Company
  extends Model<CompanyAttributes, CompanyCreationAttributes>
  implements CompanyAttributes
{
  declare id: string;
  declare code: string;
  declare name: string;
  declare description: string | null;
  declare contactEmail: string | null;
  declare contactPhone: string | null;
  declare isActive: boolean;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Company.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    contactEmail: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    contactPhone: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    modelName: 'Company',
    tableName: 'companies',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['code'], unique: true },
      { fields: ['is_active'] },
    ],
  },
);

export default Company;

