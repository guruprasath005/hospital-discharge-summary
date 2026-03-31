'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('imaging', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      study_type: {
        type: Sequelize.ENUM(
          'X-Ray', 'CT', 'MRI', 'USG',
          'ECG', 'Echo', 'Stress Test',
          'Endoscopy', 'Bronchoscopy',
          'Biopsy', 'Histopathology', 'Other'
        ),
        allowNull: false,
      },
      study_date: { type: Sequelize.DATEONLY },
      key_findings: { type: Sequelize.TEXT },
      radiologist_name: { type: Sequelize.STRING },
      report_reference: { type: Sequelize.STRING },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('imaging');
  }
};
