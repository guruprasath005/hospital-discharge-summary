'use strict';

/** Discharge document layout: DS-2025 (default) vs NABH HIB FORMAT-04 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('admissions', 'summary_format', {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: 'DS2025',
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('admissions', 'summary_format');
  },
};
