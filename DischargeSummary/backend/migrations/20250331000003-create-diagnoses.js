'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('diagnoses', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      description: { type: Sequelize.TEXT, allowNull: false },
      icd10_cm_code: { type: Sequelize.STRING },
      cpt_code: { type: Sequelize.STRING },
      icd10_pcs_code: { type: Sequelize.STRING },
      diagnosis_type: {
        type: Sequelize.ENUM('Primary', 'Comorbidity', 'Complication', 'Procedure-Primary', 'Procedure-Secondary'),
        allowNull: false,
      },
      sort_order: { type: Sequelize.INTEGER, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('diagnoses');
  }
};
