'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Authorisation extends Model {
    static associate(models) {
      Authorisation.belongsTo(models.Admission, { foreignKey: 'admission_id', as: 'admission' });
    }
  }

  Authorisation.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    admission_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: { model: 'admissions', key: 'id' },
    },
    // Section 12 — Authorisation & Signatures
    physician_name: { type: DataTypes.STRING },
    physician_reg_no: { type: DataTypes.STRING },
    physician_department: { type: DataTypes.STRING },
    physician_signature_url: { type: DataTypes.TEXT, comment: 'Base64 or file URL of signature' },
    physician_signed_at: { type: DataTypes.DATE },

    patient_name: { type: DataTypes.STRING },
    patient_relationship: { type: DataTypes.STRING, comment: 'Self / Guardian relationship' },
    patient_signature_url: { type: DataTypes.TEXT },
    patient_signed_at: { type: DataTypes.DATE },

    resident_name: { type: DataTypes.STRING },
    resident_signature_url: { type: DataTypes.TEXT },
    resident_signed_at: { type: DataTypes.DATE },

    nurse_name: { type: DataTypes.STRING },
    nurse_signature_url: { type: DataTypes.TEXT },
    nurse_signed_at: { type: DataTypes.DATE },
  }, {
    sequelize,
    modelName: 'Authorisation',
    tableName: 'authorisations',
    underscored: true,
    timestamps: true,
  });

  return Authorisation;
};
