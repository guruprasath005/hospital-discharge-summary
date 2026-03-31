'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Imaging extends Model {
    static associate(models) {
      Imaging.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  Imaging.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    admission_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'admissions', key: 'id' },
    },
    study_type: {
      type: DataTypes.ENUM(
        'X-Ray', 'CT', 'MRI', 'USG',
        'ECG', 'Echo', 'Stress Test',
        'Endoscopy', 'Bronchoscopy',
        'Biopsy', 'Histopathology', 'Other'
      ),
      allowNull: false,
    },
    study_date: {
      type: DataTypes.DATEONLY,
    },
    key_findings: {
      type: DataTypes.TEXT,
    },
    radiologist_name: {
      type: DataTypes.STRING,
    },
    report_reference: {
      type: DataTypes.STRING,
      comment: 'Report reference number',
    },
  }, {
    sequelize,
    modelName: 'Imaging',
    tableName: 'imaging',
    underscored: true,
    timestamps: true,
  });

  return Imaging;
};
