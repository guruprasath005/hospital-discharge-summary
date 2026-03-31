'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('quality_safety', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false, unique: true,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      vte_prophylaxis_applicable: { type: Sequelize.BOOLEAN },
      vte_prophylaxis_complied: { type: Sequelize.BOOLEAN },
      fall_risk_applicable: { type: Sequelize.BOOLEAN },
      fall_risk_complied: { type: Sequelize.BOOLEAN },
      fall_risk_score: { type: Sequelize.STRING },
      pressure_ulcer_applicable: { type: Sequelize.BOOLEAN },
      pressure_ulcer_complied: { type: Sequelize.BOOLEAN },
      braden_scale_score: { type: Sequelize.INTEGER },
      sepsis_bundle_applicable: { type: Sequelize.BOOLEAN },
      sepsis_bundle_complied: { type: Sequelize.BOOLEAN },
      code_status_applicable: { type: Sequelize.BOOLEAN },
      code_status_complied: { type: Sequelize.BOOLEAN },
      informed_consent_applicable: { type: Sequelize.BOOLEAN },
      informed_consent_complied: { type: Sequelize.BOOLEAN },
      patient_id_protocol_applicable: { type: Sequelize.BOOLEAN },
      patient_id_protocol_complied: { type: Sequelize.BOOLEAN },
      pain_assessment_applicable: { type: Sequelize.BOOLEAN },
      pain_assessment_complied: { type: Sequelize.BOOLEAN },
      pain_scale_used: { type: Sequelize.STRING },
      pain_score: { type: Sequelize.INTEGER },
      readmission_risk_applicable: { type: Sequelize.BOOLEAN },
      readmission_risk_score: { type: Sequelize.INTEGER },
      adverse_event_applicable: { type: Sequelize.BOOLEAN },
      adverse_event_reported: { type: Sequelize.ENUM('Yes', 'No', 'NA'), defaultValue: 'NA' },
      advance_directive_on_file: { type: Sequelize.BOOLEAN, defaultValue: false },
      dnar_status: { type: Sequelize.ENUM('Active', 'Not Active', 'NA'), defaultValue: 'NA' },
      surrogate_decision_maker: { type: Sequelize.STRING },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('quality_safety');
  }
};
