const express = require('express');
const router = express.Router();
const { FoodItem } = require('../models');
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const fs = require('fs');

const { protect } = require('../middlewares/authMiddleware');
const { authorizeAdmin } = require('../middlewares/adminMiddleware');

const upload = multer({ dest: '/tmp/' });

// GET /food - List all available food items (Public)
router.get('/', async (req, res) => {
  try {
    // `?all=1` also returns sold-out items (used by the admin menu manager so items can be re-enabled)
    const where = req.query.all === '1' ? {} : { isAvailable: true };
    const foodItems = await FoodItem.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(foodItems);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /food/settings - Public delivery pricing for the food checkout.
// Mirrors the fallbacks used when an order is placed (routes/foodOrders.js) so the quoted fee matches the charged fee.
router.get('/settings', async (req, res) => {
  try {
    const { Setting } = require('../models');
    const get = async (...keys) => {
      for (const key of keys) {
        const s = await Setting.findOne({ where: { key } });
        if (s) return s.value;
      }
      return null;
    };
    const num = (v, fallback) => (v === null ? fallback : parseFloat(v));
    res.json({
      success: true,
      settings: {
        FOOD_BASE_FARE: num(await get('FOOD_BASE_FARE', 'BASE_FARE'), 100),
        FOOD_PRICE_PER_KM: num(await get('FOOD_PRICE_PER_KM', 'PRICE_PER_MILE'), 200),
        FOOD_ORIGIN_LOCATION: (await get('FOOD_ORIGIN_LOCATION')) || 'Transly Kitchen, Jos',
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /food - Add new food item (Admin Only)
router.post('/', protect, authorizeAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, isAvailable } = req.body;
    let imageUrl = null;

    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, { folder: 'transly_food' });
      imageUrl = result.secure_url;
      fs.unlinkSync(req.file.path); // clean up tmp
    }

    const foodItem = await FoodItem.create({
      name,
      description,
      price: parseFloat(price) || 0,
      isAvailable: isAvailable !== 'false',
      imageUrl,
    });

    res.status(201).json(foodItem);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error adding food item' });
  }
});

// PUT /food/:id - Update food item (Admin Only)
router.put('/:id', protect, authorizeAdmin, upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, isAvailable } = req.body;
    
    const foodItem = await FoodItem.findByPk(id);
    if (!foodItem) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Food item not found' });
    }

    let imageUrl = foodItem.imageUrl;
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, { folder: 'transly_food' });
      imageUrl = result.secure_url;
      fs.unlinkSync(req.file.path);
    }

    await foodItem.update({
      name: name !== undefined ? name : foodItem.name,
      description: description !== undefined ? description : foodItem.description,
      price: price !== undefined ? parseFloat(price) : foodItem.price,
      isAvailable: isAvailable !== undefined ? isAvailable !== 'false' : foodItem.isAvailable,
      imageUrl,
    });

    res.json(foodItem);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error updating food item' });
  }
});

// DELETE /food/:id - Delete food item (Admin Only)
router.delete('/:id', protect, authorizeAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const foodItem = await FoodItem.findByPk(id);
    if (!foodItem) return res.status(404).json({ message: 'Food item not found' });

    await foodItem.destroy();
    res.json({ message: 'Food item deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error deleting food item' });
  }
});

module.exports = router;
