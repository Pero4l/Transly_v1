const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// One review per delivered shipment (food orders are shipments too, productType "Food")
const Review = sequelize.define('Review', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  shipmentId: {
    type: DataTypes.UUID,
    allowNull: false,
    unique: true,
    references: { model: 'Shipments', key: 'id' },
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' },
  },
  kind: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'delivery',
    validate: { isIn: [['food', 'delivery']] },
  },
  rating: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1, max: 5 },
  },
  comment: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  timestamps: true,
});

module.exports = Review;
