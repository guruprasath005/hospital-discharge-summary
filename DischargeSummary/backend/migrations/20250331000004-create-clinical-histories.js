'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('clinical_histories', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false, unique: true,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      chief_complaint: { type: Sequelize.TEXT },
      hpi: { type: Sequelize.TEXT },
      past_medical_history: { type: Sequelize.ARRAY(Sequelize.TEXT), defaultValue: [] },
      past_surgical_history: { type: Sequelize.ARRAY(Sequelize.TEXT), defaultValue: [] },
      family_history: { type: Sequelize.ARRAY(Sequelize.TEXT), defaultValue: [] },
      tobacco_use: { type: Sequelize.ENUM('Yes', 'No', 'Ex') },
      alcohol_use: { type: Sequelize.ENUM('Yes', 'No', 'Ex') },
      substance_use: { type: Sequelize.BOOLEAN, defaultValue: false },
      substance_use_type: { type: Sequelize.STRING },
      occupation: { type: Sequelize.STRING },
      occupational_exposure: { type: Sequelize.STRING },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('clinical_histories');
  }
};
