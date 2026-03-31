'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('medications', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      drug_name: { type: Sequelize.STRING, allowNull: false },
      dose: { type: Sequelize.STRING },
      route: { type: Sequelize.ENUM('Oral', 'IV', 'IM', 'SC', 'Topical', 'Inhaled', 'Rectal', 'Other') },
      frequency: { type: Sequelize.STRING },
      duration: { type: Sequelize.STRING },
      special_instructions: { type: Sequelize.TEXT },
      is_stopped: { type: Sequelize.BOOLEAN, defaultValue: false },
      stopped_reason: { type: Sequelize.TEXT },
      is_allergy_record: { type: Sequelize.BOOLEAN, defaultValue: false },
      allergen: { type: Sequelize.STRING },
      reaction_type: { type: Sequelize.STRING },
      reaction_severity: { type: Sequelize.ENUM('Mild', 'Moderate', 'Severe') },
      sort_order: { type: Sequelize.INTEGER, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('medications');
  }
};
