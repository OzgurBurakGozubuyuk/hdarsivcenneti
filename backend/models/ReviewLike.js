const mongoose = require('mongoose');

const reviewLikeSchema = new mongoose.Schema(
  {
    reviewKey: {
      type: String,
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// A user can like a specific review only once
reviewLikeSchema.index({ reviewKey: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('ReviewLike', reviewLikeSchema);

