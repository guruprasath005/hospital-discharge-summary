'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('lab_results', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      test_panel: { type: Sequelize.STRING, allowNull: false },
      test_name: { type: Sequelize.STRING, allowNull: false },
      unit: { type: Sequelize.STRING },
      admission_value: { type: Sequelize.STRING },
      discharge_value: { type: Sequelize.STRING },
      reference_range: { type: Sequelize.STRING },
      interpretation: {
        type: Sequelize.ENUM('Normal', 'Low', 'High', 'Elevated', 'Abnormal', 'Pending'),
      },
      recorded_date: { type: Sequelize.DATEONLY },
      sort_order: { type: Sequelize.INTEGER, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('lab_results');
  }
};
