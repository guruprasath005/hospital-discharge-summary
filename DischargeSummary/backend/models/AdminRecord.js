'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class AdminRecord extends Model {
    static associate(models) {
      AdminRecord.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  AdminRecord.init({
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
    // Section 13 — Administrative & Records Management
    summary_sent_to_gp: { type: DataTypes.BOOLEAN, defaultValue: false },
    summary_sent_date: { type: DataTypes.DATEONLY },

    copy_given_to_patient: { type: DataTypes.BOOLEAN, defaultValue: false },
    copy_given_date: { type: DataTypes.DATEONLY },

    ehr_updated: { type: DataTypes.BOOLEAN, defaultValue: false },
    ehr_updated_time: { type: DataTypes.DATE },

    icd_coded: { type: DataTypes.BOOLEAN, defaultValue: false },
    icd_coder: { type: DataTypes.STRING },
    drg_code: { type: DataTypes.STRING, comment: 'Diagnosis Related Group code' },

    insurance_claim_status: {
      type: DataTypes.ENUM('Submitted', 'Pending', 'Approved', 'Rejected', 'NA'),
      defaultValue: 'NA',
    },
    insurance_claim_ref: { type: DataTypes.STRING },

    mm_review_flagged: {
      type: DataTypes.ENUM('Yes', 'No', 'NA'),
      defaultValue: 'NA',
      comment: 'Mortality & Morbidity review',
    },
    mm_review_date: { type: DataTypes.DATEONLY },

    organ_donation_docs: {
      type: DataTypes.ENUM('Yes', 'No', 'NA'),
      defaultValue: 'NA',
    },
    organ_donation_date: { type: DataTypes.DATEONLY },

    pdf_generated_url: {
      type: DataTypes.TEXT,
      comment: 'File path or URL of the generated discharge summary PDF',
    },
    pdf_generated_at: { type: DataTypes.DATE },
  }, {
    sequelize,
    modelName: 'AdminRecord',
    tableName: 'admin_records',
    underscored: true,
    timestamps: true,
  });

  return AdminRecord;
};
