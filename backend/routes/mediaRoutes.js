const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Media = require('../models/Media');
const User = require('../models/User');
const { FILM_ROBOT_MOVIES } = require('../data/filmRobotCatalog');

let defaultUserId = null;
async function getFallbackUserId() {
  if (defaultUserId) return defaultUserId;
  try {
    let user = await User.findOne();
    if (!user) {
      user = new User({ username: 'Admin', password: '123' });
      await user.save();
    }
    defaultUserId = user._id.toString();
    return defaultUserId;
  } catch (e) {
    return null;
  }
}

router.use(async (req, res, next) => {
  // Harici arama ve detay endpoint'leri kullanıcı oturumu gerektirmez
  if (req.path.startsWith('/external-')) {
    return next();
  }
  let userId = req.headers['x-user-id'];
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    userId = await getFallbackUserId();
  }
  if (!userId) {
    return res.status(401).json({ success: false, message: 'Oturum süresi dolmuş, lütfen giriş yapın.' });
  }
  req.userId = userId;
  next();
});

// Initial seed data for popular movies and TV series
const sampleMedia = [
  {
    title: 'Interstellar (Yıldızlararası)',
    originalTitle: 'Interstellar',
    type: 'movie',
    genre: ['Bilim Kurgu', 'Dram', 'Macera'],
    year: 2014,
    director: 'Christopher Nolan',
    cast: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain'],
    imdbRating: 8.7,
    personalRating: 9.5,
    posterUrl: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=zSWdZVtXT7E',
    summary: 'İnsanlığın Dünya üzerindeki süresi son bulurken, bir grup kaşif insanlık tarihinin en önemli görevini üstlenir: İnsanlığın yıldızlar arasında hayatta kalıp kalamayacağını keşfetmek.',
    status: 'watched',
    favorite: true,
    personalNotes: 'Müzikleri (Hans Zimmer) ve görsel efektleri bir başyapıt niteliğinde.'
  },
  {
    title: 'Breaking Bad',
    originalTitle: 'Breaking Bad',
    type: 'series',
    genre: ['Suç', 'Dram', 'Gerilim'],
    year: 2008,
    director: 'Vince Gilligan',
    cast: ['Bryan Cranston', 'Aaron Paul', 'Anna Gunn'],
    imdbRating: 9.5,
    personalRating: 10.0,
    posterUrl: 'https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=HhesaQXLuRY',
    summary: 'Ölümcül akciğer kanseri teşhisi konan bir lise kimya öğretmeni, ailesinin mali geleceğini güvence altına almak için eski bir öğrencisiyle birlikte metamfetamin üretip satmaya başlar.',
    status: 'watched',
    seasons: 5,
    episodes: 62,
    favorite: true,
    personalNotes: 'Dizi tarihinin en kusursuz finallerinden birine sahip efsane.'
  },
  {
    title: 'Inception (Başlangıç)',
    originalTitle: 'Inception',
    type: 'movie',
    genre: ['Aksiyon', 'Bilim Kurgu', 'Macera'],
    year: 2010,
    director: 'Christopher Nolan',
    cast: ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Elliot Page'],
    imdbRating: 8.8,
    personalRating: 9.2,
    posterUrl: 'https://image.tmdb.org/t/p/w500/edv5CZvWj09upOsy2Y6IwDhK8bt.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=YoHD9XEInc0',
    summary: 'Çok yetenekli bir hırsız, insanların rüyalarına girerek bilinçaltındaki sırları çalmakta uzmandır. Ona geçmişteki suçlarını silecek son bir imkansız görev verilir: Bir fikri zihne yerleştirmek (fikir ekimi).',
    status: 'watched',
    favorite: true,
    personalNotes: 'Zihin bükücü senaryo ve mükemmel kurgu.'
  },
  {
    title: 'Dark',
    originalTitle: 'Dark',
    type: 'series',
    genre: ['Bilim Kurgu', 'Gizem', 'Dram'],
    year: 2017,
    director: 'Baran bo Odar',
    cast: ['Louis Hofmann', 'Karoline Eichhorn', 'Lisa Vicari'],
    imdbRating: 8.7,
    personalRating: 9.0,
    posterUrl: 'https://image.tmdb.org/t/p/w500/apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=rrwycJ08PSA',
    summary: 'Almanya’nın Winden kasabasında iki çocuğun kaybolması, dört ailenin geçmişteki sırlarını ve birbirine dolanmış üç nesillik zaman yolculuğu gizemini ortaya çıkarır.',
    status: 'watched',
    seasons: 3,
    episodes: 26,
    favorite: true,
    personalNotes: 'Karakter soyağacı çizdirten inanılmaz bir zaman yolculuğu kurgusu.'
  },
  {
    title: 'Dune: Çöl Gezegeni',
    originalTitle: 'Dune: Part One',
    type: 'movie',
    genre: ['Bilim Kurgu', 'Macera', 'Dram'],
    year: 2021,
    director: 'Denis Villeneuve',
    cast: ['Timothée Chalamet', 'Rebecca Ferguson', 'Zendaya', 'Oscar Isaac'],
    imdbRating: 8.0,
    personalRating: 8.8,
    posterUrl: 'https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=8g18jFHCLXk',
    summary: 'Paul Atreides, evrendeki en değerli kaynağın bulunduğu tehlikeli çöl gezegeni Arrakis’e ailesiyle birlikte gitmek zorunda kalır.',
    status: 'watching',
    favorite: false,
    personalNotes: 'Atmosfer ve sinematografi büyüleyici.'
  },
  {
    title: 'The Last of Us',
    originalTitle: 'The Last of Us',
    type: 'series',
    genre: ['Dram', 'Macera', 'Korku', 'Bilim Kurgu'],
    year: 2023,
    director: 'Craig Mazin, Neil Druckmann',
    cast: ['Pedro Pascal', 'Bella Ramsey', 'Gabriel Luna'],
    imdbRating: 8.7,
    personalRating: 8.9,
    posterUrl: 'https://image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrdxqAt2V7JMrne.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=uLtkt8BonwM',
    summary: 'Kıyamet sonrası bir dünyada hayatta kalmaya çalışan Joel, insanlık için son umut olabilecek 14 yaşındaki Ellie’yi karantina bölgesinden kaçırma görevini üstlenir.',
    status: 'plan_to_watch',
    seasons: 1,
    episodes: 9,
    favorite: false,
    personalNotes: 'Oyununu oynamıştım, dizi uyarlaması merak ediliyor.'
  }
];

