const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      default: '',
      trim: true,
    },
    // Media recommendation payload (optional)
    mediaRecommendation: {
      mediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media' },
      title: { type: String, required: false },
      originalTitle: { type: String, default: '' },
      type: { type: String, enum: ['movie', 'series'], default: 'movie' },
      year: { type: Number },
      genre: { type: [String], default: [] },
      director: { type: String, default: '' },
      cast: { type: [String], default: [] },
      imdbRating: { type: Number, default: 0 },
      personalRating: { type: Number, default: 0 },
      posterUrl: { type: String, default: '' },
      trailerUrl: { type: String, default: '' },
      summary: { type: String, default: '' },
      status: { type: String, default: 'watched' }, // Sender's watch status
      seasons: { type: Number, default: 1 },
      episodes: { type: Number, default: 1 },
      imdbId: { type: String, default: '' },
      note: { type: String, default: '' }, // Sender's custom recommendation note
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ sender: 1, recipient: 1, createdAt: 1 });
messageSchema.index({ recipient: 1, read: 1 });

module.exports = mongoose.model('Message', messageSchema);

