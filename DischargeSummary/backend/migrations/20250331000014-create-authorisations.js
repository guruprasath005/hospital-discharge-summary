'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('authorisations', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false, unique: true,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      physician_name: { type: Sequelize.STRING },
      physician_reg_no: { type: Sequelize.STRING },
      physician_department: { type: Sequelize.STRING },
      physician_signature_url: { type: Sequelize.TEXT },
      physician_signed_at: { type: Sequelize.DATE },
      patient_name: { type: Sequelize.STRING },
      patient_relationship: { type: Sequelize.STRING },
      patient_signature_url: { type: Sequelize.TEXT },
      patient_signed_at: { type: Sequelize.DATE },
      resident_name: { type: Sequelize.STRING },
      resident_signature_url: { type: Sequelize.TEXT },
      resident_signed_at: { type: Sequelize.DATE },
      nurse_name: { type: Sequelize.STRING },
      nurse_signature_url: { type: Sequelize.TEXT },
      nurse_signed_at: { type: Sequelize.DATE },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('authorisations');
  }
};