// GET: All media items with filtering and search
router.get('/', async (req, res) => {
  try {
    const { type, genre, status, favorite, search, sort } = req.query;
    let query = { user: req.userId };

    if (type && type !== 'all') {
      query.type = type;
    }
    if (genre && genre !== 'all') {
      query.genre = { $in: [new RegExp(`^${genre}$`, 'i')] };
    }
    if (status && status !== 'all') {
      query.status = status;
    }
    if (favorite === 'true') {
      query.favorite = true;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { originalTitle: { $regex: search, $options: 'i' } },
        { director: { $regex: search, $options: 'i' } },
        { summary: { $regex: search, $options: 'i' } }
      ];
    }

    let sortOption = { createdAt: -1 }; // default newest
    if (sort === 'rating_desc') sortOption = { personalRating: -1, imdbRating: -1 };
    if (sort === 'rating_asc') sortOption = { personalRating: 1, imdbRating: 1 };
    if (sort === 'imdb_desc') sortOption = { imdbRating: -1 };
    if (sort === 'year_desc') sortOption = { year: -1 };
    if (sort === 'year_asc') sortOption = { year: 1 };
    if (sort === 'title_asc') sortOption = { title: 1 };

    const items = await Media.find(query).sort(sortOption);
    res.json({ success: true, count: items.length, data: items, media: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Statistics summary
router.get('/stats', async (req, res) => {
  try {
    const userId = req.userId;
    const total = await Media.countDocuments({ user: userId });
    const moviesCount = await Media.countDocuments({ user: userId, type: 'movie' });
    const seriesCount = await Media.countDocuments({ user: userId, type: 'series' });
    const watchedCount = await Media.countDocuments({ user: userId, status: 'watched' });
    const watchingCount = await Media.countDocuments({ user: userId, status: 'watching' });
    const planCount = await Media.countDocuments({ user: userId, status: 'plan_to_watch' });
    const favoriteCount = await Media.countDocuments({ user: userId, favorite: true });

    // Distinct genres
    const allGenres = await Media.distinct('genre', { user: userId });

    // Average ratings
    const avgResult = await Media.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          avgPersonalRating: { $avg: '$personalRating' },
          avgImdbRating: { $avg: '$imdbRating' }
        }
      }
    ]);

    // Calculate total watched episodes & reviews across all series
    const allUserItems = await Media.find({ user: userId });
    let totalWatchedEpisodes = 0;
    let totalReviewsCount = 0;

    allUserItems.forEach(item => {
      if (item.personalNotes && item.personalNotes.trim()) totalReviewsCount++;
      if (item.episodeTrack) {
        for (const ep of item.episodeTrack.values()) {
          if (ep && ep.watched) totalWatchedEpisodes++;
          if (ep && ((ep.note && ep.note.trim()) || ep.rating)) totalReviewsCount++;
        }
      }
    });

    res.json({
      success: true,
      stats: {
        total,
        moviesCount,
        seriesCount,
        watchedCount,
        watchingCount,
        planCount,
        favoriteCount,
        genres: allGenres,
        watchedEpisodesCount: totalWatchedEpisodes,
        reviewsCount: totalReviewsCount,
        movies: moviesCount,
        series: seriesCount,
        watched: watchedCount,
        avgRating: avgResult[0] && avgResult[0].avgPersonalRating ? Number(avgResult[0].avgPersonalRating.toFixed(1)) : 0,
        avgPersonalRating: avgResult[0] && avgResult[0].avgPersonalRating ? Number(avgResult[0].avgPersonalRating.toFixed(1)) : 0,
        avgImdbRating: avgResult[0] && avgResult[0].avgImdbRating ? Number(avgResult[0].avgImdbRating.toFixed(1)) : 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

const OMDB_KEYS = ['trilogy', '4a3b711b', 'thewdb'];

function normalizeTurkishChars(text) {
  if (!text) return '';
  return text
    .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u').replace(/Ü/g, 'U')
    .replace(/ş/g, 's').replace(/Ş/g, 'S')
    .replace(/ı/g, 'i').replace(/İ/g, 'I')
    .replace(/ö/g, 'o').replace(/Ö/g, 'O')
    .replace(/ç/g, 'c').replace(/Ç/g, 'C');
}

async function fetchOmdb(queryParam) {
  for (const key of OMDB_KEYS) {
    try {
      const url = `https://www.omdbapi.com/?${queryParam}&apikey=${key}`;
      const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
      const data = await response.json();
      if (data && data.Response === 'True') {
        return data;
      }
      if (data && data.Error && (data.Error.includes('limit') || data.Error.includes('Invalid API key'))) {
        continue;
      }
      return data;
    } catch (e) {
      // try next key
    }
  }
  return null;
}

// GET: Search external API (OMDB + TVMaze fallback)
router.get('/external-search', async (req, res) => {
  try {
    const { title } = req.query;
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Film veya dizi adı gereklidir.' });
    }

    const trimmed = title.trim();
    let results = [];

    // 1. Try OMDB with user's original query
    let data = await fetchOmdb(`s=${encodeURIComponent(trimmed)}`);

    // 2. If no results and contains Turkish characters, try normalized query on OMDB
    if ((!data || data.Response === 'False') && /[ğĞüÜşŞıİöÖçÇ]/.test(trimmed)) {
      const normalized = normalizeTurkishChars(trimmed);
      data = await fetchOmdb(`s=${encodeURIComponent(normalized)}`);
    }

    if (data && data.Response === 'True' && Array.isArray(data.Search)) {
      results = data.Search.filter(i => i.Type === 'movie' || i.Type === 'series').map(i => ({
        imdbId: i.imdbID,
        title: i.Title,
        year: i.Year,
        type: i.Type,
        posterUrl: i.Poster && i.Poster !== 'N/A' ? i.Poster : ''
      }));
    }

    // 3. If still no results, fallback to TVMaze search (great for Turkish & international series)
    if (results.length === 0) {
      try {
        const tvMazeRes = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(trimmed)}`, {
          signal: AbortSignal.timeout(5000)
        });
        if (tvMazeRes.ok) {
          const tvMazeData = await tvMazeRes.json();
          results = tvMazeData.map(i => ({
            imdbId: i.show.externals && i.show.externals.imdb ? i.show.externals.imdb : `tvm_${i.show.id}`,
            title: i.show.name,
            year: i.show.premiered ? i.show.premiered.substring(0, 4) : '',
            type: 'series',
            posterUrl: i.show.image ? (i.show.image.medium || i.show.image.original) : ''
          }));
        }
      } catch (e) {
        // TVMaze fallback failed silently
      }
    }

    if (results.length === 0) {
      return res.json({ success: false, results: [], message: 'İçerik bulunamadı. Bilgileri aşağıdaki forma elle girebilirsiniz.' });
    }

    res.json({ success: true, data: results, results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Fetch external API details by ID (OMDB or TVMaze)
router.get('/external-details', async (req, res) => {
  // Respond with both `data` and `media` keys for frontend compatibility
  const origJson = res.json.bind(res);
  res.json = (body) => {
    if (body && body.success && body.data && !body.media) {
      body.media = { ...body.data, imdbId: body.data.imdbId || req.query.id };
    }
    return origJson(body);
  };
  try {
    const { id } = req.query;
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID gereklidir.' });
    }

    // Handle TVMaze direct ID (tvm_12345)
    if (id.startsWith('tvm_')) {
      const tvmId = id.replace('tvm_', '');
      const tvRes = await fetch(`https://api.tvmaze.com/shows/${tvmId}?embed[]=cast`);
      if (!tvRes.ok) {
        return res.status(404).json({ success: false, message: 'İçerik detayı bulunamadı.' });
      }
      const show = await tvRes.json();
      const cast = (show._embedded && show._embedded.cast)
        ? show._embedded.cast.slice(0, 5).map(c => c.person.name)
        : [];
      const cleanSummary = (show.summary || '').replace(/<[^>]*>?/gm, '');

      return res.json({
        success: true,
        data: {
          title: show.name,
          originalTitle: show.name,
          type: 'series',
          year: show.premiered ? parseInt(show.premiered.substring(0, 4)) : undefined,
          director: '',
          cast: cast,
          imdbRating: show.rating && show.rating.average ? Number(show.rating.average) : 0,
          posterUrl: show.image ? (show.image.original || show.image.medium) : '',
          summary: cleanSummary,
          genre: show.genres || [],
          seasons: 1,
          episodes: 1
        }
      });
    }

    // Fetch by IMDb ID via OMDB
    const data = await fetchOmdb(`i=${encodeURIComponent(id)}`);

    if (!data || data.Response === 'False') {
      // Fallback: try TVMaze lookup by IMDb ID
      try {
        const tvLookup = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(id)}`);
        if (tvLookup.ok) {
          const show = await tvLookup.json();
          const cleanSummary = (show.summary || '').replace(/<[^>]*>?/gm, '');
          return res.json({
            success: true,
            data: {
              title: show.name,
              originalTitle: show.name,
              type: 'series',
              year: show.premiered ? parseInt(show.premiered.substring(0, 4)) : undefined,
              director: '',
              cast: [],
              imdbRating: show.rating && show.rating.average ? Number(show.rating.average) : 0,
              posterUrl: show.image ? (show.image.original || show.image.medium) : '',
              summary: cleanSummary,
              genre: show.genres || [],
              seasons: 1,
              episodes: 1
            }
          });
        }
      } catch (e) {}

      return res.status(404).json({ success: false, message: 'İçerik detayı bulunamadı.' });
    }

    let seasons = 1;
    if (data.Type === 'series' && data.totalSeasons && !isNaN(data.totalSeasons)) {
      seasons = parseInt(data.totalSeasons);
    }

    const result = {
      title: data.Title,
      originalTitle: data.Title,
      type: data.Type === 'series' ? 'series' : 'movie',
      year: parseInt(data.Year) || undefined,
      director: data.Director !== 'N/A' ? data.Director : '',
      runtime: data.Runtime && data.Runtime !== 'N/A' ? data.Runtime : '',
      country: data.Country && data.Country !== 'N/A' ? data.Country : '',
      cast: data.Actors !== 'N/A' ? data.Actors.split(',').map(s => s.trim()) : [],
      imdbRating: parseFloat(data.imdbRating) || 0,
      posterUrl: data.Poster !== 'N/A' ? data.Poster : '',
      summary: data.Plot !== 'N/A' ? data.Plot : '',
      genre: data.Genre !== 'N/A' ? data.Genre.split(',').map(s => s.trim()) : [],
      seasons: seasons,
      episodes: 1
    };

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Fetch Season Episodes from TVMaze, OMDB or auto-generator
router.get('/external-season', async (req, res) => {
  const imdbId = req.query.id;
  const season = Number(req.query.season) || 1;
  const totalEpCount = Number(req.query.episodes) || 10;

  try {
    let seasonEpisodes = [];

    // Case 1: TVMaze ID (tvm_12345)
    if (imdbId && imdbId.startsWith('tvm_')) {
      const tvmId = imdbId.replace('tvm_', '');
      const episodesRes = await fetch(`https://api.tvmaze.com/shows/${tvmId}/episodes`);
      if (episodesRes.ok) {
        const allEpisodes = await episodesRes.json();
        seasonEpisodes = allEpisodes
          .filter(ep => ep.season === season)
          .map(ep => ({
            Episode: ep.number,
            Title: ep.name || `Bölüm ${ep.number}`
          }));
      }
    } 
    // Case 2: IMDb ID (tt...)
    else if (imdbId && imdbId.startsWith('tt')) {
      // 2a. Try TVMaze lookup by IMDb
      try {
        const lookupRes = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`);
        if (lookupRes.ok) {
          const showData = await lookupRes.json();
          const episodesRes = await fetch(`https://api.tvmaze.com/shows/${showData.id}/episodes`);
          if (episodesRes.ok) {
            const allEpisodes = await episodesRes.json();
            seasonEpisodes = allEpisodes
              .filter(ep => ep.season === season)
              .map(ep => ({
                Episode: ep.number,
                Title: ep.name || `Bölüm ${ep.number}`
              }));
          }
        }
      } catch (e) {}

      // 2b. Fallback to OMDB Season query if TVMaze had no episodes
      if (seasonEpisodes.length === 0) {
        try {
          const omdbData = await fetchOmdb(`i=${encodeURIComponent(imdbId)}&Season=${season}`);
          if (omdbData && omdbData.Response === 'True' && Array.isArray(omdbData.Episodes)) {
            seasonEpisodes = omdbData.Episodes.map(ep => ({
              Episode: Number(ep.Episode) || ep.Episode,
              Title: ep.Title || `Bölüm ${ep.Episode}`
            }));
          }
        } catch (e) {}
      }
    }

    // Case 3: If still no episodes (or custom/manual series), generate episodes list
    if (seasonEpisodes.length === 0) {
      const epCount = totalEpCount > 0 ? Math.min(totalEpCount, 50) : 10;
      seasonEpisodes = Array.from({ length: epCount }, (_, i) => ({
        Episode: i + 1,
        Title: `${i + 1}. Bölüm`
      }));
    }

    res.json({ success: true, data: seasonEpisodes });
  } catch (error) {
    // Graceful fallback: return generated list instead of error
    const epCount = totalEpCount > 0 ? Math.min(totalEpCount, 50) : 10;
    const fallbackEpisodes = Array.from({ length: epCount }, (_, i) => ({
      Episode: i + 1,
      Title: `${i + 1}. Bölüm`
    }));
    res.json({ success: true, data: fallbackEpisodes });
  }
});

// Helper: extract 11-char YouTube videoId from a URL
function extractYoutubeId(url) {
  if (!url) return '';
  const match = String(url).match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=)|youtube-nocookie\.com\/embed\/)([\w-]{11})/
  );
  return match ? match[1] : '';
}

// Helper: find official YouTube trailer ID safely via lightweight YouTube search
async function searchYoutubeTrailerId(title, year = '', type = 'movie') {
  if (!title) return '';
  try {
    const kindWord = type === 'series' ? 'series official trailer' : 'official trailer';
    const q = `${title} ${year || ''} ${kindWord}`.replace(/\s+/g, ' ').trim();
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return '';
    const html = await res.text();
    const match = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
    return match ? match[1] : '';
  } catch {
    return '';
  }
}

// Helper: fetch actor portrait photo via TVMaze People Search (keyless, fast)
async function lookupActorPhotoViaTVMaze(actorName) {
  if (!actorName) return '';
  try {
    const r = await fetch(
      `https://api.tvmaze.com/search/people?q=${encodeURIComponent(actorName.trim())}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!r.ok) return '';
    const list = await r.json();
    if (!Array.isArray(list) || list.length === 0) return '';
    const targetLower = actorName.trim().toLowerCase();
    const exact = list.find(
      (x) => x.person && x.person.name && x.person.name.toLowerCase() === targetLower && x.person.image
    );
    const withImage = exact || list.find((x) => x.person && x.person.image);
    return withImage?.person?.image?.medium || withImage?.person?.image?.original || '';
  } catch {
    return '';
  }
}

// GET: Auto-enrich movie/series metadata from OMDB (plot=full) & TVMaze (cast portraits) and cache in MongoDB
router.get('/enrich', async (req, res) => {
  try {
    const { id = '', title = '', originalTitle = '', imdbId = '', type = 'movie' } = req.query;

    let doc = null;
    if (id && mongoose.Types.ObjectId.isValid(id)) {
      doc = await Media.findOne({ _id: id, user: req.userId });
      const cachedCast = Array.isArray(doc?.castDetails) ? doc.castDetails : [];
      const hasCachedPhotos = cachedCast.some((c) => c && c.photoUrl);
      const hasTrailerId = Boolean(doc?.trailerYoutubeId || extractYoutubeId(doc?.trailerUrl));
      // Only return cache early if enriched, actor photos populated AND trailerYoutubeId cached
      if (doc && doc.enrichedAt && hasCachedPhotos && cachedCast.length > 3 && hasTrailerId) {
        if (!doc.trailerYoutubeId && doc.trailerUrl) {
          doc.trailerYoutubeId = extractYoutubeId(doc.trailerUrl);
          await doc.save();
        }
        return res.json({ success: true, cached: true, enriched: doc, media: doc });
      }
    }

    const searchTitle = (originalTitle || title || doc?.originalTitle || doc?.title || '').trim();
    const searchImdb = (imdbId || doc?.imdbId || '').trim();
    const mediaType = type || doc?.type || 'movie';

    const enriched = {};

    // 1. OMDB Full Metadata Fetch (plot=full)
    let omdb = null;
    if (searchImdb && searchImdb.startsWith('tt')) {
      omdb = await fetchOmdb(`i=${encodeURIComponent(searchImdb)}&plot=full`);
    }
    if ((!omdb || omdb.Response === 'False') && searchTitle) {
      omdb = await fetchOmdb(`t=${encodeURIComponent(searchTitle)}&plot=full`);
      if ((!omdb || omdb.Response === 'False') && /[ğĞüÜşŞıİöÖçÇ]/.test(searchTitle)) {
        omdb = await fetchOmdb(`t=${encodeURIComponent(normalizeTurkishChars(searchTitle))}&plot=full`);
      }
    }

    const cleanVal = (v) => (v && v !== 'N/A' ? String(v).trim() : '');

    if (omdb && omdb.Response === 'True') {
      if (cleanVal(omdb.Plot)) enriched.summary = cleanVal(omdb.Plot);
      if (cleanVal(omdb.Runtime)) enriched.runtime = cleanVal(omdb.Runtime);
      if (cleanVal(omdb.Country)) enriched.country = cleanVal(omdb.Country);
      if (cleanVal(omdb.Language)) enriched.language = cleanVal(omdb.Language);
      if (cleanVal(omdb.Rated)) enriched.rated = cleanVal(omdb.Rated);
      if (cleanVal(omdb.Director)) enriched.director = cleanVal(omdb.Director);
      if (cleanVal(omdb.Writer)) enriched.writers = cleanVal(omdb.Writer);
      if (cleanVal(omdb.Awards)) enriched.awards = cleanVal(omdb.Awards);
      if (cleanVal(omdb.BoxOffice)) enriched.boxOffice = cleanVal(omdb.BoxOffice);
      if (cleanVal(omdb.imdbRating) && !isNaN(parseFloat(omdb.imdbRating))) {
        enriched.imdbRating = parseFloat(omdb.imdbRating);
      }
      if (cleanVal(omdb.imdbVotes)) enriched.imdbVotes = cleanVal(omdb.imdbVotes);
      if (cleanVal(omdb.Metascore)) enriched.metascore = cleanVal(omdb.Metascore);
      if (cleanVal(omdb.imdbID)) enriched.imdbId = cleanVal(omdb.imdbID);

      if (Array.isArray(omdb.Ratings)) {
        const rt = omdb.Ratings.find((r) => r.Source && r.Source.toLowerCase().includes('rotten'));
        if (rt && cleanVal(rt.Value)) enriched.rottenTomatoes = cleanVal(rt.Value);
      }

      if (cleanVal(omdb.Actors)) {
        const actorList = cleanVal(omdb.Actors).split(',').map((a) => a.trim()).filter(Boolean);
        enriched.cast = actorList;
        enriched.castDetails = actorList.slice(0, 12).map((name) => ({
          name,
          character: '',
          photoUrl: '',
        }));
      }
    }

    // 2. TVMaze Enrichment (Actor portraits + character names for series)
    if (mediaType === 'series' || searchImdb.startsWith('tvm_')) {
      try {
        let show = null;
        if (searchImdb.startsWith('tvm_')) {
          const r = await fetch(`https://api.tvmaze.com/shows/${searchImdb.replace('tvm_', '')}?embed[]=cast`, {
            signal: AbortSignal.timeout(5000),
          });
          if (r.ok) show = await r.json();
        } else if ((enriched.imdbId || searchImdb).startsWith('tt')) {
          const lookup = await fetch(
            `https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(enriched.imdbId || searchImdb)}`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (lookup.ok) {
            const baseShow = await lookup.json();
            const full = await fetch(`https://api.tvmaze.com/shows/${baseShow.id}?embed[]=cast`, {
              signal: AbortSignal.timeout(5000),
            });
            if (full.ok) show = await full.json();
          }
        }
        if (!show && searchTitle) {
          const r = await fetch(
            `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(searchTitle)}&embed[]=cast`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (r.ok) show = await r.json();
        }

        if (show) {
          if (!enriched.summary && show.summary) {
            enriched.summary = show.summary.replace(/<[^>]*>?/gm, '').trim();
          }
          if (!enriched.language && show.language) enriched.language = show.language;
          if (!enriched.runtime && show.averageRuntime) enriched.runtime = `${show.averageRuntime} dk`;
          if (!enriched.country && show.network?.country?.name) {
            enriched.country = show.network.country.name;
          }
          if (show._embedded && Array.isArray(show._embedded.cast) && show._embedded.cast.length > 0) {
            enriched.castDetails = show._embedded.cast.slice(0, 12).map((c) => ({
              name: c.person?.name || '',
              character: c.character?.name || '',
              photoUrl: c.person?.image?.medium || c.person?.image?.original || '',
            })).filter((c) => c.name);
            enriched.cast = enriched.castDetails.map((c) => c.name);
          }
        }
      } catch (e) {}
    }

    // 2b. Optional TMDB Credits if TMDB_API_KEY is configured in environment
    const tmdbKey = process.env.TMDB_API_KEY || '';
    if (tmdbKey && (!enriched.castDetails || !enriched.castDetails.some((c) => c.photoUrl))) {
      try {
        const imdbLookup = enriched.imdbId || searchImdb;
        let tmdbId = null;
        let tmdbKind = mediaType === 'series' ? 'tv' : 'movie';
        if (imdbLookup && imdbLookup.startsWith('tt')) {
          const fRes = await fetch(
            `https://api.themoviedb.org/3/find/${encodeURIComponent(imdbLookup)}?api_key=${tmdbKey}&external_source=imdb_id`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (fRes.ok) {
            const fData = await fRes.json();
            if (fData.movie_results?.[0]) {
              tmdbId = fData.movie_results[0].id;
              tmdbKind = 'movie';
            } else if (fData.tv_results?.[0]) {
              tmdbId = fData.tv_results[0].id;
              tmdbKind = 'tv';
            }
          }
        }
        if (tmdbId) {
          const cRes = await fetch(
            `https://api.themoviedb.org/3/${tmdbKind}/${tmdbId}/credits?api_key=${tmdbKey}`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (cRes.ok) {
            const cData = await cRes.json();
            if (Array.isArray(cData.cast) && cData.cast.length > 0) {
              enriched.castDetails = cData.cast.slice(0, 12).map((c) => ({
                name: c.name || '',
                character: c.character || '',
                photoUrl: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : '',
              })).filter((c) => c.name);
              enriched.cast = enriched.castDetails.map((c) => c.name);
            }
          }
        }
      } catch (e) {}
    }

    // 2b-bis. Direct TMDB ID enrichment (for items opened from Film Robotu with tmdb_movie_ID / tmdb_tv_ID)
    const tmdbPrefixMatch = String(searchImdb || '').match(/^tmdb_(movie|tv)_(\d+)$/);
    if (tmdbPrefixMatch && (process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY)) {
      try {
        const tKind = tmdbPrefixMatch[1];
        const tId = tmdbPrefixMatch[2];
        const tRes = await fetch(
          buildTmdbUrl(`/${tKind}/${tId}`, {
            language: 'tr-TR',
            append_to_response: 'credits,videos,external_ids',
          }),
          getTmdbFetchOptions()
        );
        if (tRes.ok) {
          const td = await tRes.json();
          if (td.overview && (!enriched.summary || td.overview.length > enriched.summary.length)) {
            enriched.summary = td.overview;
          }
          if (td.tagline) enriched.tagline = td.tagline;
          if (td.runtime) enriched.runtime = `${td.runtime} dk`;
          else if (Array.isArray(td.episode_run_time) && td.episode_run_time[0]) {
            enriched.runtime = `${td.episode_run_time[0]} dk`;
          }
          if (td.external_ids?.imdb_id) enriched.imdbId = td.external_ids.imdb_id;
          if (Array.isArray(td.production_countries) && td.production_countries.length > 0 && !enriched.country) {
            enriched.country = td.production_countries.map((c) => c.name).slice(0, 2).join(', ');
          }
          if (td.original_language && !enriched.language) {
            enriched.language = td.original_language.toUpperCase();
          }
          if (td.backdrop_path) {
            enriched.backdropUrl = `https://image.tmdb.org/t/p/w1280${td.backdrop_path}`;
          }
          if (td.poster_path && !enriched.posterUrl) {
            enriched.posterUrl = `https://image.tmdb.org/t/p/w500${td.poster_path}`;
          }
          if (td.credits?.crew && !enriched.director) {
            const dir = td.credits.crew.find((c) => c.job === 'Director');
            if (dir?.name) enriched.director = dir.name;
          }
          if (!enriched.director && Array.isArray(td.created_by) && td.created_by.length > 0) {
            enriched.director = td.created_by.map((c) => c.name).join(', ');
          }
          if (Array.isArray(td.credits?.cast) && td.credits.cast.length > 0) {
            enriched.castDetails = td.credits.cast.slice(0, 12).map((c) => ({
              name: c.name || '',
              character: c.character || '',
              photoUrl: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : '',
            })).filter((c) => c.name);
            enriched.cast = enriched.castDetails.map((c) => c.name);
          }
          if (Array.isArray(td.videos?.results) && td.videos.results.length > 0) {
            const ytVids = td.videos.results.filter((v) => v.site === 'YouTube' && v.key);
            const best =
              ytVids.find((v) => v.type === 'Trailer' && v.official) ||
              ytVids.find((v) => v.type === 'Trailer') ||
              ytVids[0];
            if (best?.key) enriched.trailerYoutubeId = best.key;
          }
        }
      } catch (e) {}
    }

    // 2c. For movies (or any cast entries still missing portrait photos), fetch real portraits via TVMaze People API
    const baseCastList =
      Array.isArray(enriched.castDetails) && enriched.castDetails.length > 0
        ? enriched.castDetails
        : Array.isArray(doc?.cast) && doc.cast.length > 0
        ? doc.cast.slice(0, 12).map((name) => ({ name, character: '', photoUrl: '' }))
        : [];

    if (baseCastList.length > 0 && baseCastList.some((c) => !c.photoUrl)) {
      const hydrated = await Promise.all(
        baseCastList.slice(0, 12).map(async (actor) => {
          if (actor.photoUrl) return actor;
          const photoUrl = await lookupActorPhotoViaTVMaze(actor.name);
          return { ...actor, photoUrl };
        })
      );
      enriched.castDetails = hydrated;
    }

    // 2d. Resolve YouTube Trailer ID (existing trailerUrl -> TMDB videos -> lightweight YouTube search)
    let resolvedYtId =
      doc?.trailerYoutubeId ||
      extractYoutubeId(doc?.trailerUrl || '') ||
      '';

    if (!resolvedYtId && tmdbKey) {
      try {
        const imdbLookup = enriched.imdbId || searchImdb;
        let tmdbId = null;
        let tmdbKind = mediaType === 'series' ? 'tv' : 'movie';
        if (imdbLookup && imdbLookup.startsWith('tt')) {
          const fRes = await fetch(
            `https://api.themoviedb.org/3/find/${encodeURIComponent(imdbLookup)}?api_key=${tmdbKey}&external_source=imdb_id`,
            { signal: AbortSignal.timeout(4500) }
          );
          if (fRes.ok) {
            const fData = await fRes.json();
            if (fData.movie_results?.[0]) {
              tmdbId = fData.movie_results[0].id;
              tmdbKind = 'movie';
            } else if (fData.tv_results?.[0]) {
              tmdbId = fData.tv_results[0].id;
              tmdbKind = 'tv';
            }
          }
        }
        if (tmdbId) {
          const vRes = await fetch(
            `https://api.themoviedb.org/3/${tmdbKind}/${tmdbId}/videos?api_key=${tmdbKey}`,
            { signal: AbortSignal.timeout(4500) }
          );
          if (vRes.ok) {
            const vData = await vRes.json();
            const ytVideos = (vData.results || []).filter((v) => v.site === 'YouTube' && v.key);
            const officialTrailer =
              ytVideos.find((v) => v.type === 'Trailer' && v.official) ||
              ytVideos.find((v) => v.type === 'Trailer') ||
              ytVideos[0];
            if (officialTrailer?.key) resolvedYtId = officialTrailer.key;
          }
        }
      } catch (e) {}
    }

    if (!resolvedYtId && searchTitle) {
      const yearVal = doc?.year || (omdb?.Year ? String(omdb.Year).slice(0, 4) : '');
      resolvedYtId = await searchYoutubeTrailerId(searchTitle, yearVal, mediaType);
    }

    if (resolvedYtId) {
      enriched.trailerYoutubeId = resolvedYtId;
    }

    // 3. Cache into MongoDB if this item is in the user's archive
    if (doc) {
      if (enriched.summary && (!doc.summary || enriched.summary.length > doc.summary.length)) {
        doc.summary = enriched.summary;
      }
      if (enriched.runtime && !doc.runtime) doc.runtime = enriched.runtime;
      if (enriched.country && !doc.country) doc.country = enriched.country;
      if (enriched.language) doc.language = enriched.language;
      if (enriched.rated) doc.rated = enriched.rated;
      if (enriched.director && !doc.director) doc.director = enriched.director;
      if (enriched.writers) doc.writers = enriched.writers;
      if (enriched.awards) doc.awards = enriched.awards;
      if (enriched.boxOffice) doc.boxOffice = enriched.boxOffice;
      if (enriched.imdbRating && !doc.imdbRating) doc.imdbRating = enriched.imdbRating;
      if (enriched.imdbVotes) doc.imdbVotes = enriched.imdbVotes;
      if (enriched.metascore) doc.metascore = enriched.metascore;
      if (enriched.rottenTomatoes) doc.rottenTomatoes = enriched.rottenTomatoes;
      if (enriched.imdbId && !doc.imdbId) doc.imdbId = enriched.imdbId;
      if (enriched.castDetails && enriched.castDetails.length > 0) {
        doc.castDetails = enriched.castDetails;
        if (!doc.cast || doc.cast.length === 0) doc.cast = enriched.cast;
      }
      if (enriched.trailerYoutubeId) {
        doc.trailerYoutubeId = enriched.trailerYoutubeId;
      }
      if (enriched.posterUrl && !doc.posterUrl) {
        doc.posterUrl = enriched.posterUrl;
      }
      if (enriched.backdropUrl && !doc.backdropUrl) {
        doc.backdropUrl = enriched.backdropUrl;
      }
      doc.enrichedAt = new Date();
      await doc.save();
      return res.json({ success: true, cached: false, enriched: doc, media: doc });
    }

    res.json({ success: true, cached: false, enriched });
  } catch (error) {
    res.json({ success: false, enriched: {}, message: error.message });
  }
});

