'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class DischargeStatus extends Model {
    static associate(models) {
      DischargeStatus.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  DischargeStatus.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    admission_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: { model: 'admissions', key: 'id' },
    },
    // Section 8 — Condition at Discharge & Functional Status
    general_condition: {
      type: DataTypes.ENUM('Stable', 'Improving', 'Critical'),
    },
    mobility_status: {
      type: DataTypes.ENUM('Ambulatory', 'Assisted', 'Bedbound'),
    },
    diet_nutrition: {
      type: DataTypes.ENUM('Oral', 'NG', 'TPN', 'Modified'),
    },
    continence: {
      type: DataTypes.ENUM('Continent', 'Incontinent'),
    },
    mmse_score: {
      type: DataTypes.INTEGER,
      comment: 'Mini Mental State Examination score out of 30',
    },
    mmse_interpretation: {
      type: DataTypes.ENUM('Normal', 'Impaired'),
    },
    // Section 9 — Discharge Instructions & Follow-Up Plan
    // Patient Education Checklist
    education_diagnosis_explained: { type: DataTypes.BOOLEAN, defaultValue: false },
    education_written_instructions: { type: DataTypes.BOOLEAN, defaultValue: false },
    education_language: { type: DataTypes.STRING },
    education_medication_counselling: { type: DataTypes.BOOLEAN, defaultValue: false },
    education_warning_signs: { type: DataTypes.BOOLEAN, defaultValue: false },
    education_dietary_lifestyle: { type: DataTypes.BOOLEAN, defaultValue: false },
    education_wound_care: {
      type: DataTypes.ENUM('Yes', 'No', 'NA'),
      defaultValue: 'NA',
    },
    activity_restrictions: { type: DataTypes.TEXT },
    dietary_restrictions: { type: DataTypes.TEXT },
    // Follow-up Appointments: [{department, physician, datetime, purpose}]
    followup_appointments: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
    // Referrals: [{service, contact, reason}]
    referrals: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
    pending_tests: {
      type: DataTypes.TEXT,
      comment: 'Tests / reports pending at discharge',
    },
    // Ollama generated narrative fields
    discharge_condition_narrative: {
      type: DataTypes.TEXT,
      comment: 'AI-generated discharge condition description',
    },
    followup_instructions_narrative: {
      type: DataTypes.TEXT,
      comment: 'AI-generated follow-up instructions narrative',
    },
  }, {
    sequelize,
    modelName: 'DischargeStatus',
    tableName: 'discharge_statuses',
    underscored: true,
    timestamps: true,
  });

  return DischargeStatus;
};
