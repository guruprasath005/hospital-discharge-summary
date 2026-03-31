'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class LabResult extends Model {
    static associate(models) {
      LabResult.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  LabResult.init({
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
    test_panel: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'e.g. CBC — Hb, Serum Sodium, Creatinine, HbA1c, etc.',
    },
    test_name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    unit: {
      type: DataTypes.STRING,
      comment: 'e.g. g/dL, mEq/L, mg/dL',
    },
    admission_value: {
      type: DataTypes.STRING,
      comment: 'Value on admission',
    },
    discharge_value: {
      type: DataTypes.STRING,
      comment: 'Value at discharge',
    },
    reference_range: {
      type: DataTypes.STRING,
      comment: 'Normal reference range',
    },
    interpretation: {
      type: DataTypes.ENUM('Normal', 'Low', 'High', 'Elevated', 'Abnormal', 'Pending'),
    },
    recorded_date: {
      type: DataTypes.DATEONLY,
    },
    sort_order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Display order in summary table',
    },
  }, {
    sequelize,
    modelName: 'LabResult',
    tableName: 'lab_results',
    underscored: true,
    timestamps: true,
  });

  return LabResult;
};
