const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Suggestion = sequelize.define('Suggestion', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' },
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'other',
    validate: { isIn: [['app', 'delivery', 'food', 'other']] },
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  status: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'new',
    validate: { isIn: [['new', 'reviewed']] },
  },
}, {
  timestamps: true,
});

module.exports = Suggestion;
