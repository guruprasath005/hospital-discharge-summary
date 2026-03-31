'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('vitals', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      recorded_at: { type: Sequelize.ENUM('Admission', 'Discharge'), allowNull: false },
      temperature_c: { type: Sequelize.DECIMAL(4, 1) },
      heart_rate_bpm: { type: Sequelize.INTEGER },
      bp_systolic: { type: Sequelize.INTEGER },
      bp_diastolic: { type: Sequelize.INTEGER },
      respiratory_rate: { type: Sequelize.INTEGER },
      spo2_percent: { type: Sequelize.DECIMAL(4, 1) },
      gcs_eye: { type: Sequelize.INTEGER },
      gcs_verbal: { type: Sequelize.INTEGER },
      gcs_motor: { type: Sequelize.INTEGER },
      height_cm: { type: Sequelize.DECIMAL(5, 1) },
      weight_kg: { type: Sequelize.DECIMAL(5, 1) },
      bmi: { type: Sequelize.DECIMAL(4, 1) },
      bsa: { type: Sequelize.DECIMAL(4, 2) },
      cardiovascular_exam: { type: Sequelize.TEXT },
      respiratory_exam: { type: Sequelize.TEXT },
      gastrointestinal_exam: { type: Sequelize.TEXT },
      neurological_exam: { type: Sequelize.TEXT },
      musculoskeletal_exam: { type: Sequelize.TEXT },
      genitourinary_exam: { type: Sequelize.TEXT },
      skin_lymph_exam: { type: Sequelize.TEXT },
      wound_drain_status: { type: Sequelize.ENUM('Healed', 'Healing', 'Open', 'Drain in situ') },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('vitals');
  }
};
