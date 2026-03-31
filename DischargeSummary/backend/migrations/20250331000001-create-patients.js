'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('patients', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      name: { type: Sequelize.STRING, allowNull: false },
      date_of_birth: { type: Sequelize.DATEONLY, allowNull: false },
      age: { type: Sequelize.INTEGER },
      gender: { type: Sequelize.ENUM('Male', 'Female', 'Other'), allowNull: false },
      mrn: { type: Sequelize.STRING, unique: true, allowNull: false },
      national_id: { type: Sequelize.STRING },
      insurance_payer_id: { type: Sequelize.STRING },
      address: { type: Sequelize.TEXT },
      emergency_contact_name: { type: Sequelize.STRING },
      emergency_contact_relation: { type: Sequelize.STRING },
      emergency_contact_phone: { type: Sequelize.STRING },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('patients');
  }
};
