'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('discharge_statuses', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false, unique: true,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      general_condition: { type: Sequelize.ENUM('Stable', 'Improving', 'Critical') },
      mobility_status: { type: Sequelize.ENUM('Ambulatory', 'Assisted', 'Bedbound') },
      diet_nutrition: { type: Sequelize.ENUM('Oral', 'NG', 'TPN', 'Modified') },
      continence: { type: Sequelize.ENUM('Continent', 'Incontinent') },
      mmse_score: { type: Sequelize.INTEGER },
      mmse_interpretation: { type: Sequelize.ENUM('Normal', 'Impaired') },
      education_diagnosis_explained: { type: Sequelize.BOOLEAN, defaultValue: false },
      education_written_instructions: { type: Sequelize.BOOLEAN, defaultValue: false },
      education_language: { type: Sequelize.STRING },
      education_medication_counselling: { type: Sequelize.BOOLEAN, defaultValue: false },
      education_warning_signs: { type: Sequelize.BOOLEAN, defaultValue: false },
      education_dietary_lifestyle: { type: Sequelize.BOOLEAN, defaultValue: false },
      education_wound_care: { type: Sequelize.ENUM('Yes', 'No', 'NA'), defaultValue: 'NA' },
      activity_restrictions: { type: Sequelize.TEXT },
      dietary_restrictions: { type: Sequelize.TEXT },
      followup_appointments: { type: Sequelize.JSONB, defaultValue: [] },
      referrals: { type: Sequelize.JSONB, defaultValue: [] },
      pending_tests: { type: Sequelize.TEXT },
      discharge_condition_narrative: { type: Sequelize.TEXT },
      followup_instructions_narrative: { type: Sequelize.TEXT },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('discharge_statuses');
  }
};
