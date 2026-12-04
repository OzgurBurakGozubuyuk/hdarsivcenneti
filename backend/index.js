const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const mediaRoutes = require('./routes/mediaRoutes');
const authRoutes = require('./routes/authRoutes');
const messageRoutes = require('./routes/messageRoutes');
const communityRoutes = require('./routes/communityRoutes');
const collectionRoutes = require('./routes/collectionRoutes');
const userRoutes = require('./routes/userRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/deneme';

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Determine static build path (prefer React frontend/dist if built, otherwise public)
const distPath = path.join(__dirname, '..', 'frontend', 'dist');
const publicPath = path.join(__dirname, 'public');
const staticRoot = fs.existsSync(distPath) ? distPath : publicPath;

app.use(express.static(staticRoot));

// API Routes
app.use('/api/media', mediaRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reviews', communityRoutes);
app.use('/api/notifications', notificationRoutes);

// Root fallback to index.html for SPA / client routing
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return next();
  }
  const indexHtml = fs.existsSync(path.join(distPath, 'index.html'))
    ? path.join(distPath, 'index.html')
    : path.join(publicPath, 'index.html');
  res.sendFile(indexHtml);
});

// Connect to MongoDB & Start Server
async function startServer() {
  try {
    console.log(`⏳ MongoDB bağlantısı kuruluyor (${MONGO_URI})...`);
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB veritabanına başarıyla bağlanıldı.');

    // Auto seed demo community users if fewer than 2 users exist
    try {
      const User = require('./models/User');
      const count = await User.countDocuments();
      if (count <= 1) {
        console.log('🌱 Topluluk ve mesajlaşma için örnek kullanıcılar hazırlanıyor...');
        const fetch = global.fetch || require('node-fetch');
        // We can call User.create directly
        const demoUsers = [
          {
            username: 'Mert_Arsiv',
            password: '123',
            avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
          },
          {
            username: 'DiziKurdu_Ayse',
            password: '123',
            avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
          },
        ];
        for (const d of demoUsers) {
          const ex = await User.findOne({ username: d.username });
          if (!ex) {
            await User.create(d);
          }
        }
      }
    } catch (seedErr) {
      // Non-blocking
    }

    app.listen(PORT, () => {
      console.log(`🚀 Sinema & Dizi Arşiv Sunucusu http://localhost:${PORT} üzerinde çalışıyor!`);
    });
  } catch (error) {
    console.error('❌ MongoDB bağlantı hatası:', error.message);
    console.log('⚠️ MongoDB servisinin çalıştığından emin olun (örn: mongod veya MongoDB Compass).');

    // Fallback: Still start server so frontend can display friendly connection reminder
    app.listen(PORT, () => {
      console.log(`🚀 Sunucu http://localhost:${PORT} üzerinde başlatıldı (MongoDB beklemede).`);
    });
  }
}

startServer();