// ===================================================
// ARTWORK AUTO-REPAIR + DYNAMIC DISCOVER + SIMILAR API
// ===================================================
const DISCOVER_CACHE_TTL_MS = 30 * 60 * 1000;
const discoverCache = {
  movies: [],
  moviesFetchedAt: 0,
  series: [],
  seriesFetchedAt: 0,
  fullSeries: [],
  fullSeriesFetchedAt: 0,
};
// Permanent per-process OMDb metadata/poster cache keyed by imdbId
const omdbHydrationCache = new Map();

async function hydrateMoviePageFromOmdb(items, localLookupByImdb, localLookupByTitle) {
  return Promise.all(
    items.map(async (item) => {
      const normKey = normalizeTitleKey(item.title);
      const localMatch =
        (item.imdbId && localLookupByImdb.get(item.imdbId)) ||
        localLookupByTitle.get(normKey);

      // 1. Check in-memory OMDb cache first (0ms)
      if (item.imdbId && omdbHydrationCache.has(item.imdbId)) {
        const cached = omdbHydrationCache.get(item.imdbId);
        return {
          ...item,
          posterUrl: cached.posterUrl || item.posterUrl || localMatch?.posterUrl || '',
          backdropUrl: cached.backdropUrl || item.backdropUrl || localMatch?.backdropUrl || cached.posterUrl || localMatch?.posterUrl || '',
          summary: cached.summary || item.summary || localMatch?.summary || '',
          runtime: cached.runtime || item.runtime || localMatch?.runtime || '',
          country: cached.country || item.country || localMatch?.country || '',
        };
      }

      // 2. If already has a valid poster (e.g. from local DB or TMDB), use it immediately
      if (isValidImageUrl(item.posterUrl)) {
        return item;
      }
      if (localMatch && isValidImageUrl(localMatch.posterUrl)) {
        return {
          ...item,
          posterUrl: localMatch.posterUrl,
          backdropUrl: localMatch.backdropUrl || localMatch.posterUrl,
          summary: item.summary || localMatch.summary || '',
          runtime: item.runtime || localMatch.runtime || '',
          country: item.country || localMatch.country || '',
        };
      }

      // 3. Hydrate single item from OMDb (only for the 15-20 items on this page)
      if (item.imdbId && item.imdbId.startsWith('tt')) {
        try {
          const data = await fetchOmdb(`i=${encodeURIComponent(item.imdbId)}`);
          if (data && data.Response === 'True') {
            const poster =
              data.Poster && data.Poster !== 'N/A' ? upgradeOmdbPoster(data.Poster) : '';
            const hydrated = {
              posterUrl: poster,
              backdropUrl: poster,
              summary: data.Plot && data.Plot !== 'N/A' ? data.Plot : '',
              runtime: data.Runtime && data.Runtime !== 'N/A' ? data.Runtime : '',
              country: data.Country && data.Country !== 'N/A' ? data.Country : '',
              imdbRating: parseFloat(data.imdbRating) || item.imdbRating,
            };
            if (poster) {
              omdbHydrationCache.set(item.imdbId, hydrated);
            }
            return { ...item, ...hydrated };
          }
        } catch {}
      }

      return item;
    })
  );
}

async function loadFullTvMazeSeriesPool() {
  if (
    discoverCache.fullSeries.length >= 200 &&
    Date.now() - discoverCache.fullSeriesFetchedAt < DISCOVER_CACHE_TTL_MS
  ) {
    return discoverCache.fullSeries;
  }

  // Fetch 5 pages from keyless TVMaze API (~1,200 real TV series with verified posters)
  const pages = [0, 1, 2, 3, 4];
  const pageResults = await Promise.all(
    pages.map(async (p) => {
      try {
        const r = await fetch(`https://api.tvmaze.com/shows?page=${p}`, {
          signal: AbortSignal.timeout(7000),
        });
        if (!r.ok) return [];
        return await r.json();
      } catch {
        return [];
      }
    })
  );

  const collected = [];
  const seen = new Set();
  pageResults.flat().forEach((show) => {
    if (!show || !show.name || !show.image?.original) return;
    const imdbId = show.externals?.imdb || `tvm_${show.id}`;
    if (seen.has(imdbId)) return;
    seen.add(imdbId);
    const rating = show.rating?.average ? Number(show.rating.average.toFixed(1)) : 0;
    const cleanSummary = (show.summary || '').replace(/<[^>]*>?/gm, '').trim();
    collected.push({
      imdbId,
      title: show.name,
      originalTitle: show.name,
      type: 'series',
      year: show.premiered ? parseInt(show.premiered.slice(0, 4), 10) : undefined,
      imdbRating: rating,
      posterUrl: show.image.original || show.image.medium,
      backdropUrl: show.image.original || show.image.medium,
      summary: cleanSummary,
      genre: Array.isArray(show.genres) ? show.genres : [],
      runtime: show.averageRuntime ? `${show.averageRuntime} dk` : '',
      country: show.network?.country?.name || show.webChannel?.country?.name || '',
      language: show.language || 'English',
      popularity: Number(show.weight) || 50,
      votesCount: Number(show.weight) ? Number(show.weight) * 1500 : 12000,
      isExternalData: true,
    });
  });

  if (collected.length > 0) {
    discoverCache.fullSeries = collected;
    discoverCache.fullSeriesFetchedAt = Date.now();
  }
  return discoverCache.fullSeries;
}

