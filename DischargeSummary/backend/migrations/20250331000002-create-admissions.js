'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('admissions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      patient_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'patients', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      admission_datetime: { type: Sequelize.DATE, allowNull: false },
      discharge_datetime: { type: Sequelize.DATE },
      length_of_stay_days: { type: Sequelize.INTEGER },
      ward: { type: Sequelize.STRING },
      unit: { type: Sequelize.STRING },
      bed_no: { type: Sequelize.STRING },
      admitting_physician: { type: Sequelize.STRING },
      discharging_physician: { type: Sequelize.STRING },
      mode_of_admission: {
        type: Sequelize.ENUM('Emergency', 'Elective', 'Transfer', 'OPD Referral'),
        allowNull: false,
      },
      discharge_type: { type: Sequelize.ENUM('Routine', 'LAMA', 'Transfer', 'Expired') },
      reason_for_admission: { type: Sequelize.TEXT },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('admissions');
  }
};
