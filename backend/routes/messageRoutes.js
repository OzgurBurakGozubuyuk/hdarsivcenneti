const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Message = require('../models/Message');
const User = require('../models/User');
const Media = require('../models/Media');

// Middleware to ensure user authentication
router.use(async (req, res, next) => {
  const userId = req.headers['x-user-id'];
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(401).json({ success: false, message: 'Oturum açmanız gerekmektedir.' });
  }

  const userExists = await User.findById(userId);
  if (!userExists) {
    return res.status(401).json({ success: false, message: 'Geçersiz kullanıcı kimliği.' });
  }

  req.userId = userId;
  req.currentUser = userExists;
  next();
});

// GET: List all registered users (excluding current user) with last message & unread count
router.get('/users', async (req, res) => {
  try {
    const { search } = req.query;
    const currentId = new mongoose.Types.ObjectId(req.userId);

    const query = { _id: { $ne: currentId } };
    if (search && search.trim()) {
      query.username = { $regex: search.trim(), $options: 'i' };
    }

    const users = await User.find(query).select('_id username avatarUrl createdAt').lean();

    // Enrich each user with media count, unread message count and last message
    const enrichedUsers = await Promise.all(
      users.map(async (u) => {
        const otherId = new mongoose.Types.ObjectId(u._id);

        const mediaCount = await Media.countDocuments({ user: otherId });
        const unreadCount = await Message.countDocuments({
          sender: otherId,
          recipient: currentId,
          read: false,
        });

        const lastMessage = await Message.findOne({
          $or: [
            { sender: currentId, recipient: otherId },
            { sender: otherId, recipient: currentId },
          ],
        })
          .sort({ createdAt: -1 })
          .select('content mediaRecommendation sender createdAt read')
          .lean();

        return {
          ...u,
          mediaCount,
          unreadCount,
          lastMessage,
        };
      })
    );

    // Sort by users with most recent messages first, then alphabetical
    enrichedUsers.sort((a, b) => {
      const timeA = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const timeB = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;
      return a.username.localeCompare(b.username);
    });

    res.json({ success: true, count: enrichedUsers.length, users: enrichedUsers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Total unread messages count for current user
router.get('/unread-count', async (req, res) => {
  try {
    const count = await Message.countDocuments({
      recipient: new mongoose.Types.ObjectId(req.userId),
      read: false,
    });
    res.json({ success: true, unreadCount: count });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Full message thread between current user and another user
router.get('/thread/:otherUserId', async (req, res) => {
  try {
    const otherUserId = req.params.otherUserId;
    if (!mongoose.Types.ObjectId.isValid(otherUserId)) {
      return res.status(400).json({ success: false, message: 'Geçersiz kullanıcı ID.' });
    }

    const currentId = new mongoose.Types.ObjectId(req.userId);
    const targetId = new mongoose.Types.ObjectId(otherUserId);

    const otherUser = await User.findById(targetId).select('_id username avatarUrl createdAt').lean();
    if (!otherUser) {
      return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });
    }

    // Mark unread messages sent by otherUser to currentUser as read
    await Message.updateMany(
      { sender: targetId, recipient: currentId, read: false },
      { $set: { read: true } }
    );

    // Fetch messages sorted chronologically
    const messages = await Message.find({
      $or: [
        { sender: currentId, recipient: targetId },
        { sender: targetId, recipient: currentId },
      ],
    })
      .sort({ createdAt: 1 })
      .populate('sender', '_id username avatarUrl')
      .populate('recipient', '_id username avatarUrl')
      .lean();

    // Check which recommended items already exist in current user's archive
    const userMediaItems = await Media.find({ user: currentId }).select('title imdbId originalTitle').lean();
    const userTitles = new Set(userMediaItems.map((m) => (m.title || '').toLowerCase().trim()));
    const userImdbIds = new Set(userMediaItems.map((m) => m.imdbId).filter(Boolean));

    const enrichedMessages = messages.map((msg) => {
      if (msg.mediaRecommendation && msg.mediaRecommendation.title) {
        const rec = msg.mediaRecommendation;
        const inArchive =
          (rec.imdbId && userImdbIds.has(rec.imdbId)) ||
          userTitles.has((rec.title || '').toLowerCase().trim());
        return {
          ...msg,
          isInMyArchive: !!inArchive,
        };
      }
      return msg;
    });

    res.json({
      success: true,
      otherUser,
      messages: enrichedMessages,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Send a message (with optional media recommendation)
router.post('/', async (req, res) => {
  try {
    const { recipientId, content, mediaRecommendation } = req.body;

    if (!recipientId || !mongoose.Types.ObjectId.isValid(recipientId)) {
      return res.status(400).json({ success: false, message: 'Geçersiz alıcı.' });
    }

    if (recipientId.toString() === req.userId.toString()) {
      return res.status(400).json({ success: false, message: 'Kendinize mesaj gönderemezsiniz.' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ success: false, message: 'Alıcı kullanıcı bulunamadı.' });
    }

    const hasContent = content && content.trim().length > 0;
    const hasMedia = mediaRecommendation && mediaRecommendation.title;

    if (!hasContent && !hasMedia) {
      return res.status(400).json({ success: false, message: 'Lütfen bir mesaj yazın veya öneri seçin.' });
    }

    let parsedMediaRec = null;
    if (hasMedia) {
      parsedMediaRec = {
        mediaId: mediaRecommendation.mediaId || mediaRecommendation._id,
        title: mediaRecommendation.title,
        originalTitle: mediaRecommendation.originalTitle || mediaRecommendation.title,
        type: mediaRecommendation.type || 'movie',
        year: mediaRecommendation.year ? Number(mediaRecommendation.year) : undefined,
        genre: Array.isArray(mediaRecommendation.genre) ? mediaRecommendation.genre : [],
        director: mediaRecommendation.director || '',
        cast: Array.isArray(mediaRecommendation.cast) ? mediaRecommendation.cast : [],
        imdbRating: Number(mediaRecommendation.imdbRating) || 0,
        personalRating: Number(mediaRecommendation.personalRating) || 0,
        posterUrl: mediaRecommendation.posterUrl || '',
        trailerUrl: mediaRecommendation.trailerUrl || '',
        summary: mediaRecommendation.summary || '',
        status: mediaRecommendation.status || 'watched',
        seasons: mediaRecommendation.seasons || 1,
        episodes: mediaRecommendation.episodes || 1,
        imdbId: mediaRecommendation.imdbId || '',
        note: mediaRecommendation.note || '',
      };
    }

    const newMessage = new Message({
      sender: req.userId,
      recipient: recipientId,
      content: hasContent ? content.trim() : '',
      mediaRecommendation: parsedMediaRec,
      read: false,
    });

    await newMessage.save();

    const populated = await Message.findById(newMessage._id)
      .populate('sender', '_id username avatarUrl')
      .populate('recipient', '_id username avatarUrl')
      .lean();

    res.status(201).json({
      success: true,
      message: 'Mesaj iletildi.',
      data: populated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Add a recommended media item to current user's archive
router.post('/recommendation/add-to-archive', async (req, res) => {
  try {
    const { mediaRecommendation } = req.body;
    if (!mediaRecommendation || !mediaRecommendation.title) {
      return res.status(400).json({ success: false, message: 'Öneri bilgisi eksik.' });
    }

    const currentId = new mongoose.Types.ObjectId(req.userId);

    // Check if user already has this media in archive
    let existing = null;
    if (mediaRecommendation.imdbId) {
      existing = await Media.findOne({ user: currentId, imdbId: mediaRecommendation.imdbId });
    }
    if (!existing) {
      const escapedTitle = mediaRecommendation.title.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      existing = await Media.findOne({
        user: currentId,
        title: new RegExp(`^${escapedTitle}$`, 'i'),
      });
    }

    if (existing) {
      return res.json({
        success: true,
        alreadyExists: true,
        media: existing,
        message: `"${existing.title}" zaten arşivinizde mevcut (${existing.status === 'watched' ? 'İzlendi' : 'İzlenecek'}).`,
      });
    }

    // Create new media item for current user
    const newMedia = new Media({
      user: currentId,
      title: mediaRecommendation.title,
      originalTitle: mediaRecommendation.originalTitle || mediaRecommendation.title,
      type: mediaRecommendation.type || 'movie',
      genre: Array.isArray(mediaRecommendation.genre) ? mediaRecommendation.genre : [],
      year: mediaRecommendation.year ? Number(mediaRecommendation.year) : undefined,
      director: mediaRecommendation.director || '',
      cast: Array.isArray(mediaRecommendation.cast) ? mediaRecommendation.cast : [],
      imdbRating: Number(mediaRecommendation.imdbRating) || 0,
      personalRating: 0,
      posterUrl: mediaRecommendation.posterUrl || '',
      backdropUrl: mediaRecommendation.backdropUrl || '',
      trailerUrl: mediaRecommendation.trailerUrl || '',
      summary: mediaRecommendation.summary || '',
      status: 'plan_to_watch',
      seasons: mediaRecommendation.seasons || 1,
      episodes: mediaRecommendation.episodes || 1,
      currentSeason: 1,
      currentEpisode: 1,
      favorite: false,
      personalNotes: mediaRecommendation.note ? `Tavsiye notu: ${mediaRecommendation.note}` : '',
      imdbId: mediaRecommendation.imdbId || '',
      isExternalData: Boolean(mediaRecommendation.isExternalData || mediaRecommendation.imdbId),
    });

    const saved = await newMedia.save();

    res.status(201).json({
      success: true,
      alreadyExists: false,
      media: saved,
      message: `"${saved.title}" izlenecekler listenize eklendi!`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;