// Diverse curated IMDb ID pool for live OMDb discovery & Film Robotu (fetched live, cached 15m)
const DISCOVER_MOVIE_IMDB_IDS = [
  'tt15398776', // Oppenheimer (2023) - en
  'tt15239678', // Dune: Part Two (2024) - en
  'tt0816692',  // Interstellar (2014) - en
  'tt6751668',  // Parasite (2019) - ko
  'tt1856101',  // Blade Runner 2049 (2017) - en
  'tt0114369',  // Se7en (1995) - en
  'tt1375666',  // Inception (2010) - en
  'tt14230458', // Poor Things (2023) - en
  'tt17009710', // Anatomy of a Fall (2023) - fr
  'tt6710474',  // Everything Everywhere All at Once (2022) - en
  'tt13238346', // Past Lives (2023) - ko/en
  'tt14849194', // The Holdovers (2023) - en
  'tt0364569',  // Oldboy (2003) - ko
  'tt0353969',  // Memories of Murder (2003) - ko
  'tt4016934',  // The Handmaiden (2016) - ko
  'tt0405094',  // The Lives of Others (2006) - de
  'tt0363163',  // Downfall (2004) - de
  'tt0130827',  // Run Lola Run (1998) - de
  'tt0245429',  // Spirited Away (2001) - ja
  'tt5311514',  // Your Name (2016) - ja
  'tt0119698',  // Princess Mononoke (1997) - ja
  'tt0095327',  // Grave of the Fireflies (1988) - ja
  'tt0047478',  // Seven Samurai (1954) - ja
  'tt1675434',  // The Intouchables (2011) - fr
  'tt0211915',  // Amelie (2001) - fr
  'tt8613070',  // Portrait of a Lady on Fire (2019) - fr
  'tt0457430',  // Pan's Labyrinth (2006) - es
  'tt1305806',  // The Secret in Their Eyes (2009) - es
  'tt4857264',  // The Invisible Guest (2016) - es
  'tt0476735',  // Babam ve Oglum (2005) - tr
  'tt2758880',  // Winter Sleep / Kis Uykusu (2014) - tr
  'tt0116231',  // Eskiya (1996) - tr
  'tt1827487',  // Once Upon a Time in Anatolia (2011) - tr
  'tt0068646',  // The Godfather (1972) - en
  'tt0078748',  // Alien (1979) - en
  'tt0081505',  // The Shining (1980) - en
  'tt0083658',  // Blade Runner (1982) - en
  'tt0050083',  // 12 Angry Men (1957) - en
  'tt2582802',  // Whiplash (2014) - en
  'tt2278388',  // The Grand Budapest Hotel (2014) - en
  'tt1392190',  // Mad Max: Fury Road (2015) - en
  'tt2543164',  // Arrival (2016) - en
  'tt1392214',  // Prisoners (2013) - en
  'tt0443706',  // Zodiac (2007) - en
  'tt0477348',  // No Country for Old Men (2007) - en
  'tt0469494',  // There Will Be Blood (2007) - en
  'tt0118715',  // The Big Lebowski (1998) - en
  'tt0780504',  // Drive (2011) - en
  'tt0482571',  // The Prestige (2006) - en
  'tt0209144',  // Memento (2000) - en
  'tt1130884',  // Shutter Island (2010) - en
  'tt0407887',  // The Departed (2006) - en
  'tt0133093',  // The Matrix (1999) - en
  'tt3397884',  // Sicario (2015) - en
  'tt8579674',  // 1917 (2019) - en
  'tt10366206', // John Wick: Chapter 4 (2023) - en
  'tt9362722',  // Spider-Man: Across the Spider-Verse (2023) - en
  'tt1160419',  // Dune (2021) - en
  'tt1877830',  // The Batman (2022) - en
  'tt8946378',  // Knives Out (2019) - en
];

function isValidImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.startsWith('http://') || trimmed.startsWith('https://');
}

function upgradeOmdbPoster(url) {
  if (!isValidImageUrl(url) || url === 'N/A') return '';
  return url.replace(/_SX\d+\.jpg$/i, '_SX700.jpg');
}

async function verifyImageReachable(url) {
  if (!isValidImageUrl(url)) return false;
  try {
    const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(2500) });
    return r.ok;
  } catch {
    return false;
  }
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeTitleKey(t) {
  return String(t || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9ğüşıöç]+/gi, ' ')
    .trim();
}

function hasTmdbCredentials() {
  return Boolean(process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY);
}

function isBrokenOrMissingBackdrop(backdropUrl, posterUrl) {
  if (!isValidImageUrl(backdropUrl)) return true;
  if (posterUrl && backdropUrl === posterUrl && !backdropUrl.includes('/t/p/w1280/')) return true;
  return false;
}

async function resolveMediaArtwork({ title = '', originalTitle = '', type = 'movie', imdbId = '', year = '' }) {
  let posterUrl = '';
  let backdropUrl = '';
  const searchTitle = (originalTitle || title || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
  const altTitle = (title || '').replace(/\s*\([^)]*\)\s*/g, '').trim();

  // 1. TMDB high-res w500 poster + w1280 backdrop (supports TMDB_READ_ACCESS_TOKEN & TMDB_API_KEY)
  if (hasTmdbCredentials() && (imdbId || searchTitle || altTitle)) {
    try {
      let item = null;

      // 1a. Direct TMDB prefixed ID (tmdb_movie_123 / tmdb_tv_123)
      const tmdbPrefix = String(imdbId || '').match(/^tmdb_(movie|tv)_(\d+)$/);
      if (tmdbPrefix) {
        const r = await fetch(
          buildTmdbUrl(`/${tmdbPrefix[1]}/${tmdbPrefix[2]}`, { language: 'tr-TR' }),
          getTmdbFetchOptions()
        );
        if (r.ok) item = await r.json();
      }

      // 1b. Exact IMDb ID lookup via TMDB /find
      if (!item && imdbId && imdbId.startsWith('tt')) {
        const r = await fetch(
          buildTmdbUrl(`/find/${encodeURIComponent(imdbId)}`, { external_source: 'imdb_id' }),
          getTmdbFetchOptions()
        );
        if (r.ok) {
          const d = await r.json();
          item =
            type === 'series'
              ? d.tv_results?.[0] || d.movie_results?.[0]
              : d.movie_results?.[0] || d.tv_results?.[0];
        }
      }

      // 1c. Typed TMDB search (/search/tv or /search/movie)
      const queries = [...new Set([searchTitle, altTitle].filter(Boolean))];
      for (const q of queries) {
        if (item && item.poster_path && item.backdrop_path) break;
        const endpoint = type === 'series' ? 'tv' : 'movie';
        const searchParams = { query: q, include_adult: 'false' };
        if (year) {
          searchParams[type === 'series' ? 'first_air_date_year' : 'year'] = year;
        }
        const r = await fetch(buildTmdbUrl(`/search/${endpoint}`, searchParams), getTmdbFetchOptions());
        if (r.ok) {
          const d = await r.json();
          const candidates = Array.isArray(d.results) ? d.results : [];
          const best =
            candidates.find((c) => c.poster_path && c.backdrop_path) ||
            candidates.find((c) => c.poster_path || c.backdrop_path) ||
            candidates[0];
          if (best) {
            item = best;
            break;
          }
        }
      }

      // 1d. Fallback to TMDB /search/multi if typed search missed
      if ((!item || (!item.poster_path && !item.backdrop_path)) && queries.length > 0) {
        const r = await fetch(
          buildTmdbUrl('/search/multi', { query: queries[0], include_adult: 'false' }),
          getTmdbFetchOptions()
        );
        if (r.ok) {
          const d = await r.json();
          const valid = (Array.isArray(d.results) ? d.results : []).filter(
            (c) => c && (c.media_type === 'movie' || c.media_type === 'tv')
          );
          const preferredType = type === 'series' ? 'tv' : 'movie';
          item =
            valid.find((c) => c.media_type === preferredType && c.poster_path && c.backdrop_path) ||
            valid.find((c) => c.poster_path && c.backdrop_path) ||
            valid.find((c) => c.poster_path || c.backdrop_path) ||
            item;
        }
      }

      if (item) {
        if (item.poster_path) posterUrl = `https://image.tmdb.org/t/p/w500${item.poster_path}`;
        if (item.backdrop_path) backdropUrl = `https://image.tmdb.org/t/p/w1280${item.backdrop_path}`;
      }
    } catch {}
  }

  // 2. TVMaze fallback for Series if TMDB didn't provide artwork
  if (type === 'series' && (!posterUrl || !backdropUrl)) {
    try {
      let show = null;
      if (imdbId && imdbId.startsWith('tvm_')) {
        const r = await fetch(`https://api.tvmaze.com/shows/${imdbId.replace('tvm_', '')}`, {
          signal: AbortSignal.timeout(4000),
        });
        if (r.ok) show = await r.json();
      } else if (imdbId && imdbId.startsWith('tt')) {
        const r = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`, {
          signal: AbortSignal.timeout(4000),
        });
        if (r.ok) show = await r.json();
      }
      if (!show && searchTitle) {
        const r = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(searchTitle)}`, {
          signal: AbortSignal.timeout(4000),
        });
        if (r.ok) show = await r.json();
      }
      if (show) {
        if (!posterUrl && show.image) {
          posterUrl = show.image.original || show.image.medium || '';
        }
        if (!backdropUrl && show.id) {
          try {
            const imgRes = await fetch(`https://api.tvmaze.com/shows/${show.id}/images`, {
              signal: AbortSignal.timeout(4000),
            });
            if (imgRes.ok) {
              const imgs = await imgRes.json();
              if (Array.isArray(imgs)) {
                const bg = imgs.find((im) => im.type === 'background' && im.resolutions?.original?.url);
                const banner = imgs.find((im) => im.type === 'banner' && im.resolutions?.original?.url);
                if (bg) backdropUrl = bg.resolutions.original.url;
                else if (banner) backdropUrl = banner.resolutions.original.url;
              }
            }
          } catch {}
        }
      }
    } catch {}
  }

  // 3. OMDb fallback for verified high-res poster
  if (!posterUrl && (imdbId?.startsWith('tt') || searchTitle)) {
    try {
      let omdb = null;
      if (imdbId && imdbId.startsWith('tt')) {
        omdb = await fetchOmdb(`i=${encodeURIComponent(imdbId)}`);
      }
      if ((!omdb || omdb.Response === 'False') && searchTitle) {
        const typeParam = type === 'series' ? '&type=series' : '&type=movie';
        omdb = await fetchOmdb(`t=${encodeURIComponent(searchTitle)}${typeParam}`);
      }
      if (omdb && omdb.Response === 'True' && omdb.Poster && omdb.Poster !== 'N/A') {
        posterUrl = upgradeOmdbPoster(omdb.Poster);
      }
    } catch {}
  }

  if (!backdropUrl && posterUrl) {
    backdropUrl = posterUrl;
  }

  return { posterUrl, backdropUrl };
}

