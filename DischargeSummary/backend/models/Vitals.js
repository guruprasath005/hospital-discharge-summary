'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Vitals extends Model {
    static associate(models) {
      Vitals.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  Vitals.init({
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
    recorded_at: {
      type: DataTypes.ENUM('Admission', 'Discharge'),
      allowNull: false,
      comment: 'Whether these vitals are on admission or at discharge',
    },
    // Vital Signs
    temperature_c: { type: DataTypes.DECIMAL(4, 1) },
    heart_rate_bpm: { type: DataTypes.INTEGER },
    bp_systolic: { type: DataTypes.INTEGER },
    bp_diastolic: { type: DataTypes.INTEGER },
    respiratory_rate: { type: DataTypes.INTEGER },
    spo2_percent: { type: DataTypes.DECIMAL(4, 1) },
    gcs_eye: { type: DataTypes.INTEGER, comment: 'GCS Eye response (1-4)' },
    gcs_verbal: { type: DataTypes.INTEGER, comment: 'GCS Verbal response (1-5)' },
    gcs_motor: { type: DataTypes.INTEGER, comment: 'GCS Motor response (1-6)' },
    // Anthropometrics (usually only on admission)
    height_cm: { type: DataTypes.DECIMAL(5, 1) },
    weight_kg: { type: DataTypes.DECIMAL(5, 1) },
    bmi: { type: DataTypes.DECIMAL(4, 1) },
    bsa: { type: DataTypes.DECIMAL(4, 2), comment: 'Body Surface Area in m²' },
    // Systemic Examination (admission only)
    cardiovascular_exam: { type: DataTypes.TEXT },
    respiratory_exam: { type: DataTypes.TEXT },
    gastrointestinal_exam: { type: DataTypes.TEXT },
    neurological_exam: { type: DataTypes.TEXT },
    musculoskeletal_exam: { type: DataTypes.TEXT },
    genitourinary_exam: { type: DataTypes.TEXT },
    skin_lymph_exam: { type: DataTypes.TEXT },
    // Discharge-specific
    wound_drain_status: {
      type: DataTypes.ENUM('Healed', 'Healing', 'Open', 'Drain in situ'),
      comment: 'Only applicable at discharge',
    },
  }, {
    sequelize,
    modelName: 'Vitals',
    tableName: 'vitals',
    underscored: true,
    timestamps: true,
  });

  return Vitals;
};
