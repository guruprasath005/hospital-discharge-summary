'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ClinicalHistory extends Model {
    static associate(models) {
      ClinicalHistory.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  ClinicalHistory.init({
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
    // Section 3 — Presenting Complaint & HPI
    chief_complaint: {
      type: DataTypes.TEXT,
      comment: 'CC — Chief Complaint',
    },
    hpi: {
      type: DataTypes.TEXT,
      comment: 'History of Present Illness — Onset, Location, Duration, Character, Aggravating/Relieving, Radiation, Timing, Severity (NIH SOAP format)',
    },
    // Past History
    past_medical_history: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      defaultValue: [],
    },
    past_surgical_history: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      defaultValue: [],
    },
    family_history: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      defaultValue: [],
    },
    // Social & Occupational
    tobacco_use: {
      type: DataTypes.ENUM('Yes', 'No', 'Ex'),
    },
    alcohol_use: {
      type: DataTypes.ENUM('Yes', 'No', 'Ex'),
    },
    substance_use: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    substance_use_type: {
      type: DataTypes.STRING,
    },
    occupation: {
      type: DataTypes.STRING,
    },
    occupational_exposure: {
      type: DataTypes.STRING,
    },
  }, {
    sequelize,
    modelName: 'ClinicalHistory',
    tableName: 'clinical_histories',
    underscored: true,
    timestamps: true,
  });

  return ClinicalHistory;
};
