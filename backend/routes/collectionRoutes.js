const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Collection = require('../models/Collection');
const Media = require('../models/Media');
const User = require('../models/User');

// Auth middleware via x-user-id
router.use(async (req, res, next) => {
  const userId = req.headers['x-user-id'];
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(401).json({ success: false, message: 'Oturum açmanız gerekmektedir.' });
  }
  const userExists = await User.findById(userId).select('_id').lean();
  if (!userExists) {
    return res.status(401).json({ success: false, message: 'Geçersiz kullanıcı kimliği.' });
  }
  req.userId = userId;
  next();
});

const POPULATE_FIELDS =
  '_id title originalTitle type year director runtime country genre imdbRating personalRating posterUrl trailerUrl summary status favorite personalNotes privateNote imdbId seasons episodes watchedAt';

// GET: List all collections of current user
router.get('/', async (req, res) => {
  try {
    const collections = await Collection.find({ user: req.userId })
      .populate('items', POPULATE_FIELDS)
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ success: true, collections });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Create a new collection
router.post('/', async (req, res) => {
  try {
    const { title, description = '', isPublic = true, items = [] } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Koleksiyon başlığı zorunludur.' });
    }

    const validItemIds = Array.isArray(items)
      ? items.filter((id) => mongoose.Types.ObjectId.isValid(id))
      : [];

    const created = await Collection.create({
      user: req.userId,
      title: title.trim(),
      description: (description || '').trim(),
      isPublic: Boolean(isPublic),
      items: validItemIds,
    });

    const populated = await Collection.findById(created._id)
      .populate('items', POPULATE_FIELDS)
      .lean();

    res.status(201).json({ success: true, collection: populated, message: 'Koleksiyon oluşturuldu.' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// PUT: Update collection metadata
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Geçersiz koleksiyon ID.' });
    }
    const { title, description, isPublic } = req.body;
    const update = {};
    if (title !== undefined && title.trim()) update.title = title.trim();
    if (description !== undefined) update.description = String(description).trim();
    if (isPublic !== undefined) update.isPublic = Boolean(isPublic);

    const updated = await Collection.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { $set: update },
      { new: true }
    )
      .populate('items', POPULATE_FIELDS)
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Koleksiyon bulunamadı.' });
    }

    res.json({ success: true, collection: updated, message: 'Koleksiyon güncellendi.' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// DELETE: Delete a collection
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Geçersiz koleksiyon ID.' });
    }
    const deleted = await Collection.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Koleksiyon bulunamadı.' });
    }
    res.json({ success: true, message: 'Koleksiyon silindi.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Add a media item to a collection
router.post('/:id/items', async (req, res) => {
  try {
    const { mediaId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(req.params.id) || !mongoose.Types.ObjectId.isValid(mediaId)) {
      return res.status(400).json({ success: false, message: 'Geçersiz ID.' });
    }

    const mediaOwned = await Media.findOne({ _id: mediaId, user: req.userId }).select('_id').lean();
    if (!mediaOwned) {
      return res.status(404).json({ success: false, message: 'Yapım arşivinizde bulunamadı.' });
    }

    const updated = await Collection.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { $addToSet: { items: mediaId } },
      { new: true }
    )
      .populate('items', POPULATE_FIELDS)
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Koleksiyon bulunamadı.' });
    }

    res.json({ success: true, collection: updated, message: 'Yapım koleksiyona eklendi.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE: Remove a media item from a collection
router.delete('/:id/items/:mediaId', async (req, res) => {
  try {
    const { id, mediaId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(mediaId)) {
      return res.status(400).json({ success: false, message: 'Geçersiz ID.' });
    }

    const updated = await Collection.findOneAndUpdate(
      { _id: id, user: req.userId },
      { $pull: { items: mediaId } },
      { new: true }
    )
      .populate('items', POPULATE_FIELDS)
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Koleksiyon bulunamadı.' });
    }

    res.json({ success: true, collection: updated, message: 'Yapım koleksiyondan çıkarıldı.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
