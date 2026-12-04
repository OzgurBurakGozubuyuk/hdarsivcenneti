const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Media = require('../models/Media');
const Message = require('../models/Message');

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Kullanıcı adı ve şifre zorunludur.' });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Bu kullanıcı adı zaten alınmış.' });
    }

    // A beautiful UI Avatar generator
    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=random&color=fff&size=128`;

    const user = new User({ username, password, avatarUrl });
    await user.save();

    res.json({
      success: true,
      user: {
        _id: user._id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        yearlyGoal: user.yearlyGoal || 25,
        followers: user.followers || [],
        following: user.following || [],
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Kullanıcı adı ve şifre zorunludur.' });
    }

    const user = await User.findOne({ username, password });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Kullanıcı adı veya şifre hatalı.' });
    }

    res.json({
      success: true,
      user: {
        _id: user._id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        yearlyGoal: user.yearlyGoal || 25,
        followers: user.followers || [],
        following: user.following || [],
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get Me
router.get('/me', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId) return res.status(401).json({ success: false, message: 'Yetkisiz erişim.' });

    const user = await User.findById(userId).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update Profile
router.put('/profile', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId) return res.status(401).json({ success: false, message: 'Yetkisiz erişim.' });

    const { password, avatarUrl, yearlyGoal } = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

    if (password) user.password = password;
    if (avatarUrl) user.avatarUrl = avatarUrl;
    if (yearlyGoal !== undefined) {
      const parsed = parseInt(yearlyGoal, 10);
      if (parsed >= 1 && parsed <= 1000) {
        user.yearlyGoal = parsed;
      }
    }
    await user.save();

    res.json({
      success: true,
      user: {
        _id: user._id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        yearlyGoal: user.yearlyGoal || 25,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH: Update Yearly Watch Goal
router.patch('/yearly-goal', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId) return res.status(401).json({ success: false, message: 'Yetkisiz erişim.' });

    const parsed = parseInt(req.body.yearlyGoal, 10);
    if (!parsed || parsed < 1 || parsed > 1000) {
      return res.status(400).json({ success: false, message: 'Hedef 1 ile 1000 arasında olmalıdır.' });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { yearlyGoal: parsed } },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Helper: Seed demo community users if only 0 or 1 user exists
router.post('/seed-community', async (req, res) => {
  try {
    const ReviewLike = require('../models/ReviewLike');
    const demoUsers = [
      {
        username: 'Mert_Arsiv',
        password: '123',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        items: [
          {
            title: 'Oppenheimer',
            originalTitle: 'Oppenheimer',
            type: 'movie',
            genre: ['Dram', 'Tarih', 'Biyografi'],
            year: 2023,
            director: 'Christopher Nolan',
            imdbRating: 8.9,
            personalRating: 9.8,
            posterUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
            summary: 'J. Robert Oppenheimer ve Manhattan Projesi hikayesi.',
            status: 'watched',
            favorite: true,
            personalNotes: 'Nolan sinemasının doruk noktası. Ses miksajı ve Cillian Murphy\'nin bakışlarındaki varoluşsal sancı unutulmaz. 3 saat su gibi akıp geçti.',
          },
          {
            title: 'Interstellar (Yıldızlararası)',
            originalTitle: 'Interstellar',
            type: 'movie',
            genre: ['Bilim Kurgu', 'Dram', 'Macera'],
            year: 2014,
            director: 'Christopher Nolan',
            imdbRating: 8.7,
            personalRating: 10.0,
            posterUrl: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
            summary: 'İnsanlığın yıldızlar arasında yeni bir yuva arayışı.',
            status: 'watched',
            favorite: true,
            personalNotes: 'Zaman ve sevgi üzerine çekilmiş en dokunaklı bilim kurgu. Hans Zimmer\'ın org temalı müziği her izleyişimde tüylerimi ürpertiyor.',
          },
        ],
      },
      {
        username: 'DiziKurdu_Ayse',
        password: '123',
        avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
        items: [
          {
            title: 'Succession',
            originalTitle: 'Succession',
            type: 'series',
            genre: ['Dram'],
            year: 2018,
            director: 'Jesse Armstrong',
            imdbRating: 8.9,
            personalRating: 9.7,
            posterUrl: 'https://image.tmdb.org/t/p/w500/77iCz0D2mS5iO2xPqVvC3lFsmkQ.jpg',
            summary: 'Medya devi Roy ailesinin acımasız güç ve taht savaşı.',
            status: 'watched',
            favorite: true,
            personalNotes: 'Modern çağın Shakespeare trajedisi. Karakterlerin hiçbiri melek değil ama hepsine ayrı ayrı üzülüyorsunuz. Diyalog yazımı kusursuz.',
          },
          {
            title: 'Dark',
            originalTitle: 'Dark',
            type: 'series',
            genre: ['Bilim Kurgu', 'Gizem', 'Dram'],
            year: 2017,
            director: 'Baran bo Odar',
            imdbRating: 8.7,
            personalRating: 9.5,
            posterUrl: 'https://image.tmdb.org/t/p/w500/apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg',
            summary: 'Winden kasabasında kaybolan çocuklar ve nesiller arası zaman paradoksu.',
            status: 'watched',
            favorite: true,
            personalNotes: 'Dizi bittiğinde not defteriyle şema çiziyordum. Son sezondaki düğümlerin çözülüşü tam bir matematiksel ustalık.',
          },
        ],
      },
      {
        username: 'Kaan_Izler',
        password: '123',
        avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
        items: [
          {
            title: 'Dune: Çöl Gezegeni 2',
            originalTitle: 'Dune: Part Two',
            type: 'movie',
            genre: ['Bilim Kurgu', 'Macera', 'Aksiyon'],
            year: 2024,
            director: 'Denis Villeneuve',
            imdbRating: 8.6,
            personalRating: 9.4,
            posterUrl: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
            summary: 'Paul Atreides\'in intikam ve kehanet arasındaki kader yolculuğu.',
            status: 'watched',
            favorite: true,
            personalNotes: 'Görsel bir şölen. Sinematografi ve ses tasarımı izleyiciyi adeta Arrakis çöllerine hapsediyor. Austin Butler\'ın performansı nefes kesiciydi.',
          },
          {
            title: 'Severance',
            originalTitle: 'Severance',
            type: 'series',
            genre: ['Bilim Kurgu', 'Gerilim', 'Dram'],
            year: 2022,
            director: 'Ben Stiller',
            imdbRating: 8.7,
            personalRating: 9.3,
            posterUrl: 'https://image.tmdb.org/t/p/w500/1X4h40fcB4WWUmIBK0auT4zR2bV.jpg',
            summary: 'İş ve özel hayat anılarını cerrahi müdahaleyle ayıran gizemli şirket.',
            status: 'watching',
            favorite: true,
            personalNotes: '1. sezon finali son yılların en yüksek gerilimli televizyon bölümüydü. Her sahnesi ayrı bir metafor barındırıyor.',
          },
        ],
      },
    ];

    let createdUsers = [];
    const createdMedia = [];

    for (const d of demoUsers) {
      let u = await User.findOne({ username: d.username });
      if (!u) {
        u = new User({ username: d.username, password: d.password, avatarUrl: d.avatarUrl });
        await u.save();
      }
      createdUsers.push(u);

      for (const itemData of d.items) {
        let m = await Media.findOne({ user: u._id, title: itemData.title });
        if (!m) {
          m = await Media.create({ ...itemData, user: u._id });
        }
        createdMedia.push(m);
      }
    }

    // Seed some initial mutual likes on reviews
    try {
      for (const m of createdMedia) {
        const key = `media_${m._id}`;
        // Have other demo users like it
        for (const u of createdUsers) {
          if (u._id.toString() !== m.user.toString()) {
            await ReviewLike.findOneAndUpdate(
              { reviewKey: key, user: u._id },
              { reviewKey: key, user: u._id },
              { upsert: true }
            );
          }
        }
      }
    } catch (likeErr) {}

    res.json({ success: true, message: 'Topluluk kullanıcıları ve incelemeleri hazır.', count: createdUsers.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
