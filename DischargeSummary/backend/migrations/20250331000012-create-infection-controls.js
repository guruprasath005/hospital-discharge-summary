'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('infection_controls', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false, unique: true,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      cauti_present: { type: Sequelize.BOOLEAN, defaultValue: false },
      cauti_start_date: { type: Sequelize.DATEONLY },
      cauti_end_date: { type: Sequelize.DATEONLY },
      clabsi_present: { type: Sequelize.BOOLEAN, defaultValue: false },
      clabsi_start_date: { type: Sequelize.DATEONLY },
      clabsi_end_date: { type: Sequelize.DATEONLY },
      vap_present: { type: Sequelize.BOOLEAN, defaultValue: false },
      vap_start_date: { type: Sequelize.DATEONLY },
      vap_end_date: { type: Sequelize.DATEONLY },
      ssi_noted: { type: Sequelize.BOOLEAN, defaultValue: false },
      ssi_start_date: { type: Sequelize.DATEONLY },
      ssi_end_date: { type: Sequelize.DATEONLY },
      isolation_required: { type: Sequelize.BOOLEAN, defaultValue: false },
      isolation_type: { type: Sequelize.ENUM('Contact', 'Droplet', 'Airborne', 'None'), defaultValue: 'None' },
      isolation_start_date: { type: Sequelize.DATEONLY },
      isolation_end_date: { type: Sequelize.DATEONLY },
      mdro_screening: { type: Sequelize.ENUM('Positive', 'Negative', 'Pending', 'Not Done') },
      mdro_screening_date: { type: Sequelize.DATEONLY },
      notifiable_disease_reported: { type: Sequelize.ENUM('Yes', 'No', 'NA'), defaultValue: 'NA' },
      notifiable_disease_date: { type: Sequelize.DATEONLY },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('infection_controls');
  }
};
