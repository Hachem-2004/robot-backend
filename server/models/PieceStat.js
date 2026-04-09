const mongoose = require('mongoose');

const pieceStatSchema = new mongoose.Schema({
  color: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('PieceStat', pieceStatSchema);