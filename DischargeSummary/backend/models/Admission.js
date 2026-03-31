'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Admission extends Model {
    static associate(models) {
      Admission.belongsTo(models.Patient, { foreignKey: 'patient_id', as: 'patient' });
      Admission.hasMany(models.Diagnosis, { foreignKey: 'admission_id', as: 'diagnoses' });
      Admission.hasOne(models.ClinicalHistory, { foreignKey: 'admission_id', as: 'clinical_history' });
      Admission.hasMany(models.Vitals, { foreignKey: 'admission_id', as: 'vitals' });
      Admission.hasMany(models.LabResult, { foreignKey: 'admission_id', as: 'lab_results' });
      Admission.hasMany(models.Microbiology, { foreignKey: 'admission_id', as: 'microbiology' });
      Admission.hasMany(models.Imaging, { foreignKey: 'admission_id', as: 'imaging' });
      Admission.hasOne(models.ClinicalCourse, { foreignKey: 'admission_id', as: 'clinical_course' });
      Admission.hasMany(models.Medication, { foreignKey: 'admission_id', as: 'medications' });
      Admission.hasOne(models.DischargeStatus, { foreignKey: 'admission_id', as: 'discharge_status' });
      Admission.hasOne(models.InfectionControl, { foreignKey: 'admission_id', as: 'infection_control' });
      Admission.hasOne(models.QualitySafety, { foreignKey: 'admission_id', as: 'quality_safety' });
      Admission.hasOne(models.Authorisation, { foreignKey: 'admission_id', as: 'authorisation' });
      Admission.hasOne(models.AdminRecord, { foreignKey: 'admission_id', as: 'admin_record' });
    }
  }

  Admission.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    patient_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'patients', key: 'id' },
    },
    admission_datetime: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    discharge_datetime: {
      type: DataTypes.DATE,
    },
    length_of_stay_days: {
      type: DataTypes.INTEGER,
      comment: 'Computed or manually entered total days',
    },
    ward: {
      type: DataTypes.STRING,
    },
    unit: {
      type: DataTypes.STRING,
    },
    bed_no: {
      type: DataTypes.STRING,
    },
    admitting_physician: {
      type: DataTypes.STRING,
    },
    discharging_physician: {
      type: DataTypes.STRING,
    },
    mode_of_admission: {
      type: DataTypes.ENUM('Emergency', 'Elective', 'Transfer', 'OPD Referral'),
      allowNull: false,
    },
    discharge_type: {
      type: DataTypes.ENUM('Routine', 'LAMA', 'Transfer', 'Expired'),
    },
    reason_for_admission: {
      type: DataTypes.TEXT,
    },
    /** DS2025 = current multi-standard layout; HIB_FORMAT_04 = NABH HIB FORMAT-04 labelling & PDF */
    summary_format: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'DS2025',
      validate: {
        isIn: [['DS2025', 'HIB_FORMAT_04']],
      },
    },
  }, {
    sequelize,
    modelName: 'Admission',
    tableName: 'admissions',
    underscored: true,
    timestamps: true,
  });

  return Admission;
};
