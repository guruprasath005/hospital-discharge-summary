'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('admin_records', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false, unique: true,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      summary_sent_to_gp: { type: Sequelize.BOOLEAN, defaultValue: false },
      summary_sent_date: { type: Sequelize.DATEONLY },
      copy_given_to_patient: { type: Sequelize.BOOLEAN, defaultValue: false },
      copy_given_date: { type: Sequelize.DATEONLY },
      ehr_updated: { type: Sequelize.BOOLEAN, defaultValue: false },
      ehr_updated_time: { type: Sequelize.DATE },
      icd_coded: { type: Sequelize.BOOLEAN, defaultValue: false },
      icd_coder: { type: Sequelize.STRING },
      drg_code: { type: Sequelize.STRING },
      insurance_claim_status: {
        type: Sequelize.ENUM('Submitted', 'Pending', 'Approved', 'Rejected', 'NA'),
        defaultValue: 'NA',
      },
      insurance_claim_ref: { type: Sequelize.STRING },
      mm_review_flagged: { type: Sequelize.ENUM('Yes', 'No', 'NA'), defaultValue: 'NA' },
      mm_review_date: { type: Sequelize.DATEONLY },
      organ_donation_docs: { type: Sequelize.ENUM('Yes', 'No', 'NA'), defaultValue: 'NA' },
      organ_donation_date: { type: Sequelize.DATEONLY },
      pdf_generated_url: { type: Sequelize.TEXT },
      pdf_generated_at: { type: Sequelize.DATE },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('admin_records');
  }
};
