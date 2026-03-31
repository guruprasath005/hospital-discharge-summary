'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('clinical_courses', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      admission_id: {
        type: Sequelize.UUID, allowNull: false, unique: true,
        references: { model: 'admissions', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      hospital_course_summary: { type: Sequelize.TEXT },
      specialist_consultations: { type: Sequelize.JSONB, defaultValue: [] },
      surgeries: { type: Sequelize.JSONB, defaultValue: [] },
      blood_transfusions: { type: Sequelize.JSONB, defaultValue: [] },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('clinical_courses');
  }
};
