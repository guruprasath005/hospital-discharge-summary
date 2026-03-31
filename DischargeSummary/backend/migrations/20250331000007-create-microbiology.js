'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('microbiology', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      specimen_type: { type: Sequelize.STRING },
      date_collected: { type: Sequelize.DATEONLY },
      organism_isolated: { type: Sequelize.STRING },
      sensitivity_pattern: { type: Sequelize.TEXT },
      action_taken: { type: Sequelize.TEXT },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('microbiology');
  }
};
