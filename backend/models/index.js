const sequelize = require('../config/db');
const User = require('./User');
const DriverProfile = require('./DriverProfile');
const Shipment = require('./Shipment');
const Setting = require('./Setting');
const Notification = require('./Notification');
const Conversation = require('./Conversation');
const Message = require('./Message');
const FoodItem = require('./FoodItem');
const FoodOrder = require('./FoodOrder');
const FoodOrderItem = require('./FoodOrderItem');
const Review = require('./Review');
const Suggestion = require('./Suggestion');

// Associations
User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'userId' });
User.hasOne(DriverProfile, { foreignKey: 'userId', as: 'driverProfile' });
DriverProfile.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(Shipment, { foreignKey: 'customerId', as: 'customerShipments' });
Shipment.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

User.hasMany(Shipment, { foreignKey: 'driverId', as: 'driverShipments' });
Shipment.belongsTo(User, { foreignKey: 'driverId', as: 'driver' });

User.hasMany(Conversation, { foreignKey: 'user1Id' });
User.hasMany(Conversation, { foreignKey: 'user2Id' });
Conversation.belongsTo(User, { as: 'user1', foreignKey: 'user1Id' });
Conversation.belongsTo(User, { as: 'user2', foreignKey: 'user2Id' });

Conversation.hasMany(Message, { foreignKey: 'conversationId', as: 'messages' });
Message.belongsTo(Conversation, { foreignKey: 'conversationId' });

User.hasMany(Message, { foreignKey: 'senderId' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });

User.hasMany(FoodOrder, { foreignKey: 'userId', as: 'foodOrders' });
FoodOrder.belongsTo(User, { foreignKey: 'userId' });

FoodOrder.hasMany(FoodOrderItem, { foreignKey: 'orderId', as: 'items' });
FoodOrderItem.belongsTo(FoodOrder, { foreignKey: 'orderId' });

FoodItem.hasMany(FoodOrderItem, { foreignKey: 'foodItemId', as: 'orderItems' });
FoodOrderItem.belongsTo(FoodItem, { foreignKey: 'foodItemId', as: 'foodItem' });

FoodOrder.belongsTo(Shipment, { foreignKey: 'shipmentId', as: 'shipment' });
Shipment.hasOne(FoodOrder, { foreignKey: 'shipmentId' });

Shipment.hasOne(Review, { foreignKey: 'shipmentId', as: 'review' });
Review.belongsTo(Shipment, { foreignKey: 'shipmentId', as: 'shipment' });
User.hasMany(Review, { foreignKey: 'userId', as: 'reviews' });
Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(Suggestion, { foreignKey: 'userId', as: 'suggestions' });
Suggestion.belongsTo(User, { foreignKey: 'userId', as: 'user' });

const syncDB = async () => {
  await sequelize.sync({ alter: true });
  console.log('Database schemas synchronized.');
};

module.exports = { User, DriverProfile, Shipment, Setting, Notification, Conversation, Message, FoodItem, FoodOrder, FoodOrderItem, Review, Suggestion, syncDB };

