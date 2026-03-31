'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class InfectionControl extends Model {
    static associate(models) {
      InfectionControl.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  InfectionControl.init({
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
    // Section 10 — IPC per CDC HAI / NHSN Guidelines
    cauti_present: { type: DataTypes.BOOLEAN, defaultValue: false, comment: 'Urinary catheter present' },
    cauti_start_date: { type: DataTypes.DATEONLY },
    cauti_end_date: { type: DataTypes.DATEONLY },

    clabsi_present: { type: DataTypes.BOOLEAN, defaultValue: false, comment: 'Central line present' },
    clabsi_start_date: { type: DataTypes.DATEONLY },
    clabsi_end_date: { type: DataTypes.DATEONLY },

    vap_present: { type: DataTypes.BOOLEAN, defaultValue: false, comment: 'Mechanical ventilation' },
    vap_start_date: { type: DataTypes.DATEONLY },
    vap_end_date: { type: DataTypes.DATEONLY },

    ssi_noted: { type: DataTypes.BOOLEAN, defaultValue: false, comment: 'Surgical Site Infection noted' },
    ssi_start_date: { type: DataTypes.DATEONLY },
    ssi_end_date: { type: DataTypes.DATEONLY },

    isolation_required: { type: DataTypes.BOOLEAN, defaultValue: false },
    isolation_type: {
      type: DataTypes.ENUM('Contact', 'Droplet', 'Airborne', 'None'),
      defaultValue: 'None',
    },
    isolation_start_date: { type: DataTypes.DATEONLY },
    isolation_end_date: { type: DataTypes.DATEONLY },

    mdro_screening: {
      type: DataTypes.ENUM('Positive', 'Negative', 'Pending', 'Not Done'),
      comment: 'MRSA / VRE / ESBL screening',
    },
    mdro_screening_date: { type: DataTypes.DATEONLY },

    notifiable_disease_reported: {
      type: DataTypes.ENUM('Yes', 'No', 'NA'),
      defaultValue: 'NA',
    },
    notifiable_disease_date: { type: DataTypes.DATEONLY },
  }, {
    sequelize,
    modelName: 'InfectionControl',
    tableName: 'infection_controls',
    underscored: true,
    timestamps: true,
  });

  return InfectionControl;
};
