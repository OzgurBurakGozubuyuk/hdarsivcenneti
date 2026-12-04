const mongoose = require('mongoose');

const MediaSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: {
    type: String,
    required: [true, 'Başlık zorunludur'],
    trim: true
  },
  originalTitle: {
    type: String,
    trim: true
  },
  imdbId: {
    type: String,
    trim: true
  },
  type: {
    type: String,
    enum: ['movie', 'series'],
    default: 'movie',
    required: true
  },
  genre: {
    type: [String],
    default: []
  },
  year: {
    type: Number,
    min: 1888,
    max: 2100
  },
  director: {
    type: String,
    trim: true
  },
  runtime: {
    type: String,
    trim: true,
    default: ''
  },
  country: {
    type: String,
    trim: true,
    default: ''
  },
  cast: {
    type: [String],
    default: []
  },
  imdbRating: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  },
  personalRating: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  },
  ratingHistory: {
    type: [
      {
        rating: { type: Number, required: true },
        ratedAt: { type: Date, default: Date.now }
      }
    ],
    default: []
  },
  posterUrl: {
    type: String,
    trim: true,
    default: ''
  },
  backdropUrl: {
    type: String,
    trim: true,
    default: ''
  },
  trailerUrl: {
    type: String,
    trim: true,
    default: ''
  },
  trailerYoutubeId: {
    type: String,
    trim: true,
    default: ''
  },
  summary: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['watched', 'watching', 'plan_to_watch', 'dropped'],
    default: 'plan_to_watch'
  },
  watchedAt: {
    type: Date,
    default: null
  },
  seasons: {
    type: Number,
    default: 1
  },
  episodes: {
    type: Number,
    default: 1
  },
  currentSeason: {
    type: Number,
    default: 1
  },
  currentEpisode: {
    type: Number,
    default: 1
  },
  episodeTrack: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  favorite: {
    type: Boolean,
    default: false
  },
  personalNotes: {
    type: String,
    default: ''
  },
  notesUpdatedAt: {
    type: Date,
    default: null
  },
  privateNote: {
    type: String,
    default: ''
  },
  favoriteQuote: {
    type: String,
    default: '',
    trim: true
  },
  moodTags: {
    type: [String],
    default: []
  },
  watchContext: {
    type: String,
    default: '',
    trim: true
  },
  rewatchCount: {
    type: Number,
    default: 1,
    min: 1
  },
  isPinnedFavorite: {
    type: Boolean,
    default: false
  },
  replies: {
    type: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true, trim: true, maxlength: 500 },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    default: []
  },
  isExternalData: {
    type: Boolean,
    default: false
  },
  // Cached rich enrichment metadata from OMDB / TVMaze
  imdbVotes: { type: String, default: '' },
  metascore: { type: String, default: '' },
  rottenTomatoes: { type: String, default: '' },
  rated: { type: String, default: '' },
  language: { type: String, default: '' },
  writers: { type: String, default: '' },
  awards: { type: String, default: '' },
  boxOffice: { type: String, default: '' },
  tagline: { type: String, default: '' },
  castDetails: {
    type: [
      {
        name: { type: String, default: '' },
        character: { type: String, default: '' },
        photoUrl: { type: String, default: '' }
      }
    ],
    default: []
  },
  enrichedAt: { type: Date, default: null }
}, {
  timestamps: true,
  toJSON: { flattenMaps: true },
  toObject: { flattenMaps: true }
});

module.exports = mongoose.model('Media', MediaSchema);
