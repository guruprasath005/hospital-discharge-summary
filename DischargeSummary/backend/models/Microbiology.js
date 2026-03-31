'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Microbiology extends Model {
    static associate(models) {
      Microbiology.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  Microbiology.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    admission_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'admissions', key: 'id' },
    },
    specimen_type: {
      type: DataTypes.STRING,
      comment: 'e.g. Blood, Urine, Sputum, Wound swab',
    },
    date_collected: {
      type: DataTypes.DATEONLY,
    },
    organism_isolated: {
      type: DataTypes.STRING,
      comment: 'Organism name or No Growth',
    },
    sensitivity_pattern: {
      type: DataTypes.TEXT,
      comment: 'Antibiogram / sensitivity results',
    },
    action_taken: {
      type: DataTypes.TEXT,
      comment: 'Clinical action based on culture result',
    },
  }, {
    sequelize,
    modelName: 'Microbiology',
    tableName: 'microbiology',
    underscored: true,
    timestamps: true,
  });

  return Microbiology;
};