// Reusable permanent DB artwork repair helper (repairs missing/invalid/broken poster & backdrop via TMDB)
async function repairBrokenMediaArtworkInDb({
  userId = null,
  brokenIds = [],
  limit = 20,
  verifyRemote = true,
} = {}) {
  const validBrokenIds = Array.isArray(brokenIds)
    ? brokenIds.filter((id) => mongoose.Types.ObjectId.isValid(id))
    : [];

  const baseFilter = userId ? { user: userId } : {};
  let candidates = [];

  if (validBrokenIds.length > 0) {
    candidates = await Media.find({
      ...baseFilter,
      $or: [
        { _id: { $in: validBrokenIds } },
        { posterUrl: { $in: ['', null, 'N/A'] } },
        { posterUrl: { $not: /^https?:\/\//i } },
        { backdropUrl: { $in: ['', null, 'N/A'] } },
        { backdropUrl: { $exists: false } },
        { backdropUrl: { $not: /^https?:\/\//i } },
      ],
    }).limit(limit);
  } else {
    // Also inspect local records whose poster might be broken/404 or lacking w1280 backdrop
    const allDocs = await Media.find(baseFilter).sort({ updatedAt: -1 }).limit(Math.max(limit * 2, 40));
    for (const doc of allDocs) {
      if (candidates.length >= limit) break;
      const missingPoster = !isValidImageUrl(doc.posterUrl);
      const missingBackdrop = isBrokenOrMissingBackdrop(doc.backdropUrl, doc.posterUrl);
      if (missingPoster || missingBackdrop) {
        candidates.push(doc);
        continue;
      }
      if (verifyRemote && !doc.posterUrl.includes('image.tmdb.org')) {
        const reachable = await verifyImageReachable(doc.posterUrl);
        if (!reachable) {
          candidates.push(doc);
        }
      }
    }
  }

  if (candidates.length === 0) return [];

  const repairedDocs = [];
  for (const doc of candidates) {
    try {
      const isExplicitBroken = validBrokenIds.includes(String(doc._id));
      let posterNeedsFix = isExplicitBroken || !isValidImageUrl(doc.posterUrl);
      if (!posterNeedsFix && verifyRemote) {
        const ok = await verifyImageReachable(doc.posterUrl);
        if (!ok) posterNeedsFix = true;
      }

      let backdropNeedsFix = isExplicitBroken || isBrokenOrMissingBackdrop(doc.backdropUrl, doc.posterUrl);
      if (!backdropNeedsFix && verifyRemote && doc.backdropUrl) {
        const ok = await verifyImageReachable(doc.backdropUrl);
        if (!ok) backdropNeedsFix = true;
      }

      if (!posterNeedsFix && !backdropNeedsFix) continue;

      const resolved = await resolveMediaArtwork({
        title: doc.title,
        originalTitle: doc.originalTitle,
        type: doc.type,
        imdbId: doc.imdbId,
        year: doc.year || '',
      });

      let changed = false;
      if (posterNeedsFix && resolved.posterUrl && resolved.posterUrl !== doc.posterUrl) {
        doc.posterUrl = resolved.posterUrl;
        changed = true;
      }
      if (backdropNeedsFix && resolved.backdropUrl && resolved.backdropUrl !== doc.backdropUrl) {
        doc.backdropUrl = resolved.backdropUrl;
        changed = true;
      } else if (backdropNeedsFix && !doc.backdropUrl && doc.posterUrl) {
        doc.backdropUrl = doc.posterUrl;
        changed = true;
      }

      if (changed) {
        await doc.save();
        repairedDocs.push(doc);
      }
    } catch {}
  }

  return repairedDocs;
}

function mapTmdbItemToMedia(item, kind, enOverviewMap = null) {
  const isTv = kind === 'tv';
  const dateStr = isTv ? item.first_air_date : item.release_date;
  const genreNames = (Array.isArray(item.genre_ids) ? item.genre_ids : [])
    .map((gid) => TMDB_GENRE_ID_TO_TR[gid])
    .filter(Boolean);
  const trSummary = (item.overview || '').trim();
  const enSummary = enOverviewMap ? (enOverviewMap.get(`${kind}_${item.id}`) || '').trim() : '';

  return {
    tmdbId: item.id,
    imdbId: `tmdb_${kind}_${item.id}`,
    title: isTv ? item.name || item.original_name : item.title || item.original_title,
    originalTitle: isTv ? item.original_name || item.name : item.original_title || item.title,
    type: isTv ? 'series' : 'movie',
    year: dateStr ? parseInt(dateStr.slice(0, 4), 10) : undefined,
    genre: genreNames,
    imdbRating: item.vote_average ? Number(item.vote_average.toFixed(1)) : 0,
    posterUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : '',
    backdropUrl: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : '',
    summary: trSummary || enSummary,
    language: item.original_language || '',
    popularity: item.popularity || 50,
    votesCount: item.vote_count || 500,
    isExternalData: true,
  };
}

// Exclude Talk (10767), News (10763), and Soap (10766) from all TV fiction strips
const EXCLUDED_TV_GENRE_IDS = '10767,10763,10766';
const EXCLUDED_TV_GENRE_SET = new Set([10767, 10763, 10766]);

async function fetchTmdbListWithEnFallback(path, kind, extraParams = {}) {
  const [trRes, enRes] = await Promise.all([
    fetch(buildTmdbUrl(path, { language: 'tr-TR', ...extraParams }), getTmdbFetchOptions()).catch(() => null),
    fetch(buildTmdbUrl(path, { language: 'en-US', ...extraParams }), getTmdbFetchOptions()).catch(() => null),
  ]);

  const trData = trRes && trRes.ok ? await trRes.json().catch(() => null) : null;
  const enData = enRes && enRes.ok ? await enRes.json().catch(() => null) : null;

  const enOverviewMap = new Map();
  (enData?.results || []).forEach((it) => {
    if (!it || !it.id) return;
    const resolvedKind = kind === 'all' ? it.media_type : kind;
    if (resolvedKind === 'movie' || resolvedKind === 'tv') {
      enOverviewMap.set(`${resolvedKind}_${it.id}`, it.overview || '');
    }
  });

  const primaryList = Array.isArray(trData?.results) && trData.results.length > 0
    ? trData.results
    : Array.isArray(enData?.results)
    ? enData.results
    : [];

  return primaryList
    .filter((it) => {
      if (!it || !it.id) return false;
      const resolvedKind = kind === 'all' ? it.media_type : kind;
      if (resolvedKind !== 'movie' && resolvedKind !== 'tv') return false;
      if (resolvedKind === 'tv' && Array.isArray(it.genre_ids)) {
        if (it.genre_ids.some((gid) => EXCLUDED_TV_GENRE_SET.has(gid))) return false;
      }
      return true;
    })
    .map((it) => {
      const resolvedKind = kind === 'all' ? it.media_type : kind;
      return mapTmdbItemToMedia(it, resolvedKind, enOverviewMap);
    });
}

// Hero 5-slide cache (per mode: 'all' | 'movie' | 'series')
const HERO_CACHE_TTL_MS = 20 * 60 * 1000;
const heroCache = {
  all: { items: [], fetchedAt: 0 },
  movie: { items: [], fetchedAt: 0 },
  series: { items: [], fetchedAt: 0 },
};

async function loadHeroSlides(mode = 'all') {
  const normalizedMode = mode === 'movie' || mode === 'series' ? mode : 'all';
  const cached = heroCache[normalizedMode];
  if (cached && cached.items.length >= 5 && Date.now() - cached.fetchedAt < HERO_CACHE_TTL_MS) {
    return cached.items;
  }

  let slides = [];
  if (hasTmdbCredentials()) {
    try {
      const tmdbScope =
        normalizedMode === 'movie' ? 'movie' : normalizedMode === 'series' ? 'tv' : 'all';
      const raw = await fetchTmdbListWithEnFallback(`/trending/${tmdbScope}/week`, tmdbScope);
      const seen = new Set();
      for (const item of raw) {
        if (!isValidImageUrl(item.backdropUrl) || !isValidImageUrl(item.posterUrl)) continue;
        const key = item.imdbId || normalizeTitleKey(item.title);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        slides.push(item);
        if (slides.length >= 5) break;
      }
    } catch {}
  }

  // Fallback only if TMDB failed: pick valid poster+backdrop items from discover pools (never broken)
  if (slides.length < 5) {
    try {
      const fallbackPool =
        normalizedMode === 'movie'
          ? await loadDiscoverMoviesPool()
          : normalizedMode === 'series'
          ? await loadDiscoverSeriesPool()
          : [...(await loadDiscoverMoviesPool()), ...(await loadDiscoverSeriesPool())];
      const seen = new Set(slides.map((s) => s.imdbId || normalizeTitleKey(s.title)));
      for (const item of fallbackPool) {
        if (!isValidImageUrl(item.backdropUrl) || !isValidImageUrl(item.posterUrl)) continue;
        const key = item.imdbId || normalizeTitleKey(item.title);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        slides.push(item);
        if (slides.length >= 5) break;
      }
    } catch {}
  }

  if (slides.length > 0) {
    heroCache[normalizedMode] = { items: slides.slice(0, 5), fetchedAt: Date.now() };
  }
  return slides.slice(0, 5);
}

async function loadDiscoverSeriesPool() {
  if (
    discoverCache.series.length >= 24 &&
    Date.now() - discoverCache.seriesFetchedAt < DISCOVER_CACHE_TTL_MS
  ) {
    return discoverCache.series;
  }

  const collected = [];
  const seenKeys = new Set();
  const pushUnique = (item) => {
    if (!item || !item.title || !isValidImageUrl(item.posterUrl)) return;
    const key = item.imdbId || normalizeTitleKey(item.title);
    const titleKey = normalizeTitleKey(item.title);
    if (!key || seenKeys.has(key) || (titleKey && seenKeys.has(titleKey))) return;
    seenKeys.add(key);
    if (titleKey) seenKeys.add(titleKey);
    collected.push(item);
  };

  if (hasTmdbCredentials()) {
    try {
      const [popularList, topRatedList] = await Promise.all([
        fetchTmdbListWithEnFallback('/discover/tv', 'tv', {
          page: 1,
          sort_by: 'popularity.desc',
          without_genres: EXCLUDED_TV_GENRE_IDS,
          'vote_count.gte': 120,
          include_adult: 'false',
        }),
        fetchTmdbListWithEnFallback('/tv/top_rated', 'tv', { page: 1 }),
      ]);
      // Interleave popular & top-rated fiction series for rich diversity
      const maxLen = Math.max(popularList.length, topRatedList.length);
      for (let i = 0; i < maxLen; i += 1) {
        if (popularList[i]) pushUnique(popularList[i]);
        if (topRatedList[i]) pushUnique(topRatedList[i]);
      }
    } catch {}
  }

  // Fallback to TVMaze only if TMDB didn't yield enough shows
  if (collected.length < 24) {
    const pages = shuffleArray([0, 1, 2, 3, 4]).slice(0, 2);
    const pageResults = await Promise.all(
      pages.map(async (page) => {
        try {
          const r = await fetch(`https://api.tvmaze.com/shows?page=${page}`, {
            signal: AbortSignal.timeout(6000),
          });
          if (!r.ok) return [];
          return await r.json();
        } catch {
          return [];
        }
      })
    );

    const flat = pageResults.flat();
    flat.forEach((show) => {
      if (!show || !show.name || !show.image?.original) return;
      const rating = show.rating?.average || 0;
      if (rating < 7.6) return;
      const cleanSummary = (show.summary || '').replace(/<[^>]*>?/gm, '').trim();
      pushUnique({
        imdbId: show.externals?.imdb || `tvm_${show.id}`,
        title: show.name,
        originalTitle: show.name,
        type: 'series',
        year: show.premiered ? parseInt(show.premiered.slice(0, 4), 10) : undefined,
        imdbRating: Number(rating.toFixed(1)),
        posterUrl: show.image.original || show.image.medium,
        backdropUrl: show.image.original || show.image.medium,
        summary: cleanSummary,
        genre: Array.isArray(show.genres) ? show.genres : [],
        runtime: show.averageRuntime ? `${show.averageRuntime} dk` : '',
        country: show.network?.country?.name || show.webChannel?.country?.name || '',
        language: show.language || 'English',
        popularity: Number(show.weight) || 50,
        votesCount: Number(show.weight) ? Number(show.weight) * 1200 : 10000,
        isExternalData: true,
      });
    });
  }

  if (collected.length > 0) {
    discoverCache.series = collected;
    discoverCache.seriesFetchedAt = Date.now();
  }
  return discoverCache.series;
}

async function loadDiscoverMoviesPool(fullCatalog = false) {
  const minReady = fullCatalog ? 40 : 24;
  if (
    discoverCache.movies.length >= minReady &&
    Date.now() - discoverCache.moviesFetchedAt < DISCOVER_CACHE_TTL_MS
  ) {
    return discoverCache.movies;
  }

  const collected = [];
  const seenKeys = new Set();
  const pushUnique = (item) => {
    if (!item || !item.title || !isValidImageUrl(item.posterUrl)) return;
    const key = item.imdbId || normalizeTitleKey(item.title);
    const titleKey = normalizeTitleKey(item.title);
    if (!key || seenKeys.has(key) || (titleKey && seenKeys.has(titleKey))) return;
    seenKeys.add(key);
    if (titleKey) seenKeys.add(titleKey);
    collected.push(item);
  };

  if (hasTmdbCredentials() && !fullCatalog) {
    try {
      const [popularList, topRatedList] = await Promise.all([
        fetchTmdbListWithEnFallback('/movie/popular', 'movie', { page: 1 }),
        fetchTmdbListWithEnFallback('/movie/top_rated', 'movie', { page: 1 }),
      ]);
      const maxLen = Math.max(popularList.length, topRatedList.length);
      for (let i = 0; i < maxLen; i += 1) {
        if (popularList[i]) pushUnique(popularList[i]);
        if (topRatedList[i]) pushUnique(topRatedList[i]);
      }
    } catch {}
  }

  if (collected.length < minReady) {
    const existingIds = new Set(discoverCache.movies.map((m) => m.imdbId).filter(Boolean));
    const targetIds = fullCatalog
      ? DISCOVER_MOVIE_IMDB_IDS.filter((id) => !existingIds.has(id))
      : shuffleArray(DISCOVER_MOVIE_IMDB_IDS).slice(0, 24);

    // Fetch in small parallel chunks so OMDb responds quickly and reliably
    const chunkSize = 15;
    for (let i = 0; i < targetIds.length; i += chunkSize) {
      const chunk = targetIds.slice(i, i + chunkSize);
      const fetched = await Promise.all(
        chunk.map(async (imdbId) => {
          try {
            const data = await fetchOmdb(`i=${encodeURIComponent(imdbId)}`);
            if (!data || data.Response !== 'True' || !data.Poster || data.Poster === 'N/A') {
              return null;
            }
            const poster = upgradeOmdbPoster(data.Poster);
            const votesNum = data.imdbVotes
              ? parseInt(String(data.imdbVotes).replace(/[^0-9]/g, ''), 10) || 0
              : 0;
            return {
              imdbId: data.imdbID || imdbId,
              title: data.Title,
              originalTitle: data.Title,
              type: 'movie',
              year: parseInt(data.Year, 10) || undefined,
              director: data.Director && data.Director !== 'N/A' ? data.Director : '',
              runtime: data.Runtime && data.Runtime !== 'N/A' ? data.Runtime : '',
              country: data.Country && data.Country !== 'N/A' ? data.Country : '',
              language: data.Language && data.Language !== 'N/A' ? data.Language : 'English',
              genre:
                data.Genre && data.Genre !== 'N/A'
                  ? data.Genre.split(',').map((g) => g.trim()).filter(Boolean)
                  : [],
              imdbRating: parseFloat(data.imdbRating) || 0,
              imdbVotes: data.imdbVotes && data.imdbVotes !== 'N/A' ? data.imdbVotes : '',
              votesCount: votesNum,
              popularity: votesNum > 0 ? Math.round(votesNum / 1000) : 50,
              posterUrl: poster,
              backdropUrl: poster,
              summary: data.Plot && data.Plot !== 'N/A' ? data.Plot : '',
              isExternalData: true,
            };
          } catch {
            return null;
          }
        })
      );
      fetched.filter(Boolean).forEach(pushUnique);
    }
  }

  if (collected.length > 0) {
    const mergedMap = new Map();
    [...collected, ...discoverCache.movies].forEach((m) => {
      const k = m.imdbId || normalizeTitleKey(m.title);
      if (k && !mergedMap.has(k)) mergedMap.set(k, m);
    });
    discoverCache.movies = Array.from(mergedMap.values());
    discoverCache.moviesFetchedAt = Date.now();
  }
  return discoverCache.movies;
}

// POST: Auto-repair missing/broken posterUrl & backdropUrl in MongoDB permanently via TMDB
router.post('/repair-artwork', async (req, res) => {
  try {
    const brokenIds = Array.isArray(req.body?.brokenIds) ? req.body.brokenIds : [];
    const repairedDocs = await repairBrokenMediaArtworkInDb({
      userId: req.userId,
      brokenIds,
      limit: 16,
      verifyRemote: true,
    });
    res.json({ success: true, count: repairedDocs.length, repaired: repairedDocs });
  } catch (error) {
    res.status(500).json({ success: false, repaired: [], message: error.message });
  }
});

// GET: Live 5-slide Cinematic Hero Showcase from TMDB /trending/{all|movie|tv}/week
router.get('/hero', async (req, res) => {
  try {
    const mode = String(req.query.mode || 'all').toLowerCase();
    const slides = await loadHeroSlides(mode);
    // Guarantee no slide without valid poster & backdrop ever reaches the hero
    const verifiedSlides = slides.filter(
      (s) => s && isValidImageUrl(s.posterUrl) && isValidImageUrl(s.backdropUrl)
    );
    res.json({
      success: true,
      mode: mode === 'movie' || mode === 'series' ? mode : 'all',
      slides: verifiedSlides.slice(0, 5),
    });
  } catch (error) {
    res.json({ success: false, slides: [], message: error.message });
  }
});

// Cached HomePage Showcase Strips (Top Rated Classics + Now Playing / Fresh Releases)
const SHOWCASE_CACHE_TTL_MS = 30 * 60 * 1000;
const showcaseCache = {
  data: null,
  fetchedAt: 0,
};
const genreStripCache = new Map();

const GENRE_STRIP_CONFIG = {
  'bilim-kurgu': { movieGenre: '878', tvGenre: '10765' },
  gerilim: { movieGenre: '53', tvGenre: '9648' },
  dram: { movieGenre: '18', tvGenre: '18' },
  aksiyon: { movieGenre: '28', tvGenre: '10759' },
  suc: { movieGenre: '80', tvGenre: '80' },
  animasyon: { movieGenre: '16', tvGenre: '16' },
  korku: { movieGenre: '27', tvGenre: '9648' },
  kore: { language: 'ko' },
};

function dedupValidMediaList(list, maxCount = 16) {
  const seen = new Set();
  const out = [];
  for (const item of list || []) {
    if (!item || !item.title || !isValidImageUrl(item.posterUrl)) continue;
    const idKey = item.imdbId || '';
    const titleKey = normalizeTitleKey(item.title);
    if ((idKey && seen.has(idKey)) || (titleKey && seen.has(titleKey))) continue;
    if (idKey) seen.add(idKey);
    if (titleKey) seen.add(titleKey);
    out.push(item);
    if (out.length >= maxCount) break;
  }
  return out;
}

// GET: Extra HomePage TMDB Showcase Strips (Top Rated + Now Playing / Fresh Series)
router.get('/showcase', async (req, res) => {
  try {
    if (showcaseCache.data && Date.now() - showcaseCache.fetchedAt < SHOWCASE_CACHE_TTL_MS) {
      return res.json({ success: true, ...showcaseCache.data });
    }

    let topRatedMovies = [];
    let topRatedSeries = [];
    let nowPlayingMovies = [];
    let onTheAirSeries = [];

    if (hasTmdbCredentials()) {
      const [trMovies, trSeries, npMovies, freshSeries] = await Promise.all([
        fetchTmdbListWithEnFallback('/movie/top_rated', 'movie', { page: 1 }).catch(() => []),
        fetchTmdbListWithEnFallback('/tv/top_rated', 'tv', { page: 1 }).catch(() => []),
        fetchTmdbListWithEnFallback('/movie/now_playing', 'movie', { page: 1 }).catch(() => []),
        fetchTmdbListWithEnFallback('/discover/tv', 'tv', {
          page: 1,
          sort_by: 'popularity.desc',
          without_genres: EXCLUDED_TV_GENRE_IDS,
          'first_air_date.gte': '2024-01-01',
          'vote_count.gte': 40,
          include_adult: 'false',
        }).catch(() => []),
      ]);

      topRatedMovies = dedupValidMediaList(trMovies, 16);
      topRatedSeries = dedupValidMediaList(trSeries, 16);
      nowPlayingMovies = dedupValidMediaList(npMovies, 16);
      onTheAirSeries = dedupValidMediaList(freshSeries, 16);
    }

    const payload = {
      topRatedMovies,
      topRatedSeries,
      nowPlayingMovies,
      onTheAirSeries,
    };

    if (
      topRatedMovies.length > 0 ||
      topRatedSeries.length > 0 ||
      nowPlayingMovies.length > 0 ||
      onTheAirSeries.length > 0
    ) {
      showcaseCache.data = payload;
      showcaseCache.fetchedAt = Date.now();
    }

    res.json({ success: true, ...payload });
  } catch (error) {
    res.json({
      success: false,
      topRatedMovies: [],
      topRatedSeries: [],
      nowPlayingMovies: [],
      onTheAirSeries: [],
      message: error.message,
    });
  }
});

// GET: Interactive Genre Discovery Strip (?genre=bilim-kurgu&mode=all|movie|series)
router.get('/genre-strip', async (req, res) => {
  try {
    const genreKey = String(req.query.genre || 'bilim-kurgu').toLowerCase().trim();
    const mode = String(req.query.mode || 'all').toLowerCase().trim();
    const normalizedMode = mode === 'movie' || mode === 'series' ? mode : 'all';
    const cfg = GENRE_STRIP_CONFIG[genreKey] || GENRE_STRIP_CONFIG['bilim-kurgu'];
    const cacheKey = `${normalizedMode}_${genreKey}`;

    const cached = genreStripCache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedAt < SHOWCASE_CACHE_TTL_MS) {
      return res.json({ success: true, genre: genreKey, mode: normalizedMode, items: cached.items });
    }

    let items = [];
    if (hasTmdbCredentials()) {
      const movieParams = {
        page: 1,
        sort_by: 'vote_average.desc',
        'vote_count.gte': cfg.language ? 250 : 600,
        include_adult: 'false',
      };
      if (cfg.movieGenre) movieParams.with_genres = cfg.movieGenre;
      if (cfg.language) movieParams.with_original_language = cfg.language;

      const tvParams = {
        page: 1,
        sort_by: 'vote_average.desc',
        without_genres: EXCLUDED_TV_GENRE_IDS,
        'vote_count.gte': cfg.language ? 120 : 300,
        include_adult: 'false',
      };
      if (cfg.tvGenre) tvParams.with_genres = cfg.tvGenre;
      if (cfg.language) tvParams.with_original_language = cfg.language;

      if (normalizedMode === 'movie') {
        const movies = await fetchTmdbListWithEnFallback('/discover/movie', 'movie', movieParams).catch(() => []);
        items = dedupValidMediaList(movies, 14);
      } else if (normalizedMode === 'series') {
        const series = await fetchTmdbListWithEnFallback('/discover/tv', 'tv', tvParams).catch(() => []);
        items = dedupValidMediaList(series, 14);
      } else {
        const [movies, series] = await Promise.all([
          fetchTmdbListWithEnFallback('/discover/movie', 'movie', movieParams).catch(() => []),
          fetchTmdbListWithEnFallback('/discover/tv', 'tv', tvParams).catch(() => []),
        ]);
        const interleaved = [];
        const maxLen = Math.max(movies.length, series.length);
        for (let i = 0; i < maxLen; i += 1) {
          if (movies[i]) interleaved.push(movies[i]);
          if (series[i]) interleaved.push(series[i]);
        }
        items = dedupValidMediaList(interleaved, 14);
      }
    }

    if (items.length > 0) {
      genreStripCache.set(cacheKey, { items, fetchedAt: Date.now() });
    }

    res.json({ success: true, genre: genreKey, mode: normalizedMode, items });
  } catch (error) {
    res.json({ success: false, items: [], message: error.message });
  }
});

// Genre alias map (Turkish UI labels <-> English OMDb/TVMaze genres <-> TMDB genre IDs)
const ROBOT_GENRE_MAP = {
  aksiyon: { aliases: ['action', 'aksiyon'], tmdbMovie: 28, tmdbTv: 10759 },
  'bilim kurgu': { aliases: ['sci-fi', 'science-fiction', 'science fiction', 'bilim kurgu'], tmdbMovie: 878, tmdbTv: 10765 },
  dram: { aliases: ['drama', 'dram'], tmdbMovie: 18, tmdbTv: 18 },
  gerilim: { aliases: ['thriller', 'gerilim', 'suspense'], tmdbMovie: 53, tmdbTv: 9648 },
  komedi: { aliases: ['comedy', 'komedi'], tmdbMovie: 35, tmdbTv: 35 },
  korku: { aliases: ['horror', 'korku'], tmdbMovie: 27, tmdbTv: 9648 },
  'suç': { aliases: ['crime', 'suç', 'suc'], tmdbMovie: 80, tmdbTv: 80 },
  animasyon: { aliases: ['animation', 'animasyon', 'anime'], tmdbMovie: 16, tmdbTv: 16 },
  gizem: { aliases: ['mystery', 'gizem'], tmdbMovie: 9648, tmdbTv: 9648 },
  macera: { aliases: ['adventure', 'macera'], tmdbMovie: 12, tmdbTv: 10759 },
  romantik: { aliases: ['romance', 'romantik'], tmdbMovie: 10749, tmdbTv: 10749 },
  fantastik: { aliases: ['fantasy', 'fantastik'], tmdbMovie: 14, tmdbTv: 10765 },
  tarih: { aliases: ['history', 'tarih', 'war', 'savaş'], tmdbMovie: 36, tmdbTv: 10768 },
  biyografi: { aliases: ['biography', 'biyografi'], tmdbMovie: 99, tmdbTv: 99 },
};

const ROBOT_LANGUAGE_ALIASES = {
  en: ['en', 'english', 'ingilizce'],
  tr: ['tr', 'turkish', 'türkçe', 'turkce'],
  ko: ['ko', 'korean', 'korece'],
  ja: ['ja', 'japanese', 'japonca'],
  fr: ['fr', 'french', 'fransızca', 'fransizca'],
  es: ['es', 'spanish', 'ispanyolca'],
  de: ['de', 'german', 'almanca'],
};

function parseYearBounds(yearRange, yearFrom, yearTo) {
  let gte = yearFrom ? parseInt(yearFrom, 10) : null;
  let lte = yearTo ? parseInt(yearTo, 10) : null;
  if (yearRange === '2020+') {
    gte = 2020;
    lte = null;
  } else if (yearRange === '2010-2019') {
    gte = 2010;
    lte = 2019;
  } else if (yearRange === '2000-2009') {
    gte = 2000;
    lte = 2009;
  } else if (yearRange === '1990-1999') {
    gte = 1990;
    lte = 1999;
  } else if (yearRange === 'pre-1990') {
    gte = null;
    lte = 1989;
  }
  return { gte, lte };
}

const TMDB_GENRE_ID_TO_TR = {
  28: 'Aksiyon',
  12: 'Macera',
  16: 'Animasyon',
  35: 'Komedi',
  80: 'Suç',
  99: 'Belgesel',
  18: 'Dram',
  10751: 'Aile',
  14: 'Fantastik',
  36: 'Tarih',
  27: 'Korku',
  10402: 'Müzik',
  9648: 'Gizem',
  10749: 'Romantik',
  878: 'Bilim Kurgu',
  10770: 'TV Filmi',
  53: 'Gerilim',
  10752: 'Savaş',
  37: 'Western',
  10759: 'Aksiyon & Macera',
  10762: 'Çocuk',
  10765: 'Bilim Kurgu & Fantazi',
  10768: 'Savaş & Politik',
};

function getTmdbFetchOptions() {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  const headers = { Accept: 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return { headers, signal: AbortSignal.timeout(7000) };
}

function buildTmdbUrl(path, paramsObj = {}) {
  const params = new URLSearchParams();
  Object.entries(paramsObj).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  });
  if (!process.env.TMDB_READ_ACCESS_TOKEN && process.env.TMDB_API_KEY) {
    params.set('api_key', process.env.TMDB_API_KEY);
  }
  const qs = params.toString();
  return `https://api.themoviedb.org/3${path}${qs ? `?${qs}` : ''}`;
}

// GET: Dynamic Discover Feed (HomePage strips + Film Robotu filtered & paginated discovery)
router.get('/discover', async (req, res) => {
  try {
    const isRobotQuery =
      req.query.mode === 'robot' ||
      req.query.type !== undefined ||
      req.query.genres !== undefined ||
      req.query.yearRange !== undefined ||
      req.query.minRating !== undefined ||
      req.query.language !== undefined ||
      req.query.sortBy !== undefined ||
      req.query.page !== undefined;

    // ---------------------------------------------------------
    // MODE A: FILM ROBOTU (Filtered + Sorted + Paginated)
    // ---------------------------------------------------------
    if (isRobotQuery) {
      const contentType = req.query.type === 'series' ? 'series' : 'movie';
      const genresRaw = String(req.query.genres || '')
        .split(',')
        .map((g) => g.trim().toLowerCase())
        .filter((g) => g && g !== 'all');
      const yearRange = String(req.query.yearRange || 'all');
      const { gte: yearGte, lte: yearLte } = parseYearBounds(
        yearRange,
        req.query.yearFrom,
        req.query.yearTo
      );
      const minRating = parseFloat(req.query.minRating) || 0;
      const language = String(req.query.language || 'all').toLowerCase();
      const sortBy = String(req.query.sortBy || 'rating_desc');
      const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 15, 5), 25);

      const hasTmdbAuth = Boolean(process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY);

      // 1. Direct TMDB /discover/movie or /discover/tv (unlimited real catalog)
      if (hasTmdbAuth) {
        try {
          const isTv = contentType === 'series';
          const endpoint = isTv ? 'tv' : 'movie';
          const isNicheLang = Boolean(language && language !== 'all' && language !== 'en');
          const voteCountMin = isNicheLang || sortBy === 'year_desc' ? 20 : 100;

          const tmdbParams = {
            language: 'tr-TR',
            include_adult: 'false',
            page,
            'vote_count.gte': voteCountMin,
          };

          if (genresRaw.length > 0) {
            const ids = [
              ...new Set(
                genresRaw
                  .map((g) => ROBOT_GENRE_MAP[g]?.[isTv ? 'tmdbTv' : 'tmdbMovie'])
                  .filter(Boolean)
              ),
            ];
            if (ids.length > 0) tmdbParams.with_genres = ids.join(',');
          }

          if (yearGte) {
            tmdbParams[isTv ? 'first_air_date.gte' : 'primary_release_date.gte'] = `${yearGte}-01-01`;
          }
          if (yearLte) {
            tmdbParams[isTv ? 'first_air_date.lte' : 'primary_release_date.lte'] = `${yearLte}-12-31`;
          }
          if (minRating > 0) {
            tmdbParams['vote_average.gte'] = minRating;
          }
          if (language && language !== 'all') {
            tmdbParams.with_original_language = language;
          }

          const tmdbSortMap = {
            rating_desc: 'vote_average.desc',
            popularity_desc: 'popularity.desc',
            year_desc: isTv ? 'first_air_date.desc' : 'primary_release_date.desc',
            votes_desc: 'vote_count.desc',
          };
          tmdbParams.sort_by = tmdbSortMap[sortBy] || 'vote_average.desc';

          const tmdbRes = await fetch(
            buildTmdbUrl(`/discover/${endpoint}`, tmdbParams),
            getTmdbFetchOptions()
          );
          if (tmdbRes.ok) {
            const tmdbData = await tmdbRes.json();
            const rawResults = Array.isArray(tmdbData.results) ? tmdbData.results : [];
            const mapped = rawResults
              .filter((r) => r && r.poster_path)
              .map((r) => {
                const dateStr = isTv ? r.first_air_date : r.release_date;
                const genreNames = (Array.isArray(r.genre_ids) ? r.genre_ids : [])
                  .map((gid) => TMDB_GENRE_ID_TO_TR[gid])
                  .filter(Boolean);
                return {
                  tmdbId: r.id,
                  imdbId: `tmdb_${endpoint}_${r.id}`,
                  title: isTv ? r.name || r.original_name : r.title || r.original_title,
                  originalTitle: isTv ? r.original_name || r.name : r.original_title || r.title,
                  type: contentType,
                  year: dateStr ? parseInt(dateStr.slice(0, 4), 10) : undefined,
                  genre: genreNames,
                  imdbRating: r.vote_average ? Number(r.vote_average.toFixed(1)) : 0,
                  posterUrl: `https://image.tmdb.org/t/p/w500${r.poster_path}`,
                  backdropUrl: r.backdrop_path
                    ? `https://image.tmdb.org/t/p/w1280${r.backdrop_path}`
                    : `https://image.tmdb.org/t/p/w780${r.poster_path}`,
                  summary: r.overview || '',
                  language: r.original_language || '',
                  votesCount: r.vote_count || 0,
                  popularity: r.popularity || 0,
                  isExternalData: true,
                };
              });

            const maxPages = Math.min(tmdbData.total_pages || 1, 500);
            return res.json({
              success: true,
              source: 'tmdb',
              items: mapped,
              page,
              totalPages: maxPages,
              totalResults: tmdbData.total_results || mapped.length,
              hasMore: page < maxPages,
            });
          }
        } catch {}
      }

      // 2. Multi-source smart strategy (NO extra API key needed):
      //    - Series: ~1,200 real TVMaze shows (/shows?page=0..4) cached in memory
      //    - Movies: 165-film multilingual curated catalog hydrated page-by-page via OMDb + cached in memory
      const [externalPool, localPool] = await Promise.all([
        contentType === 'series' ? loadFullTvMazeSeriesPool() : Promise.resolve(FILM_ROBOT_MOVIES),
        Media.find({ type: contentType })
          .select('title originalTitle imdbId type year genre imdbRating posterUrl backdropUrl summary director language runtime country')
          .limit(120)
          .lean()
          .catch(() => []),
      ]);

      // Build fast local lookup maps so cached posters/details from MongoDB are reused instantly
      const localLookupByImdb = new Map();
      const localLookupByTitle = new Map();
      localPool.forEach((m) => {
        if (m.imdbId) localLookupByImdb.set(m.imdbId, m);
        const nk = normalizeTitleKey(m.title);
        if (nk) localLookupByTitle.set(nk, m);
        const ok = normalizeTitleKey(m.originalTitle);
        if (ok) localLookupByTitle.set(ok, m);
      });

      // Strict deduplication by BOTH imdbId AND normalized title (+ year)
      // Prevents "Interstellar" & "Interstellar (Yıldızlararası)" from ever appearing twice
      const merged = [];
      const seenImdbIds = new Set();
      const seenTitleKeys = new Set();

      const registerEntry = (entry) => {
        if (!entry || !entry.title) return;
        const tKey = normalizeTitleKey(entry.title);
        const oKey = normalizeTitleKey(entry.originalTitle);
        const yearSuffix = entry.year ? `|${entry.year}` : '';

        if (entry.imdbId && seenImdbIds.has(entry.imdbId)) return;
        if (tKey && (seenTitleKeys.has(tKey) || seenTitleKeys.has(`${tKey}${yearSuffix}`))) return;
        if (oKey && (seenTitleKeys.has(oKey) || seenTitleKeys.has(`${oKey}${yearSuffix}`))) return;

        if (entry.imdbId) seenImdbIds.add(entry.imdbId);
        if (tKey) {
          seenTitleKeys.add(tKey);
          if (yearSuffix) seenTitleKeys.add(`${tKey}${yearSuffix}`);
        }
        if (oKey) {
          seenTitleKeys.add(oKey);
          if (yearSuffix) seenTitleKeys.add(`${oKey}${yearSuffix}`);
        }
        merged.push(entry);
      };

      // Prioritize external catalog first (has clean imdbId + standardized metadata), then add any unique local DB titles
      externalPool.forEach(registerEntry);
      localPool.forEach((m) => {
        if (isValidImageUrl(m.posterUrl)) registerEntry(m);
      });

      // Apply Film Robotu filters
      const filtered = merged.filter((item) => {
        // Year filter
        if (yearGte && (!item.year || Number(item.year) < yearGte)) return false;
        if (yearLte && (!item.year || Number(item.year) > yearLte)) return false;

        // Rating filter
        if (minRating > 0 && (Number(item.imdbRating) || 0) < minRating) return false;

        // Genre filter (match any selected genre against Turkish/English aliases)
        if (genresRaw.length > 0) {
          const itemGenres = (Array.isArray(item.genre) ? item.genre : [])
            .map((g) => String(g).toLowerCase().trim());
          const matchesGenre = genresRaw.some((selected) => {
            const aliases = ROBOT_GENRE_MAP[selected]?.aliases || [selected];
            return itemGenres.some((ig) => aliases.some((a) => ig.includes(a)));
          });
          if (!matchesGenre) return false;
        }

        // Original language filter
        if (language && language !== 'all') {
          const itemLang = String(item.language || '').toLowerCase();
          const aliases = ROBOT_LANGUAGE_ALIASES[language] || [language];
          const matchesLang = aliases.some((a) => itemLang.includes(a));
          if (!matchesLang) return false;
        }

        return true;
      });

      // Sort
      filtered.sort((a, b) => {
        if (sortBy === 'year_desc') {
          return (Number(b.year) || 0) - (Number(a.year) || 0) || (Number(b.imdbRating) || 0) - (Number(a.imdbRating) || 0);
        }
        if (sortBy === 'popularity_desc') {
          return (Number(b.popularity) || 0) - (Number(a.popularity) || 0) || (Number(b.imdbRating) || 0) - (Number(a.imdbRating) || 0);
        }
        if (sortBy === 'votes_desc') {
          return (Number(b.votesCount) || 0) - (Number(a.votesCount) || 0) || (Number(b.imdbRating) || 0) - (Number(a.imdbRating) || 0);
        }
        // Default: rating_desc
        return (Number(b.imdbRating) || 0) - (Number(a.imdbRating) || 0) || (Number(b.votesCount) || 0) - (Number(a.votesCount) || 0);
      });

      const totalResults = filtered.length;
      const totalPages = Math.max(Math.ceil(totalResults / limit), 1);
      const start = (page - 1) * limit;
      let pagedItems = filtered.slice(start, start + limit);

      // Hydrate posters & summaries ONLY for the 15-20 items on this page (fast & cached!)
      if (contentType === 'movie') {
        pagedItems = await hydrateMoviePageFromOmdb(pagedItems, localLookupByImdb, localLookupByTitle);
      }

      return res.json({
        success: true,
        items: pagedItems,
        page,
        totalPages,
        totalResults,
        hasMore: page < totalPages,
      });
    }

    // ---------------------------------------------------------
    // MODE B: HOMEPAGE STRIPS (Existing backward-compatible response)
    // ---------------------------------------------------------
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 4), 20);
    const excludeWatched = req.query.excludeWatched !== '0';

    // Collect user's watched items to filter them out from discovery
    const watchedTitles = new Set();
    const watchedImdbIds = new Set();
    if (excludeWatched && req.userId) {
      try {
        const userWatched = await Media.find({ user: req.userId, status: 'watched' })
          .select('title originalTitle imdbId')
          .lean();
        userWatched.forEach((m) => {
          if (m.title) watchedTitles.add(normalizeTitleKey(m.title));
          if (m.originalTitle) watchedTitles.add(normalizeTitleKey(m.originalTitle));
          if (m.imdbId) watchedImdbIds.add(m.imdbId);
        });
      } catch {}
    }

    const [moviesPool, seriesPool] = await Promise.all([
      loadDiscoverMoviesPool(),
      loadDiscoverSeriesPool(),
    ]);

    const filterAndPick = (pool) => {
      const seen = new Set();
      const filtered = [];
      for (const item of shuffleArray(pool)) {
        if (!item || !item.title || !isValidImageUrl(item.posterUrl)) continue;
        const key = normalizeTitleKey(item.title);
        if (!key || seen.has(key)) continue;
        if (item.imdbId && watchedImdbIds.has(item.imdbId)) continue;
        if (watchedTitles.has(key)) continue;
        seen.add(key);
        filtered.push(item);
        if (filtered.length >= limit) break;
      }
      return filtered;
    };

    res.json({
      success: true,
      movies: filterAndPick(moviesPool),
      series: filterAndPick(seriesPool),
    });
  } catch (error) {
    res.json({ success: false, items: [], movies: [], series: [], message: error.message });
  }
});

