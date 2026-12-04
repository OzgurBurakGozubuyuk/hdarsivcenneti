const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Media = require('../models/Media');
const User = require('../models/User');
const Collection = require('../models/Collection');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

// GET /api/users/search?q=... — Live user search & suggested cinephiles (MUST stay before /:id)
router.get('/search', async (req, res) => {
  try {
    const currentUserId = req.headers['x-user-id'];
    const q = String(req.query.q || '').trim();
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 30);

    let followingSet = new Set();
    if (currentUserId && mongoose.Types.ObjectId.isValid(currentUserId)) {
      const me = await User.findById(currentUserId).select('following').lean();
      followingSet = new Set((me?.following || []).map((id) => id.toString()));
    }

    const filter = {};
    if (currentUserId && mongoose.Types.ObjectId.isValid(currentUserId)) {
      filter._id = { $ne: new mongoose.Types.ObjectId(currentUserId) };
    }
    if (q) {
      filter.username = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }

    const users = await User.find(filter)
      .select('_id username avatarUrl followers createdAt')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const enrichedUsers = await Promise.all(
      users.map(async (u) => {
        const [mediaCount, reviewCount] = await Promise.all([
          Media.countDocuments({ user: u._id }),
          Media.countDocuments({ user: u._id, personalNotes: { $exists: true, $ne: '' } }),
        ]);
        return {
          _id: u._id,
          username: u.username,
          avatarUrl: u.avatarUrl,
          followersCount: (u.followers || []).length,
          mediaCount,
          reviewCount,
          isFollowing: followingSet.has(u._id.toString()),
        };
      })
    );

    // Sort by activity richness when browsing suggestions (empty query)
    if (!q) {
      enrichedUsers.sort((a, b) => (b.mediaCount + b.reviewCount * 2) - (a.mediaCount + a.reviewCount * 2));
    }

    res.json({ success: true, users: enrichedUsers });
  } catch (error) {
    res.status(500).json({ success: false, users: [], message: error.message });
  }
});

