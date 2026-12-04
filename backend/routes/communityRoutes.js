const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Media = require('../models/Media');
const User = require('../models/User');
const ReviewLike = require('../models/ReviewLike');
const DiscussionComment = require('../models/DiscussionComment');
const Notification = require('../models/Notification');

const WEEKLY_DISCUSSION = {
  topicId: 'weekly_q_1',
  eyebrow: 'HAFTANIN TARTIŞMASI',
  question: 'Son 10 yılın en iyi final sahnesi hangisiydi?',
  subtitle: 'Seni koltuğa çivileyen, jenerik akarken dakikalarca düşündüren o final anını paylaş.',
};

// Optional auth helper: extracts userId if provided, but does not block guests
const getOptionalUserId = (req) => {
  const uid = req.headers['x-user-id'];
  if (uid && mongoose.Types.ObjectId.isValid(uid)) {
    return new mongoose.Types.ObjectId(uid);
  }
  return null;
};

// GET: Top Reviews of the week / all reviews with filters
router.get('/reviews', async (req, res) => {
  try {
    const currentUserId = getOptionalUserId(req);
    const { filter = 'all', sort = 'weekly_top', search = '' } = req.query;

    // Fetch all media items with user & reply authors populated
    const mediaItems = await Media.find()
      .populate('user', '_id username avatarUrl createdAt')
      .populate('replies.user', '_id username avatarUrl')
      .lean();

    // Fetch all likes
    const allLikes = await ReviewLike.find().lean();
    const likesByReview = new Map();
    const myLikedSet = new Set();

    allLikes.forEach((like) => {
      const k = like.reviewKey;
      likesByReview.set(k, (likesByReview.get(k) || 0) + 1);
      if (currentUserId && like.user && like.user.toString() === currentUserId.toString()) {
        myLikedSet.add(k);
      }
    });

    const reviews = [];

    mediaItems.forEach((media) => {
      if (!media.user) return;

      // 1. Movie or Series overall review (personalNotes)
      if (media.personalNotes && media.personalNotes.trim()) {
        const key = `media_${media._id}`;
        const likesCount = likesByReview.get(key) || 0;
        reviews.push({
          reviewKey: key,
          mediaId: media._id,
          mediaType: media.type || 'movie',
          title: media.title,
          originalTitle: media.originalTitle || media.title,
          year: media.year,
          genre: Array.isArray(media.genre) ? media.genre : [],
          posterUrl: media.posterUrl || '',
          director: media.director || '',
          imdbRating: media.imdbRating || 0,
          personalRating: media.personalRating || 0,
          summary: media.summary || '',
          text: media.personalNotes.trim(),
          date: media.updatedAt || media.createdAt || new Date(),
          isEpisode: false,
          episodeLabel: null,
          user: {
            _id: media.user._id,
            username: media.user.username,
            avatarUrl: media.user.avatarUrl,
          },
          likesCount,
          likedByMe: myLikedSet.has(key),
          replies: Array.isArray(media.replies)
            ? media.replies.filter((rp) => rp && rp.user)
            : [],
        });
      }

      // 2. Episode reviews (episodeTrack)
      if (media.episodeTrack) {
        const epEntries =
          media.episodeTrack instanceof Map
            ? Array.from(media.episodeTrack.entries())
            : Object.entries(media.episodeTrack);

        epEntries.forEach(([epKey, epData]) => {
          if (epData && epData.note && epData.note.trim()) {
            const key = `ep_${media._id}_${epKey}`;
            const likesCount = likesByReview.get(key) || 0;

            const match = epKey.match(/S(\d+):E(\d+)/i);
            const seasonNum = match ? match[1] : '1';
            const epNum = match ? match[2] : '1';

            reviews.push({
              reviewKey: key,
              mediaId: media._id,
              mediaType: 'series',
              title: media.title,
              originalTitle: media.originalTitle || media.title,
              year: media.year,
              genre: Array.isArray(media.genre) ? media.genre : [],
              posterUrl: media.posterUrl || '',
              director: media.director || '',
              imdbRating: media.imdbRating || 0,
              personalRating: epData.rating || media.personalRating || 0,
              summary: media.summary || '',
              text: epData.note.trim(),
              date: epData.updatedAt || media.updatedAt || media.createdAt || new Date(),
              isEpisode: true,
              episodeLabel: `Sezon ${seasonNum}, Bölüm ${epNum}`,
              user: {
                _id: media.user._id,
                username: media.user.username,
                avatarUrl: media.user.avatarUrl,
              },
              likesCount,
              likedByMe: myLikedSet.has(key),
            });
          }
        });
      }
    });

    // Filtering
    let filtered = reviews;
    if (filter === 'movie') {
      filtered = filtered.filter((r) => r.mediaType === 'movie');
    } else if (filter === 'series') {
      filtered = filtered.filter((r) => r.mediaType === 'series');
    } else if (filter === 'episodes') {
      filtered = filtered.filter((r) => r.isEpisode);
    }

    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.user.username.toLowerCase().includes(q) ||
          r.text.toLowerCase().includes(q) ||
          r.genre.some((g) => g.toLowerCase().includes(q))
      );
    }

    // Sorting
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    filtered.sort((a, b) => {
      if (sort === 'weekly_top') {
        // Boost reviews from the last week with likes, then overall likes, then date
        const aIsRecent = new Date(a.date).getTime() > oneWeekAgo;
        const bIsRecent = new Date(b.date).getTime() > oneWeekAgo;
        const aScore = (aIsRecent ? 5 : 0) + a.likesCount * 3 + (a.personalRating || 0);
        const bScore = (bIsRecent ? 5 : 0) + b.likesCount * 3 + (b.personalRating || 0);
        if (aScore !== bScore) return bScore - aScore;
        return new Date(b.date) - new Date(a.date);
      } else if (sort === 'most_liked') {
        if (b.likesCount !== a.likesCount) return b.likesCount - a.likesCount;
        return new Date(b.date) - new Date(a.date);
      } else if (sort === 'highest_rating') {
        if ((b.personalRating || 0) !== (a.personalRating || 0)) {
          return (b.personalRating || 0) - (a.personalRating || 0);
        }
        return b.likesCount - a.likesCount;
      } else {
        // 'newest'
        return new Date(b.date) - new Date(a.date);
      }
    });

    res.json({
      success: true,
      count: filtered.length,
      reviews: filtered,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Toggle like on a review
router.post('/like', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ success: false, message: 'Yorum beğenmek için giriş yapmalısınız.' });
    }

    const { reviewKey } = req.body;
    if (!reviewKey) {
      return res.status(400).json({ success: false, message: 'İnceleme anahtarı eksik.' });
    }

    const uId = new mongoose.Types.ObjectId(userId);
    const existing = await ReviewLike.findOne({ reviewKey, user: uId });

    let liked = false;
    if (existing) {
      await ReviewLike.deleteOne({ _id: existing._id });
      liked = false;
    } else {
      await ReviewLike.create({ reviewKey, user: uId });
      liked = true;

      // Create like notification if liking another user's review
      try {
        const match = String(reviewKey).match(/^media_([a-f0-9]{24})$/i);
        if (match) {
          const mediaDoc = await Media.findById(match[1])
            .select('user title posterUrl year type director genre imdbRating summary')
            .lean();
          if (mediaDoc && mediaDoc.user && mediaDoc.user.toString() !== uId.toString()) {
            const liker = await User.findById(uId).select('username').lean();
            await Notification.create({
              type: 'like',
              sender: uId,
              recipient: mediaDoc.user,
              targetId: mediaDoc._id.toString(),
              targetMedia: {
                _id: mediaDoc._id,
                title: mediaDoc.title,
                posterUrl: mediaDoc.posterUrl,
                year: mediaDoc.year,
                type: mediaDoc.type,
                director: mediaDoc.director,
                genre: mediaDoc.genre,
                imdbRating: mediaDoc.imdbRating,
                summary: mediaDoc.summary,
              },
              message: `${liker?.username || 'Bir üye'} "${mediaDoc.title}" incelemeni beğendi.`,
            });
          }
        }
      } catch (e) {}
    }

    const totalLikes = await ReviewLike.countDocuments({ reviewKey });

    res.json({
      success: true,
      liked,
      likesCount: totalLikes,
      message: liked ? 'İnceleme beğenildi.' : 'Beğeni kaldırıldı.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Top Reviewers (Popular community critics leaderboard)
router.get('/reviewers', async (req, res) => {
  try {
    const mediaItems = await Media.find()
      .populate('user', '_id username avatarUrl createdAt')
      .lean();

    const allLikes = await ReviewLike.find().lean();
    const likesByReview = new Map();
    allLikes.forEach((l) => {
      likesByReview.set(l.reviewKey, (likesByReview.get(l.reviewKey) || 0) + 1);
    });

    const userStats = new Map();

    mediaItems.forEach((media) => {
      if (!media.user) return;
      const uid = media.user._id.toString();

      if (!userStats.has(uid)) {
        userStats.set(uid, {
          user: {
            _id: media.user._id,
            username: media.user.username,
            avatarUrl: media.user.avatarUrl,
            createdAt: media.user.createdAt,
          },
          reviewCount: 0,
          totalLikesReceived: 0,
          ratingsSum: 0,
          ratingsCount: 0,
          favoriteGenres: new Map(),
          recentReview: null,
          totalArchiveCount: 0,
        });
      }

      const stats = userStats.get(uid);
      stats.totalArchiveCount += 1;

      // Track genre popularity
      if (Array.isArray(media.genre)) {
        media.genre.forEach((g) => {
          if (g) stats.favoriteGenres.set(g, (stats.favoriteGenres.get(g) || 0) + 1);
        });
      }

      // Check media review
      if (media.personalNotes && media.personalNotes.trim()) {
        const key = `media_${media._id}`;
        const likes = likesByReview.get(key) || 0;
        stats.reviewCount += 1;
        stats.totalLikesReceived += likes;

        if (media.personalRating > 0) {
          stats.ratingsSum += media.personalRating;
          stats.ratingsCount += 1;
        }

        const reviewDate = new Date(media.updatedAt || media.createdAt || Date.now());
        if (!stats.recentReview || reviewDate > new Date(stats.recentReview.date)) {
          stats.recentReview = {
            title: media.title,
            rating: media.personalRating,
            text: media.personalNotes.trim(),
            date: reviewDate,
          };
        }
      }

      // Check episode reviews
      if (media.episodeTrack) {
        const epEntries =
          media.episodeTrack instanceof Map
            ? Array.from(media.episodeTrack.entries())
            : Object.entries(media.episodeTrack);

        epEntries.forEach(([epKey, epData]) => {
          if (epData && epData.note && epData.note.trim()) {
            const key = `ep_${media._id}_${epKey}`;
            const likes = likesByReview.get(key) || 0;
            stats.reviewCount += 1;
            stats.totalLikesReceived += likes;

            if (epData.rating > 0) {
              stats.ratingsSum += epData.rating;
              stats.ratingsCount += 1;
            }

            const reviewDate = new Date(epData.updatedAt || media.updatedAt || media.createdAt || Date.now());
            if (!stats.recentReview || reviewDate > new Date(stats.recentReview.date)) {
              stats.recentReview = {
                title: `${media.title} (${epKey})`,
                rating: epData.rating,
                text: epData.note.trim(),
                date: reviewDate,
              };
            }
          }
        });
      }
    });

    const reviewersList = Array.from(userStats.values()).map((st) => {
      // Find top 2 favorite genres
      const topGenres = Array.from(st.favoriteGenres.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([g]) => g);

      const avgRating = st.ratingsCount > 0 ? (st.ratingsSum / st.ratingsCount).toFixed(1) : '0.0';

      // Assign realistic community badge
      let badge = 'Üye';
      if (st.reviewCount >= 5) badge = 'Kıdemli Eleştirmen 🏆';
      else if (st.totalLikesReceived >= 8) badge = 'Haftanın Popüleri 🔥';
      else if (st.totalArchiveCount >= 10) badge = 'Koleksiyoncu 🎬';
      else badge = 'Film Tutkunu ✍️';

      return {
        ...st,
        avgRating,
        topGenres,
        badge,
        popularityScore: st.totalLikesReceived * 3 + st.reviewCount * 2 + st.totalArchiveCount,
      };
    });

    // Sort by popularity score
    reviewersList.sort((a, b) => b.popularityScore - a.popularityScore);

    res.json({
      success: true,
      count: reviewersList.length,
      reviewers: reviewersList,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Spotlight review (Top featured review of the week)
router.get('/spotlight', async (req, res) => {
  try {
    const currentUserId = getOptionalUserId(req);

    const mediaWithReviews = await Media.find({
      personalNotes: { $exists: true, $ne: '' },
    })
      .populate('user', '_id username avatarUrl')
      .sort({ updatedAt: -1 })
      .lean();

    if (mediaWithReviews.length === 0) {
      return res.json({ success: true, spotlight: null });
    }

    const allLikes = await ReviewLike.find().lean();
    const likesMap = new Map();
    allLikes.forEach((l) => {
      likesMap.set(l.reviewKey, (likesMap.get(l.reviewKey) || 0) + 1);
    });

    let bestReview = null;
    let maxScore = -1;

    mediaWithReviews.forEach((media) => {
      if (!media.user) return;
      const key = `media_${media._id}`;
      const likes = likesMap.get(key) || 0;
      const score = likes * 4 + (media.personalRating || 0) + (media.personalNotes.length > 30 ? 3 : 0);

      if (score > maxScore) {
        maxScore = score;
        bestReview = {
          reviewKey: key,
          mediaId: media._id,
          title: media.title,
          originalTitle: media.originalTitle || media.title,
          posterUrl: media.posterUrl,
          year: media.year,
          type: media.type,
          genre: Array.isArray(media.genre) ? media.genre : [],
          director: media.director || '',
          cast: Array.isArray(media.cast) ? media.cast : [],
          imdbRating: media.imdbRating || 0,
          imdbId: media.imdbId || '',
          summary: media.summary || '',
          trailerUrl: media.trailerUrl || '',
          seasons: media.seasons || 1,
          episodes: media.episodes || 1,
          personalRating: media.personalRating,
          text: media.personalNotes,
          user: media.user,
          likesCount: likes,
          date: media.updatedAt || media.createdAt,
        };
      }
    });

    res.json({
      success: true,
      spotlight: bestReview,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Weekly Discussion topic & comments
router.get('/discussion', async (req, res) => {
  try {
    let comments = await DiscussionComment.find({ topicId: WEEKLY_DISCUSSION.topicId })
      .populate('user', '_id username avatarUrl')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    // Auto-seed 2 starter comments from existing users if discussion is brand new
    if (comments.length === 0) {
      const existingUsers = await User.find().select('_id username').limit(2).lean();
      if (existingUsers.length > 0) {
        const starters = [
          {
            topicId: WEEKLY_DISCUSSION.topicId,
            user: existingUsers[0]._id,
            content:
              'Aftersun (2022) — "Under Pressure" eşliğinde havaalanı koridorundaki o son bakış hâlâ aklımdan çıkmıyor.',
          },
        ];
        if (existingUsers[1]) {
          starters.push({
            topicId: WEEKLY_DISCUSSION.topicId,
            user: existingUsers[1]._id,
            content:
              'Whiplash (2014) finalindeki "Caravan" solosu. Tek bir kelime bile etmeden iki karakterin tüm çatışmasını çözdü.',
          });
        }
        await DiscussionComment.insertMany(starters);
        comments = await DiscussionComment.find({ topicId: WEEKLY_DISCUSSION.topicId })
          .populate('user', '_id username avatarUrl')
          .sort({ createdAt: -1 })
          .limit(50)
          .lean();
      }
    }

    res.json({
      success: true,
      topic: WEEKLY_DISCUSSION,
      comments: comments.filter((c) => c.user),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Add a reply to the weekly discussion
router.post('/discussion', async (req, res) => {
  try {
    const userId = getOptionalUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Yanıt yazmak için oturum açmalısınız.' });
    }

    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Lütfen bir yanıt yazın.' });
    }

    const comment = await DiscussionComment.create({
      topicId: WEEKLY_DISCUSSION.topicId,
      user: userId,
      content: content.trim().slice(0, 500),
    });

    const populated = await DiscussionComment.findById(comment._id)
      .populate('user', '_id username avatarUrl')
      .lean();

    res.status(201).json({
      success: true,
      comment: populated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE: Remove own discussion reply
router.delete('/discussion/:id', async (req, res) => {
  try {
    const userId = getOptionalUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Oturum açmanız gerekmektedir.' });
    }

    const deleted = await DiscussionComment.findOneAndDelete({
      _id: req.params.id,
      user: userId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Yanıt bulunamadı veya silme yetkiniz yok.' });
    }

    res.json({ success: true, message: 'Yanıt silindi.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Community reviews for a specific movie/series (by imdbId or title)
router.get('/title-reviews', async (req, res) => {
  try {
    const currentUserId = getOptionalUserId(req);
    const { title = '', originalTitle = '', imdbId = '' } = req.query;

    const orClauses = [];
    if (imdbId && imdbId.trim()) {
      orClauses.push({ imdbId: imdbId.trim() });
    }
    const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (title && title.trim()) {
      orClauses.push({ title: new RegExp(`^${escapeRx(title.trim())}$`, 'i') });
      orClauses.push({ originalTitle: new RegExp(`^${escapeRx(title.trim())}$`, 'i') });
    }
    if (originalTitle && originalTitle.trim() && originalTitle.trim().toLowerCase() !== title.trim().toLowerCase()) {
      orClauses.push({ title: new RegExp(`^${escapeRx(originalTitle.trim())}$`, 'i') });
      orClauses.push({ originalTitle: new RegExp(`^${escapeRx(originalTitle.trim())}$`, 'i') });
    }

    if (orClauses.length === 0) {
      return res.json({ success: true, reviews: [] });
    }

    const matchingMedia = await Media.find({
      $or: orClauses,
      personalNotes: { $exists: true, $ne: '' },
    })
      .populate('user', '_id username avatarUrl createdAt')
      .populate('replies.user', '_id username avatarUrl')
      .sort({ updatedAt: -1 })
      .lean();

    const reviewKeys = matchingMedia.map((m) => `media_${m._id}`);
    const likes = await ReviewLike.find({ reviewKey: { $in: reviewKeys } }).lean();
    const likesByKey = new Map();
    const myLikedSet = new Set();

    likes.forEach((l) => {
      likesByKey.set(l.reviewKey, (likesByKey.get(l.reviewKey) || 0) + 1);
      if (currentUserId && l.user && l.user.toString() === currentUserId.toString()) {
        myLikedSet.add(l.reviewKey);
      }
    });

    const reviews = matchingMedia
      .filter((m) => m.user && m.personalNotes && m.personalNotes.trim())
      .map((m) => {
        const key = `media_${m._id}`;
        return {
          reviewKey: key,
          mediaId: m._id,
          title: m.title,
          personalRating: m.personalRating || 0,
          text: m.personalNotes.trim(),
          date: m.updatedAt || m.createdAt || new Date(),
          user: {
            _id: m.user._id,
            username: m.user.username,
            avatarUrl: m.user.avatarUrl,
          },
          likesCount: likesByKey.get(key) || 0,
          likedByMe: myLikedSet.has(key),
          replies: Array.isArray(m.replies) ? m.replies.filter((rp) => rp && rp.user) : [],
        };
      });

    res.json({ success: true, reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Publish or update a community review for a specific title directly from Detail Page
router.post('/title-reviews', async (req, res) => {
  try {
    const userId = getOptionalUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'İnceleme yazmak için oturum açmalısınız.' });
    }

    const { mediaData, text, personalRating } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Lütfen inceleme metni girin.' });
    }
    if (!mediaData || !mediaData.title) {
      return res.status(400).json({ success: false, message: 'Yapım bilgisi eksik.' });
    }

    const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let existing = null;
    if (mediaData._id && mongoose.Types.ObjectId.isValid(mediaData._id)) {
      existing = await Media.findOne({ _id: mediaData._id, user: userId });
    }
    if (!existing && mediaData.imdbId) {
      existing = await Media.findOne({ user: userId, imdbId: mediaData.imdbId });
    }
    if (!existing) {
      existing = await Media.findOne({
        user: userId,
        title: new RegExp(`^${escapeRx(mediaData.title.trim())}$`, 'i'),
      });
    }

    let savedMedia;
    if (existing) {
      existing.personalNotes = text.trim();
      if (personalRating !== undefined && Number(personalRating) > 0) {
        existing.personalRating = Number(personalRating);
      }
      savedMedia = await existing.save();
    } else {
      savedMedia = await Media.create({
        user: userId,
        title: mediaData.title,
        originalTitle: mediaData.originalTitle || mediaData.title,
        type: mediaData.type || 'movie',
        genre: Array.isArray(mediaData.genre) ? mediaData.genre : [],
        year: mediaData.year ? Number(mediaData.year) : undefined,
        director: mediaData.director || '',
        runtime: mediaData.runtime || '',
        country: mediaData.country || '',
        cast: Array.isArray(mediaData.cast) ? mediaData.cast : [],
        imdbRating: Number(mediaData.imdbRating) || 0,
        personalRating: Number(personalRating) || 0,
        posterUrl: mediaData.posterUrl || '',
        trailerUrl: mediaData.trailerUrl || '',
        summary: mediaData.summary || '',
        status: 'watched',
        seasons: mediaData.seasons || 1,
        episodes: mediaData.episodes || 1,
        imdbId: mediaData.imdbId || '',
        personalNotes: text.trim(),
      });
    }

    const author = await User.findById(userId).select('_id username avatarUrl').lean();
    const key = `media_${savedMedia._id}`;
    const likesCount = await ReviewLike.countDocuments({ reviewKey: key });

    res.status(201).json({
      success: true,
      media: savedMedia,
      review: {
        reviewKey: key,
        mediaId: savedMedia._id,
        title: savedMedia.title,
        personalRating: savedMedia.personalRating || 0,
        text: savedMedia.personalNotes,
        date: savedMedia.updatedAt || new Date(),
        user: author,
        likesCount,
        likedByMe: false,
        replies: [],
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /:id/reply — Add a reply to a review (mounted under both /api/reviews and /api/community)
router.post('/:id/reply', async (req, res) => {
  try {
    const userId = getOptionalUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Yanıt yazmak için oturum açmalısınız.' });
    }
    const { id } = req.params;
    const { text } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Geçersiz inceleme ID.' });
    }
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Lütfen bir yanıt yazın.' });
    }

    const media = await Media.findById(id);
    if (!media) {
      return res.status(404).json({ success: false, message: 'İnceleme bulunamadı.' });
    }

    if (!Array.isArray(media.replies)) media.replies = [];
    media.replies.push({
      user: userId,
      text: text.trim().slice(0, 500),
      createdAt: new Date(),
    });
    await media.save();

    const populated = await Media.findById(id)
      .populate('replies.user', '_id username avatarUrl')
      .lean();

    const cleanReplies = (populated.replies || []).filter((r) => r && r.user);
    const latestReply = cleanReplies[cleanReplies.length - 1];

    // Send notification to review author if not replying to self
    if (media.user && media.user.toString() !== userId.toString()) {
      try {
        const replier = await User.findById(userId).select('username').lean();
        await Notification.create({
          type: 'reply',
          sender: userId,
          recipient: media.user,
          targetId: media._id.toString(),
          targetMedia: {
            _id: media._id,
            title: media.title,
            posterUrl: media.posterUrl,
            year: media.year,
            type: media.type,
            director: media.director,
            genre: media.genre,
            imdbRating: media.imdbRating,
            summary: media.summary,
          },
          message: `${replier?.username || 'Bir üye'} "${media.title}" incelemene yanıt verdi: "${text.trim().slice(0, 60)}"`,
        });
      } catch (e) {}
    }

    res.status(201).json({
      success: true,
      reply: latestReply,
      replies: cleanReplies,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;

