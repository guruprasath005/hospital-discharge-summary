'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Patient extends Model {
    static associate(models) {
      Patient.hasMany(models.Admission, { foreignKey: 'patient_id', as: 'admissions' });
    }
  }

  Patient.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    date_of_birth: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    age: {
      type: DataTypes.INTEGER,
    },
    gender: {
      type: DataTypes.ENUM('Male', 'Female', 'Other'),
      allowNull: false,
    },
    mrn: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false,
      comment: 'Medical Record Number / Hospital ID',
    },
    national_id: {
      type: DataTypes.STRING,
      comment: 'Aadhaar / National ID',
    },
    insurance_payer_id: {
      type: DataTypes.STRING,
    },
    address: {
      type: DataTypes.TEXT,
    },
    emergency_contact_name: {
      type: DataTypes.STRING,
    },
    emergency_contact_relation: {
      type: DataTypes.STRING,
    },
    emergency_contact_phone: {
      type: DataTypes.STRING,
    },
  }, {
    sequelize,
    modelName: 'Patient',
    tableName: 'patients',
    underscored: true,
    timestamps: true,
  });

  return Patient;
};
