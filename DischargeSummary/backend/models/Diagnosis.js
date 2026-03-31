'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Diagnosis extends Model {
    static associate(models) {
      Diagnosis.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  Diagnosis.init({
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
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    icd10_cm_code: {
      type: DataTypes.STRING,
      comment: 'ICD-10-CM code per CDC NCHS guidelines',
    },
    cpt_code: {
      type: DataTypes.STRING,
      comment: 'CPT code for procedures',
    },
    icd10_pcs_code: {
      type: DataTypes.STRING,
      comment: 'ICD-10-PCS code for inpatient procedures',
    },
    diagnosis_type: {
      type: DataTypes.ENUM('Primary', 'Comorbidity', 'Complication', 'Procedure-Primary', 'Procedure-Secondary'),
      allowNull: false,
    },
    sort_order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'To maintain display order on the summary',
    },
  }, {
    sequelize,
    modelName: 'Diagnosis',
    tableName: 'diagnoses',
    underscored: true,
    timestamps: true,
  });

  return Diagnosis;
};