// GET: Real Similar / Recommended Titles from External API (6 distinct items)
router.get('/similar', async (req, res) => {
  try {
    const {
      title = '',
      originalTitle = '',
      imdbId = '',
      type = 'movie',
      genres = '',
      director = '',
      limit = '6',
    } = req.query;

    const maxItems = Math.min(Math.max(parseInt(limit, 10) || 6, 4), 12);
    const excludeKeys = new Set(
      [normalizeTitleKey(title), normalizeTitleKey(originalTitle)].filter(Boolean)
    );
    const targetGenres = new Set(
      String(genres || '')
        .split(',')
        .map((g) => g.trim().toLowerCase())
        .filter(Boolean)
    );
    const targetDirector = String(director || '').trim().toLowerCase();

    const pool =
      type === 'series' ? await loadDiscoverSeriesPool() : await loadDiscoverMoviesPool();

    const seen = new Set(excludeKeys);
    const scored = [];

    for (const candidate of pool) {
      if (!candidate || !candidate.title || !isValidImageUrl(candidate.posterUrl)) continue;
      if (imdbId && candidate.imdbId && candidate.imdbId === imdbId) continue;
      const key = normalizeTitleKey(candidate.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const candGenres = (candidate.genre || []).map((g) => String(g).trim().toLowerCase());
      let score = (candidate.imdbRating || 0) * 0.4 + Math.random() * 1.4;
      candGenres.forEach((g) => {
        if (targetGenres.has(g)) score += 3.5;
      });
      if (
        targetDirector &&
        candidate.director &&
        candidate.director.toLowerCase().includes(targetDirector)
      ) {
        score += 4;
      }
      scored.push({ item: candidate, score });
    }

    scored.sort((a, b) => b.score - a.score);
    res.json({
      success: true,
      items: scored.slice(0, maxItems).map((s) => s.item),
    });
  } catch (error) {
    res.json({ success: false, items: [], message: error.message });
  }
});

// GET: Fetch episode names from TVMaze by title/imdbId (works even for non-archived series)
router.get('/series-episodes', async (req, res) => {
  try {
    const { title = '', originalTitle = '', imdbId = '' } = req.query;
    let showId = null;

    try {
      if (imdbId && imdbId.startsWith('tvm_')) {
        showId = imdbId.replace('tvm_', '');
      } else if (imdbId && imdbId.startsWith('tt')) {
        const r = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`, {
          signal: AbortSignal.timeout(5000),
        });
        if (r.ok) showId = (await r.json()).id;
      }
      if (!showId && (originalTitle || title)) {
        const q = (originalTitle || title).trim();
        const r = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(q)}`, {
          signal: AbortSignal.timeout(5000),
        });
        if (r.ok) showId = (await r.json()).id;
      }
    } catch (e) {}

    if (!showId) {
      return res.json({ success: true, episodes: {} });
    }

    const epRes = await fetch(`https://api.tvmaze.com/shows/${showId}/episodes`, {
      signal: AbortSignal.timeout(7000),
    });
    if (!epRes.ok) {
      return res.json({ success: true, episodes: {} });
    }

    const rawEpisodes = await epRes.json();
    const map = {};
    let maxSeason = 1;
    if (Array.isArray(rawEpisodes)) {
      rawEpisodes.forEach((ep) => {
        if (!ep.season || !ep.number) return;
        maxSeason = Math.max(maxSeason, ep.season);
        map[`S${ep.season}:E${ep.number}`] = ep.name || `${ep.number}. Bölüm`;
      });
    }

    res.json({
      success: true,
      episodes: map,
      totalSeasons: maxSeason,
      totalEpisodes: Object.keys(map).length,
    });
  } catch (error) {
    res.json({ success: true, episodes: {} });
  }
});