// GET /api/users/following-feed — Chronological activity stream + populated followingUsers
router.get('/following-feed', async (req, res) => {
  try {
    const currentUserId = req.headers['x-user-id'];
    if (!currentUserId || !mongoose.Types.ObjectId.isValid(currentUserId)) {
      return res.status(401).json({ success: false, message: 'Oturum açmanız gerekmektedir.' });
    }

    const me = await User.findById(currentUserId)
      .select('following')
      .populate('following', '_id username avatarUrl createdAt')
      .lean();

    const followingUsers = (me?.following || []).filter((u) => u && u._id);
    const followingObjectIds = followingUsers.map((u) => new mongoose.Types.ObjectId(u._id));

    // If not following anyone yet, return suggested users to follow
    if (followingObjectIds.length === 0) {
      const others = await User.find({ _id: { $ne: currentUserId } })
        .select('_id username avatarUrl followers createdAt')
        .limit(8)
        .lean();

      const suggestedUsers = await Promise.all(
        others.map(async (u) => {
          const mediaCount = await Media.countDocuments({ user: u._id });
          const reviewCount = await Media.countDocuments({
            user: u._id,
            personalNotes: { $exists: true, $ne: '' },
          });
          return {
            _id: u._id,
            username: u.username,
            avatarUrl: u.avatarUrl,
            followersCount: (u.followers || []).length,
            mediaCount,
            reviewCount,
          };
        })
      );

      return res.json({
        success: true,
        followingCount: 0,
        followingUsers: [],
        activities: [],
        suggestedUsers,
      });
    }

    const [recentMedia, recentCollections] = await Promise.all([
      Media.find({ user: { $in: followingObjectIds } })
        .populate('user', '_id username avatarUrl')
        .sort({ updatedAt: -1 })
        .limit(25)
        .lean(),
      Collection.find({ user: { $in: followingObjectIds }, isPublic: true })
        .populate('user', '_id username avatarUrl')
        .populate('items', '_id title posterUrl year type')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const activities = [];

    recentMedia.forEach((m) => {
      if (!m.user) return;
      let actionType = 'archived';
      let actionLabel = 'arşivine ekledi';
      if (m.personalNotes && m.personalNotes.trim()) {
        actionType = 'review';
        actionLabel = 'inceleme yazdı';
      } else if (m.status === 'watched') {
        actionType = 'watched';
        actionLabel = m.personalRating > 0 ? `izledi ve ${m.personalRating}/10 puan verdi` : 'izledi';
      } else if (m.status === 'watching') {
        actionType = 'watching';
        actionLabel =
          m.type === 'series' && m.currentSeason && m.currentEpisode
            ? `S${m.currentSeason} B${m.currentEpisode} izledi`
            : 'izlemeye başladı';
      }

      activities.push({
        id: `media_${m._id}`,
        reviewKey: `media_${m._id}`,
        kind: 'media',
        actionType,
        actionLabel,
        date: m.updatedAt || m.createdAt,
        user: m.user,
        media: {
          _id: m._id,
          imdbId: m.imdbId,
          title: m.title,
          originalTitle: m.originalTitle,
          type: m.type,
          year: m.year,
          director: m.director,
          genre: m.genre,
          posterUrl: m.posterUrl,
          imdbRating: m.imdbRating,
          personalRating: m.personalRating,
          summary: m.summary,
          personalNotes: m.personalNotes,
        },
      });
    });

    recentCollections.forEach((c) => {
      if (!c.user) return;
      activities.push({
        id: `col_${c._id}`,
        kind: 'collection',
        actionType: 'collection',
        actionLabel: 'yeni bir koleksiyon oluşturdu',
        date: c.createdAt,
        user: c.user,
        collection: {
          _id: c._id,
          title: c.title,
          description: c.description,
          itemsCount: (c.items || []).length,
          previewPosters: (c.items || []).slice(0, 4).map((i) => i.posterUrl).filter(Boolean),
        },
      });
    });

    activities.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    res.json({
      success: true,
      followingCount: followingUsers.length,
      followingUsers,
      activities: activities.slice(0, 30),
      suggestedUsers: [],
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/users/recommend — Recommend a film/series to another user with a note
router.post('/recommend', async (req, res) => {
  try {
    const currentUserId = req.headers['x-user-id'];
    const { recipientId, media, note = '' } = req.body;

    if (!currentUserId || !mongoose.Types.ObjectId.isValid(currentUserId)) {
      return res.status(401).json({ success: false, message: 'Oturum açmanız gerekmektedir.' });
    }
    if (!recipientId || !mongoose.Types.ObjectId.isValid(recipientId)) {
      return res.status(400).json({ success: false, message: 'Geçersiz alıcı kullanıcı.' });
    }
    if (!media || !media.title) {
      return res.status(400).json({ success: false, message: 'Önerilecek yapım bilgisi eksik.' });
    }

    const [sender, recipient] = await Promise.all([
      User.findById(currentUserId).select('_id username').lean(),
      User.findById(recipientId).select('_id username').lean(),
    ]);
    if (!sender || !recipient) {
      return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });
    }

    const validMediaId =
      media._id && mongoose.Types.ObjectId.isValid(media._id) ? media._id : undefined;

    await Message.create({
      sender: sender._id,
      recipient: recipient._id,
      content: note.trim() || `"${media.title}" yapımını sana önerdi!`,
      mediaRecommendation: {
        mediaId: validMediaId,
        title: media.title,
        originalTitle: media.originalTitle || media.title,
        type: media.type || 'movie',
        year: media.year ? Number(media.year) : undefined,
        genre: Array.isArray(media.genre) ? media.genre : [],
        director: media.director || '',
        imdbRating: Number(media.imdbRating) || 0,
        personalRating: Number(media.personalRating) || 0,
        posterUrl: media.posterUrl || '',
        summary: media.summary || '',
        imdbId: media.imdbId || '',
        note: note.trim(),
      },
      read: false,
    });

    await Notification.create({
      type: 'recommend',
      sender: sender._id,
      recipient: recipient._id,
      targetId: validMediaId ? validMediaId.toString() : media.title,
      targetMedia: {
        _id: validMediaId,
        title: media.title,
        originalTitle: media.originalTitle || media.title,
        type: media.type || 'movie',
        year: media.year,
        director: media.director || '',
        genre: Array.isArray(media.genre) ? media.genre : [],
        posterUrl: media.posterUrl || '',
        imdbRating: media.imdbRating || 0,
        summary: media.summary || '',
      },
      message: note.trim()
        ? `${sender.username} sana "${media.title}" önerdi: "${note.trim().slice(0, 70)}"`
        : `${sender.username} sana "${media.title}" yapımını önerdi!`,
    });

    res.status(201).json({
      success: true,
      message: `"${media.title}" ${recipient.username} adlı kullanıcıya önerildi!`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/users/:id/connections — Populated followers & following lists
router.get('/:id/connections', async (req, res) => {
  try {
    const targetId = req.params.id;
    if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ success: false, message: 'Geçersiz kullanıcı ID.' });
    }

    const target = await User.findById(targetId)
      .select('_id username followers following')
      .populate('followers', '_id username avatarUrl createdAt')
      .populate('following', '_id username avatarUrl createdAt')
      .lean();

    if (!target) {
      return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });
    }

    const followers = (target.followers || []).filter((u) => u && u._id);
    const following = (target.following || []).filter((u) => u && u._id);

    res.json({
      success: true,
      followers,
      following,
      followersCount: followers.length,
      followingCount: following.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/users/:id/follow — Toggle follow / unfollow
router.post('/:id/follow', async (req, res) => {
  try {
    const currentUserId = req.headers['x-user-id'];
    const targetUserId = req.params.id;

    if (!currentUserId || !mongoose.Types.ObjectId.isValid(currentUserId)) {
      return res.status(401).json({ success: false, message: 'Oturum açmanız gerekmektedir.' });
    }
    if (!targetUserId || !mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ success: false, message: 'Geçersiz kullanıcı ID.' });
    }
    if (currentUserId.toString() === targetUserId.toString()) {
      return res.status(400).json({ success: false, message: 'Kendinizi takip edemezsiniz.' });
    }

    const [me, target] = await Promise.all([
      User.findById(currentUserId),
      User.findById(targetUserId),
    ]);

    if (!me || !target) {
      return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });
    }

    const alreadyFollowing = (me.following || []).some(
      (id) => id.toString() === targetUserId.toString()
    );

    if (alreadyFollowing) {
      me.following = (me.following || []).filter((id) => id.toString() !== targetUserId.toString());
      target.followers = (target.followers || []).filter((id) => id.toString() !== currentUserId.toString());
    } else {
      me.following = [...(me.following || []), target._id];
      target.followers = [...(target.followers || []), me._id];

      try {
        await Notification.create({
          type: 'follow',
          sender: me._id,
          recipient: target._id,
          targetId: me._id.toString(),
          message: `${me.username} seni takip etmeye başladı.`,
        });
      } catch (e) {}
    }

    await Promise.all([me.save(), target.save()]);

    res.json({
      success: true,
      isFollowing: !alreadyFollowing,
      followersCount: target.followers.length,
      followingCount: me.following.length,
      following: me.following,
      message: !alreadyFollowing ? `${target.username} takip ediliyor.` : `${target.username} takipten çıkarıldı.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/users/:targetUserId/compatibility
// Computes taste compatibility (0-100) and up to 4 shared favorites (both rated >= 7)
router.get('/:targetUserId/compatibility', async (req, res) => {
  try {
    const currentUserId = req.headers['x-user-id'];
    const { targetUserId } = req.params;

    if (!currentUserId || !mongoose.Types.ObjectId.isValid(currentUserId)) {
      return res.status(401).json({ success: false, message: 'Oturum açmanız gerekmektedir.' });
    }
    if (!targetUserId || !mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ success: false, message: 'Geçersiz kullanıcı ID.' });
    }
    if (currentUserId.toString() === targetUserId.toString()) {
      return res.json({
        success: true,
        isSelf: true,
        commonCount: 0,
        matchScore: 0,
        sharedFavorites: [],
      });
    }

    const [targetUser, myItems, targetItems] = await Promise.all([
      User.findById(targetUserId).select('_id username avatarUrl').lean(),
      Media.find({ user: currentUserId })
        .select('_id title originalTitle imdbId type year director genre posterUrl imdbRating personalRating summary')
        .lean(),
      Media.find({ user: targetUserId })
        .select('_id title originalTitle imdbId type year director genre posterUrl imdbRating personalRating summary')
        .lean(),
    ]);

    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });
    }

    const norm = (s) => String(s || '').toLowerCase().trim();

    // Build lookup maps for target user's items
    const targetByImdb = new Map();
    const targetByTitle = new Map();
    targetItems.forEach((item) => {
      if (item.imdbId) targetByImdb.set(item.imdbId, item);
      if (item.title) targetByTitle.set(norm(item.title), item);
      if (item.originalTitle) targetByTitle.set(norm(item.originalTitle), item);
    });

    const commonPairs = [];
    const matchedTargetIds = new Set();

    myItems.forEach((myItem) => {
      let match = null;
      if (myItem.imdbId && targetByImdb.has(myItem.imdbId)) {
        match = targetByImdb.get(myItem.imdbId);
      } else if (myItem.title && targetByTitle.has(norm(myItem.title))) {
        match = targetByTitle.get(norm(myItem.title));
      } else if (myItem.originalTitle && targetByTitle.has(norm(myItem.originalTitle))) {
        match = targetByTitle.get(norm(myItem.originalTitle));
      }

      if (match && !matchedTargetIds.has(match._id.toString())) {
        matchedTargetIds.add(match._id.toString());
        commonPairs.push({ myItem, targetItem: match });
      }
    });

    const commonCount = commonPairs.length;

    // Shared genre Jaccard similarity (0-100)
    const myGenres = new Set();
    const targetGenres = new Set();
    myItems.forEach((i) => (i.genre || []).forEach((g) => g && myGenres.add(norm(g))));
    targetItems.forEach((i) => (i.genre || []).forEach((g) => g && targetGenres.add(norm(g))));

    let genreIntersection = 0;
    myGenres.forEach((g) => {
      if (targetGenres.has(g)) genreIntersection += 1;
    });
    const genreUnion = new Set([...myGenres, ...targetGenres]).size;
    const genreScore = genreUnion > 0 ? Math.round((genreIntersection / genreUnion) * 100) : 0;

    if (commonCount === 0) {
      return res.json({
        success: true,
        isSelf: false,
        commonCount: 0,
        matchScore: genreScore > 0 ? Math.min(Math.round(genreScore * 0.7), 65) : 0,
        sharedFavorites: [],
        targetUser,
      });
    }

    // Rating proximity on mutually rated common items
    const ratedPairs = commonPairs.filter(
      ({ myItem, targetItem }) => Number(myItem.personalRating) > 0 && Number(targetItem.personalRating) > 0
    );

    let ratingScore = 78; // neutral positive baseline when common items exist without both ratings
    if (ratedPairs.length > 0) {
      const totalDiff = ratedPairs.reduce(
        (acc, { myItem, targetItem }) =>
          acc + Math.abs(Number(myItem.personalRating) - Number(targetItem.personalRating)),
        0
      );
      const avgDiff = totalDiff / ratedPairs.length; // 0 (exact match) to 9 (opposite)
      ratingScore = Math.max(15, Math.min(100, Math.round(100 - avgDiff * 12)));
    }

    const matchScore = Math.max(
      10,
      Math.min(100, Math.round(ratingScore * 0.72 + genreScore * 0.28))
    );

    // Up to 4 shared favorites where BOTH rated >= 7
    const sharedFavorites = commonPairs
      .filter(
        ({ myItem, targetItem }) =>
          Number(myItem.personalRating) >= 7 && Number(targetItem.personalRating) >= 7
      )
      .sort(
        (a, b) =>
          Number(b.myItem.personalRating) +
          Number(b.targetItem.personalRating) -
          (Number(a.myItem.personalRating) + Number(a.targetItem.personalRating))
      )
      .slice(0, 4)
      .map(({ myItem, targetItem }) => ({
        _id: myItem._id,
        title: myItem.title,
        originalTitle: myItem.originalTitle,
        type: myItem.type,
        year: myItem.year,
        director: myItem.director,
        genre: myItem.genre,
        posterUrl: myItem.posterUrl || targetItem.posterUrl || '',
        imdbRating: myItem.imdbRating || targetItem.imdbRating || 0,
        summary: myItem.summary || targetItem.summary || '',
        myRating: Number(myItem.personalRating),
        targetRating: Number(targetItem.personalRating),
      }));

    res.json({
      success: true,
      isSelf: false,
      commonCount,
      matchScore,
      sharedFavorites,
      targetUser,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
