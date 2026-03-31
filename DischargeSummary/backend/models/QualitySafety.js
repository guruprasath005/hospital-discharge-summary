'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class QualitySafety extends Model {
    static associate(models) {
      QualitySafety.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  QualitySafety.init({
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
    // Section 11 — Quality Indicators & Patient Safety (Joint Commission / NIH)
    vte_prophylaxis_applicable: { type: DataTypes.BOOLEAN },
    vte_prophylaxis_complied: { type: DataTypes.BOOLEAN },

    fall_risk_applicable: { type: DataTypes.BOOLEAN },
    fall_risk_complied: { type: DataTypes.BOOLEAN },
    fall_risk_score: { type: DataTypes.STRING, comment: 'Morse / Hendrich score' },

    pressure_ulcer_applicable: { type: DataTypes.BOOLEAN },
    pressure_ulcer_complied: { type: DataTypes.BOOLEAN },
    braden_scale_score: { type: DataTypes.INTEGER },

    sepsis_bundle_applicable: { type: DataTypes.BOOLEAN },
    sepsis_bundle_complied: { type: DataTypes.BOOLEAN },

    code_status_applicable: { type: DataTypes.BOOLEAN },
    code_status_complied: { type: DataTypes.BOOLEAN },

    informed_consent_applicable: { type: DataTypes.BOOLEAN },
    informed_consent_complied: { type: DataTypes.BOOLEAN },

    patient_id_protocol_applicable: { type: DataTypes.BOOLEAN },
    patient_id_protocol_complied: { type: DataTypes.BOOLEAN },

    pain_assessment_applicable: { type: DataTypes.BOOLEAN },
    pain_assessment_complied: { type: DataTypes.BOOLEAN },
    pain_scale_used: { type: DataTypes.STRING, comment: 'NRS / VAS / FLACC' },
    pain_score: { type: DataTypes.INTEGER },

    readmission_risk_applicable: { type: DataTypes.BOOLEAN },
    readmission_risk_score: { type: DataTypes.INTEGER, comment: 'LACE / HOSPITAL score' },

    adverse_event_applicable: { type: DataTypes.BOOLEAN },
    adverse_event_reported: {
      type: DataTypes.ENUM('Yes', 'No', 'NA'),
      defaultValue: 'NA',
    },

    advance_directive_on_file: { type: DataTypes.BOOLEAN, defaultValue: false },
    dnar_status: {
      type: DataTypes.ENUM('Active', 'Not Active', 'NA'),
      defaultValue: 'NA',
    },
    surrogate_decision_maker: { type: DataTypes.STRING },
  }, {
    sequelize,
    modelName: 'QualitySafety',
    tableName: 'quality_safety',
    underscored: true,
    timestamps: true,
  });

  return QualitySafety;
};
