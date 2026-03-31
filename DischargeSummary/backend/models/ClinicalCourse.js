'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ClinicalCourse extends Model {
    static associate(models) {
      ClinicalCourse.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  ClinicalCourse.init({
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
    // Section 6 — Clinical Course & Management
    hospital_course_summary: {
      type: DataTypes.TEXT,
      comment: 'Chronological course — generated/edited via Ollama',
    },
    // Specialist Consultations: [{specialty, consultant_name, date, recommendation}]
    specialist_consultations: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
    // Surgeries: [{procedure_name, date, surgeon, anaesthesia_type}]
    // anaesthesia_type: GA / SA / LA / RA
    surgeries: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
    // Blood Transfusions: [{product_type, volume_ml, date, units, pre_hb, post_hb}]
    // product_type: PRBC / FFP / Platelets / Cryo
    blood_transfusions: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
  }, {
    sequelize,
    modelName: 'ClinicalCourse',
    tableName: 'clinical_courses',
    underscored: true,
    timestamps: true,
  });

  return ClinicalCourse;
};