// GET: Single media item by ID
router.get('/:id', async (req, res) => {
  try {
    const item = await Media.findOne({ _id: req.params.id, user: req.userId });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });
    }
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Create a new media item (with duplicate protection)
router.post('/', async (req, res) => {
  try {
    const {
      title, originalTitle, type, genre, year, director,
      cast, imdbRating, personalRating, posterUrl, backdropUrl, trailerUrl,
      summary, status, seasons, episodes, currentSeason, currentEpisode, favorite, personalNotes, privateNote,
      favoriteQuote, moodTags, watchContext, rewatchCount, isPinnedFavorite, isExternalData, imdbId, tmdbId
    } = req.body;

    // Duplicate protection: check current user's existing items by imdbId, tmdbId, or normalized title + year
    const incomingImdb = String(imdbId || '').trim();
    const incomingTmdbKey = tmdbId ? `tmdb_${type === 'series' ? 'tv' : 'movie'}_${tmdbId}` : '';
    const incomingTitleKey = normalizeTitleKey(title);
    const incomingOrigKey = normalizeTitleKey(originalTitle);
    const incomingYear = year ? Number(year) : null;

    const existingUserItems = await Media.find({ user: req.userId })
      .select('_id title originalTitle year imdbId status')
      .lean();

    const duplicateMatch = existingUserItems.find((m) => {
      if (incomingImdb && m.imdbId && m.imdbId === incomingImdb) return true;
      if (incomingTmdbKey && m.imdbId && m.imdbId === incomingTmdbKey) return true;
      const mTitleKey = normalizeTitleKey(m.title);
      const mOrigKey = normalizeTitleKey(m.originalTitle);
      const titleMatches =
        (incomingTitleKey && (mTitleKey === incomingTitleKey || mOrigKey === incomingTitleKey)) ||
        (incomingOrigKey && (mTitleKey === incomingOrigKey || mOrigKey === incomingOrigKey));
      if (!titleMatches) return false;
      // If both have years, require matching year (within 1 year tolerance for release date differences)
      if (incomingYear && m.year) {
        return Math.abs(Number(m.year) - incomingYear) <= 1;
      }
      return true;
    });

    if (duplicateMatch) {
      return res.status(409).json({
        success: false,
        duplicate: true,
        existingId: duplicateMatch._id,
        message: 'Bu yapım zaten listenizde mevcut.',
      });
    }

    const effectiveStatus = status || 'plan_to_watch';
    const safePersonalRating =
      effectiveStatus === 'plan_to_watch' ? 0 : (personalRating !== undefined ? Number(personalRating) || 0 : 0);

    // Handle genre as array if passed as string
    let parsedGenre = genre;
    if (typeof genre === 'string') {
      parsedGenre = genre.split(',').map(g => g.trim()).filter(Boolean);
    }

    // Handle cast as array if passed as string
    let parsedCast = cast;
    if (typeof cast === 'string') {
      parsedCast = cast.split(',').map(c => c.trim()).filter(Boolean);
    }

    const newMedia = new Media({ user: req.userId, 
      title,
      originalTitle,
      type: type || 'movie',
      genre: parsedGenre || [],
      year: year ? Number(year) : undefined,
      director,
      cast: parsedCast || [],
      imdbRating: imdbRating !== undefined ? Number(imdbRating) : 0,
      personalRating: safePersonalRating,
      ratingHistory:
        safePersonalRating > 0
          ? [{ rating: safePersonalRating, ratedAt: new Date() }]
          : [],
      posterUrl,
      backdropUrl: backdropUrl || '',
      trailerUrl,
      summary,
      status: effectiveStatus,
      watchedAt: effectiveStatus === 'watched' ? (req.body.watchedAt ? new Date(req.body.watchedAt) : new Date()) : null,
      seasons: seasons ? Number(seasons) : 1,
      episodes: episodes ? Number(episodes) : 1,
      currentSeason: currentSeason ? Number(currentSeason) : 1,
      currentEpisode: currentEpisode ? Number(currentEpisode) : 1,
      favorite: !!favorite,
      personalNotes,
      notesUpdatedAt: personalNotes && String(personalNotes).trim() ? new Date() : null,
      privateNote: privateNote || '',
      favoriteQuote: favoriteQuote || '',
      moodTags: Array.isArray(moodTags) ? moodTags : [],
      watchContext: watchContext || '',
      rewatchCount: rewatchCount ? Math.max(Number(rewatchCount), 1) : 1,
      isPinnedFavorite: !!isPinnedFavorite,
      isExternalData: !!isExternalData,
      imdbId
    });

    const saved = await newMedia.save();
    res.status(201).json({ success: true, data: saved, media: saved, message: 'Kayıt başarıyla eklendi.' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// PUT: Update an existing media item
router.put('/:id', async (req, res) => {
  try {
    const existing = await Media.findOne({ _id: req.params.id, user: req.userId });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Güncellenecek kayıt bulunamadı.' });
    }

    const updateData = { ...req.body };

    // Track ratingHistory & notesUpdatedAt automatically
    const incomingRating =
      updateData.personalRating !== undefined ? Number(updateData.personalRating) || 0 : undefined;
    const ratingChanged = incomingRating !== undefined && incomingRating > 0 && incomingRating !== (existing.personalRating || 0);
    const notesChanged =
      updateData.personalNotes !== undefined &&
      String(updateData.personalNotes).trim() !== String(existing.personalNotes || '').trim();

    // If it's external data from API, do not allow overwriting official metadata
    if (existing.isExternalData || existing.imdbId) {
      if (updateData.status !== undefined) {
        existing.status = updateData.status;
        if (updateData.status === 'watched' && !existing.watchedAt) {
          existing.watchedAt = updateData.watchedAt ? new Date(updateData.watchedAt) : new Date();
        }
      }
      if (updateData.watchedAt !== undefined) existing.watchedAt = updateData.watchedAt ? new Date(updateData.watchedAt) : null;
      if (incomingRating !== undefined) {
        existing.personalRating = incomingRating;
        if (ratingChanged) {
          if (!Array.isArray(existing.ratingHistory)) existing.ratingHistory = [];
          existing.ratingHistory.push({ rating: incomingRating, ratedAt: new Date() });
        }
      }
      if (updateData.personalNotes !== undefined) {
        existing.personalNotes = updateData.personalNotes;
        if (notesChanged) existing.notesUpdatedAt = new Date();
      }
      if (updateData.privateNote !== undefined) existing.privateNote = updateData.privateNote;
      if (updateData.favoriteQuote !== undefined) existing.favoriteQuote = updateData.favoriteQuote;
      if (updateData.moodTags !== undefined) existing.moodTags = Array.isArray(updateData.moodTags) ? updateData.moodTags : [];
      if (updateData.watchContext !== undefined) existing.watchContext = updateData.watchContext;
      if (updateData.rewatchCount !== undefined) existing.rewatchCount = Math.max(Number(updateData.rewatchCount) || 1, 1);
      if (updateData.isPinnedFavorite !== undefined) existing.isPinnedFavorite = !!updateData.isPinnedFavorite;
      if (updateData.favorite !== undefined) existing.favorite = updateData.favorite;
      if (updateData.currentSeason !== undefined) existing.currentSeason = Number(updateData.currentSeason) || 1;
      if (updateData.currentEpisode !== undefined) existing.currentEpisode = Number(updateData.currentEpisode) || 1;

      const saved = await existing.save();
      return res.json({ success: true, data: saved, media: saved, message: 'Kayıt başarıyla güncellendi.' });
    }

    if (updateData.status === 'watched' && !existing.watchedAt && !updateData.watchedAt) {
      updateData.watchedAt = new Date();
    }
    if (ratingChanged) {
      const prevHist = Array.isArray(existing.ratingHistory) ? existing.ratingHistory : [];
      updateData.ratingHistory = [...prevHist, { rating: incomingRating, ratedAt: new Date() }];
    }
    if (notesChanged) {
      updateData.notesUpdatedAt = new Date();
    }

    if (typeof updateData.genre === 'string') {
      updateData.genre = updateData.genre.split(',').map(g => g.trim()).filter(Boolean);
    }
    if (typeof updateData.cast === 'string') {
      updateData.cast = updateData.cast.split(',').map(c => c.trim()).filter(Boolean);
    }

    const updated = await Media.findOneAndUpdate({ _id: req.params.id, user: req.userId }, updateData, {
      new: true,
      runValidators: true
    });

    res.json({ success: true, data: updated, media: updated, message: 'Kayıt başarıyla güncellendi.' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// PATCH: Toggle favorite
router.patch('/:id/favorite', async (req, res) => {
  try {
    const item = await Media.findOne({ _id: req.params.id, user: req.userId });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });
    }
    item.favorite = !item.favorite;
    await item.save();
    res.json({ success: true, favorite: item.favorite, media: item, message: 'Favori durumu güncellendi.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE: Remove a media item
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Media.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Silinecek kayıt bulunamadı.' });
    }
    res.json({ success: true, message: 'Kayıt başarıyla silindi.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Seed initial sample data if requested or database is empty
router.post('/seed', async (req, res) => {
  try {
    // Only add sample items the user doesn't already have (never deletes user data)
    const existing = await Media.find({ user: req.userId }).select('title').lean();
    const existingTitles = new Set(existing.map((m) => (m.title || '').toLowerCase()));
    const toInsert = sampleMedia
      .filter((m) => !existingTitles.has(m.title.toLowerCase()))
      .map((m) => ({ ...m, user: req.userId }));
    if (toInsert.length === 0) {
      return res.json({ success: true, count: 0, message: 'Örnek içerikler zaten arşivinizde mevcut.' });
    }
    const inserted = await Media.insertMany(toInsert);
    res.json({ success: true, count: inserted.length, message: `${inserted.length} adet örnek film ve dizi arşive eklendi!` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// PATCH: Update Episode Rating/Note/Watched & Progress
router.patch('/:id/episode', async (req, res) => {
  try {
    const { episodeKey, rating, note, toggleWatched, setAsCurrent } = req.body;
    if (!episodeKey) return res.status(400).json({ success: false, message: 'Bölüm anahtarı (S1:E1) zorunludur.' });

    const media = await Media.findOne({ _id: req.params.id, user: req.userId });
    if (!media) return res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });

    if (!media.episodeTrack) {
      media.episodeTrack = new Map();
    }
    
    // Parse season & episode from key (e.g. S1:E4)
    const match = episodeKey.match(/S(\d+):E(\d+)/i);
    const seasonNum = match ? parseInt(match[1]) : 1;
    const epNum = match ? parseInt(match[2]) : 1;

    // Get existing data
    const existing = media.episodeTrack.get(episodeKey) || { rating: null, note: '', watched: false };
    
    let newWatched = existing.watched;
    if (toggleWatched) {
      newWatched = !existing.watched;
    }

    if (setAsCurrent) {
      newWatched = true;
      media.currentSeason = seasonNum;
      media.currentEpisode = epNum;
      media.status = 'watching';
    } else if (newWatched) {
      media.currentSeason = seasonNum;
      media.currentEpisode = epNum;
      if (media.status === 'plan_to_watch') {
        media.status = 'watching';
      }
    }

    media.episodeTrack.set(episodeKey, {
      rating: rating !== undefined ? (rating ? Number(rating) : null) : existing.rating,
      note: note !== undefined ? note : existing.note,
      watched: newWatched,
      updatedAt: new Date()
    });

    await media.save();
    res.json({
      success: true,
      data: media.episodeTrack.get(episodeKey),
      currentSeason: media.currentSeason,
      currentEpisode: media.currentEpisode,
      status: media.status,
      message: 'Bölüm bilgisi kaydedildi.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT: Update a single episode (watched / rating / note) – returns full media
router.put('/:id/episodes/:season/:episode', async (req, res) => {
  try {
    const media = await Media.findOne({ _id: req.params.id, user: req.userId });
    if (!media) return res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });

    const season = parseInt(req.params.season, 10) || 1;
    const episode = parseInt(req.params.episode, 10) || 1;
    const key = `S${season}:E${episode}`;
    const { watched, rating, note } = req.body;

    if (!media.episodeTrack) media.episodeTrack = new Map();
    const existing = media.episodeTrack.get(key) || {};
    const newWatched = watched !== undefined ? !!watched : !!existing.watched;

    media.episodeTrack.set(key, {
      ...existing,
      watched: newWatched,
      rating: rating !== undefined ? (rating ? Number(rating) : null) : existing.rating || null,
      note: note !== undefined ? note : existing.note || '',
      updatedAt: new Date(),
    });

    if (newWatched) {
      media.currentSeason = season;
      media.currentEpisode = episode;
      if (media.status === 'plan_to_watch') media.status = 'watching';
    }

    await media.save();
    res.json({ success: true, media });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH: Set "kaldığın yer" (current position) – returns full media
router.patch('/:id/current-position', async (req, res) => {
  try {
    const media = await Media.findOne({ _id: req.params.id, user: req.userId });
    if (!media) return res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });

    const season = parseInt(req.body.season, 10) || 1;
    const episode = parseInt(req.body.episode, 10) || 1;
    const key = `S${season}:E${episode}`;

    if (!media.episodeTrack) media.episodeTrack = new Map();
    const existing = media.episodeTrack.get(key) || {};
    media.episodeTrack.set(key, { ...existing, watched: true, updatedAt: new Date() });

    media.currentSeason = season;
    media.currentEpisode = episode;
    if (media.status !== 'watched') media.status = 'watching';

    await media.save();
    res.json({ success: true, media });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST: Fetch episode names from TVMaze and store them – returns full media
router.post('/:id/fetch-episodes', async (req, res) => {
  try {
    const media = await Media.findOne({ _id: req.params.id, user: req.userId });
    if (!media) return res.status(404).json({ success: false, message: 'Kayıt bulunamadı.' });

    let showId = null;
    const id = media.imdbId || '';
    try {
      if (id.startsWith('tvm_')) {
        showId = id.replace('tvm_', '');
      } else if (id.startsWith('tt')) {
        const r = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(6000) });
        if (r.ok) showId = (await r.json()).id;
      }
      if (!showId) {
        const q = media.originalTitle || media.title;
        const r = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(6000) });
        if (r.ok) showId = (await r.json()).id;
      }
    } catch (e) {}

    if (!showId) {
      return res.json({ success: false, message: 'Bu dizi için bölüm bilgisi bulunamadı. Bölümleri elle işaretleyebilirsiniz.' });
    }

    const epRes = await fetch(`https://api.tvmaze.com/shows/${showId}/episodes`, { signal: AbortSignal.timeout(8000) });
    if (!epRes.ok) {
      return res.json({ success: false, message: 'Bölüm listesi alınamadı.' });
    }
    const episodes = await epRes.json();
    if (!Array.isArray(episodes) || episodes.length === 0) {
      return res.json({ success: false, message: 'Bölüm listesi boş.' });
    }

    if (!media.episodeTrack) media.episodeTrack = new Map();
    let maxSeason = 1;
    episodes.forEach((ep) => {
      if (!ep.season || !ep.number) return;
      maxSeason = Math.max(maxSeason, ep.season);
      const key = `S${ep.season}:E${ep.number}`;
      const existing = media.episodeTrack.get(key) || {};
      media.episodeTrack.set(key, { watched: false, rating: null, note: '', ...existing, name: ep.name || '' });
    });
    media.seasons = maxSeason;
    media.episodes = episodes.length;
    media.markModified('episodeTrack');

    await media.save();
    res.json({ success: true, media, message: `${episodes.length} bölüm yüklendi.` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.repairBrokenMediaArtworkInDb = repairBrokenMediaArtworkInDb;
module.exports = router;
