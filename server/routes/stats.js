const express = require('express');
const PieceStat = require('../models/PieceStat');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const stats = await PieceStat.find().sort({ color: 1 });
    res.json(stats);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post('/increment', auth, async (req, res) => {
  try {
    const { color } = req.body;
    if (!color) return res.status(400).json({ message: 'Color required' });

    const stat = await PieceStat.findOneAndUpdate(
      { color },
      { $inc: { count: 1 }, $set: { updatedAt: new Date() } },
      { upsert: true, new: true }
    );

    res.json(stat);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;