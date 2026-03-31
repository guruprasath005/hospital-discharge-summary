'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Medication extends Model {
    static associate(models) {
      Medication.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  Medication.init({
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
    // Section 7 — Medication Record
    drug_name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Generic drug name',
    },
    dose: { type: DataTypes.STRING },
    route: {
      type: DataTypes.ENUM('Oral', 'IV', 'IM', 'SC', 'Topical', 'Inhaled', 'Rectal', 'Other'),
    },
    frequency: { type: DataTypes.STRING, comment: 'e.g. OD, BD, TDS, QID, SOS' },
    duration: { type: DataTypes.STRING, comment: 'e.g. 7 days, 1 month' },
    special_instructions: { type: DataTypes.TEXT },
    is_stopped: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'True if medication was stopped/changed during admission',
    },
    stopped_reason: { type: DataTypes.TEXT },
    // Allergy/ADR record — stored per medication entry
    is_allergy_record: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'True if this row represents a known allergy/ADR, not a prescribed medication',
    },
    allergen: { type: DataTypes.STRING },
    reaction_type: { type: DataTypes.STRING },
    reaction_severity: {
      type: DataTypes.ENUM('Mild', 'Moderate', 'Severe'),
    },
    sort_order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  }, {
    sequelize,
    modelName: 'Medication',
    tableName: 'medications',
    underscored: true,
    timestamps: true,
  });

  return Medication;
};
