const express = require('express');
const router = express.Router();
const { Review, Suggestion, Shipment, User, Notification } = require('../models');
const { protect } = require('../middlewares/authMiddleware');
const { authorizeAdmin } = require('../middlewares/adminMiddleware');
const { getIO } = require('../config/socket');

const SUGGESTION_CATEGORIES = ['app', 'delivery', 'food', 'other'];
const MAX_TEXT = 2000;

/** In-app + socket ping to every admin; never blocks the response. */
async function notifyAdmins(message) {
  try {
    const admins = await User.findAll({ where: { role: 'admin' }, attributes: ['id'] });
    await Promise.all(admins.map((a) => Notification.create({ userId: a.id, message, type: 'info' })));
    getIO().emit('admin_notification', { message, type: 'info' });
  } catch (err) {
    console.error('Feedback admin notification failed:', err.message);
  }
}

// ---------- Reviews ----------

// POST /feedback/reviews — customer reviews one of their delivered shipments / food orders
router.post('/reviews', protect, async (req, res) => {
  try {
    const { shipmentId, comment } = req.body;
    const rating = parseInt(req.body.rating, 10);

    if (!shipmentId) return res.status(400).json({ success: false, error: 'Missing shipment.' });
    if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ success: false, error: 'Please choose a rating from 1 to 5 stars.' });

    const shipment = await Shipment.findByPk(shipmentId);
    if (!shipment || shipment.customerId !== req.user.id) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }
    if (shipment.status !== 'delivered') {
      return res.status(400).json({ success: false, error: 'You can leave a review once your order has been delivered.' });
    }
    if (await Review.findOne({ where: { shipmentId } })) {
      return res.status(409).json({ success: false, error: "You've already reviewed this order." });
    }

    const kind = shipment.productType === 'Food' ? 'food' : 'delivery';
    const review = await Review.create({
      shipmentId,
      userId: req.user.id,
      kind,
      rating,
      comment: comment ? String(comment).trim().slice(0, MAX_TEXT) : null,
    });

    res.status(201).json({ success: true, review });
    notifyAdmins(`New ${rating}★ ${kind} review from ${req.user.name} (${shipment.trackingNumber})`);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "We couldn't save your review. Please try again." });
  }
});

// GET /feedback/reviews — admin: all reviews
router.get('/reviews', protect, authorizeAdmin, async (req, res) => {
  try {
    const reviews = await Review.findAll({
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        { model: Shipment, as: 'shipment', attributes: ['id', 'trackingNumber', 'productType', 'destination'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, reviews });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to load reviews.' });
  }
});

// ---------- Suggestions ----------

// POST /feedback/suggestions — any signed-in user
router.post('/suggestions', protect, async (req, res) => {
  try {
    const message = String(req.body.message || '').trim();
    const category = SUGGESTION_CATEGORIES.includes(req.body.category) ? req.body.category : 'other';

    if (message.length < 5) return res.status(400).json({ success: false, error: 'Please write a little more about your suggestion.' });

    const suggestion = await Suggestion.create({
      userId: req.user.id,
      category,
      message: message.slice(0, MAX_TEXT),
    });

    res.status(201).json({ success: true, suggestion });
    notifyAdmins(`New suggestion from ${req.user.name}`);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "We couldn't send your suggestion. Please try again." });
  }
});

// GET /feedback/suggestions — admin: all suggestions
router.get('/suggestions', protect, authorizeAdmin, async (req, res) => {
  try {
    const suggestions = await Suggestion.findAll({
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email', 'role'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, suggestions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to load suggestions.' });
  }
});

// PATCH /feedback/suggestions/:id — admin: mark new / reviewed
router.patch('/suggestions/:id', protect, authorizeAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['new', 'reviewed'].includes(status)) return res.status(400).json({ success: false, error: 'Invalid status.' });

    const suggestion = await Suggestion.findByPk(req.params.id);
    if (!suggestion) return res.status(404).json({ success: false, error: 'Suggestion not found.' });

    await suggestion.update({ status });
    res.json({ success: true, suggestion });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to update suggestion.' });
  }
});

module.exports = router;
