const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Media = require('../models/Media');
const User = require('../models/User');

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
const DISCOVER_CACHE_TTL_MS = 15 * 60 * 1000;
const discoverCache = {
  movies: [],
  moviesFetchedAt: 0,
  series: [],
  seriesFetchedAt: 0,
};

// Diverse curated IMDb ID pool for live OMDb discovery (fetched live, cached 15m)
const DISCOVER_MOVIE_IMDB_IDS = [
  'tt15398776', // Oppenheimer (2023)
  'tt15239678', // Dune: Part Two (2024)
  'tt0816692',  // Interstellar (2014)
  'tt6751668',  // Parasite (2019)
  'tt1856101',  // Blade Runner 2049 (2017)
  'tt0114369',  // Se7en (1995)
  'tt1375666',  // Inception (2010)
  'tt14230458', // Poor Things (2023)
  'tt17009710', // Anatomy of a Fall (2023)
  'tt6710474',  // Everything Everywhere All at Once (2022)
  'tt13238346', // Past Lives (2023)
  'tt14849194', // The Holdovers (2023)
  'tt0364569',  // Oldboy (2003)
  'tt0405094',  // The Lives of Others (2006)
  'tt0245429',  // Spirited Away (2001)
  'tt2582802',  // Whiplash (2014)
  'tt2278388',  // The Grand Budapest Hotel (2014)
  'tt1392190',  // Mad Max: Fury Road (2015)
  'tt2543164',  // Arrival (2016)
  'tt1392214',  // Prisoners (2013)
  'tt0443706',  // Zodiac (2007)
  'tt0477348',  // No Country for Old Men (2007)
  'tt0469494',  // There Will Be Blood (2007)
  'tt0118715',  // The Big Lebowski (1998)
  'tt0780504',  // Drive (2011)
  'tt0482571',  // The Prestige (2006)
  'tt0209144',  // Memento (2000)
  'tt1130884',  // Shutter Island (2010)
  'tt0407887',  // The Departed (2006)
  'tt0133093',  // The Matrix (1999)
  'tt0169547',  // American Beauty (1999)
  'tt1663202',  // The Revenant (2015)
  'tt3397884',  // Sicario (2015)
  'tt5013056',  // Dunkirk (2017)
  'tt8579674',  // 1917 (2019)
  'tt10366206', // John Wick: Chapter 4 (2023)
  'tt9362722',  // Spider-Man: Across the Spider-Verse (2023)
  'tt1160419',  // Dune (2021)
  'tt1877830',  // The Batman (2022)
  'tt8946378',  // Knives Out (2019)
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

async function resolveMediaArtwork({ title = '', originalTitle = '', type = 'movie', imdbId = '' }) {
  let posterUrl = '';
  let backdropUrl = '';
  const searchTitle = (originalTitle || title || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
  const tmdbKey = process.env.TMDB_API_KEY;

  // 1. Optional TMDB high-res poster + backdrop
  if (tmdbKey && (imdbId?.startsWith('tt') || searchTitle)) {
    try {
      let item = null;
      if (imdbId && imdbId.startsWith('tt')) {
        const r = await fetch(
          `https://api.themoviedb.org/3/find/${encodeURIComponent(imdbId)}?api_key=${tmdbKey}&external_source=imdb_id`,
          { signal: AbortSignal.timeout(4000) }
        );
        if (r.ok) {
          const d = await r.json();
          item = type === 'series' ? d.tv_results?.[0] || d.movie_results?.[0] : d.movie_results?.[0] || d.tv_results?.[0];
        }
      }
      if (!item && searchTitle) {
        const endpoint = type === 'series' ? 'tv' : 'movie';
        const r = await fetch(
          `https://api.themoviedb.org/3/search/${endpoint}?api_key=${tmdbKey}&query=${encodeURIComponent(searchTitle)}`,
          { signal: AbortSignal.timeout(4000) }
        );
        if (r.ok) {
          const d = await r.json();
          item = d.results?.[0];
        }
      }
      if (item) {
        if (item.poster_path) posterUrl = `https://image.tmdb.org/t/p/w500${item.poster_path}`;
        if (item.backdrop_path) backdropUrl = `https://image.tmdb.org/t/p/w1280${item.backdrop_path}`;
      }
    } catch {}
  }

  // 2. TVMaze for Series (both poster and real widescreen background!)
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

async function loadDiscoverSeriesPool() {
  if (
    discoverCache.series.length >= 24 &&
    Date.now() - discoverCache.seriesFetchedAt < DISCOVER_CACHE_TTL_MS
  ) {
    return discoverCache.series;
  }

  const tmdbKey = process.env.TMDB_API_KEY;
  const collected = [];

  if (tmdbKey) {
    try {
      const r = await fetch(
        `https://api.themoviedb.org/3/trending/tv/week?api_key=${tmdbKey}&language=tr-TR`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (r.ok) {
        const d = await r.json();
        (d.results || []).forEach((s) => {
          if (!s.poster_path) return;
          collected.push({
            title: s.name || s.original_name,
            originalTitle: s.original_name || s.name,
            type: 'series',
            year: s.first_air_date ? parseInt(s.first_air_date.slice(0, 4), 10) : undefined,
            imdbRating: s.vote_average ? Number(s.vote_average.toFixed(1)) : 0,
            posterUrl: `https://image.tmdb.org/t/p/w500${s.poster_path}`,
            backdropUrl: s.backdrop_path
              ? `https://image.tmdb.org/t/p/w1280${s.backdrop_path}`
              : `https://image.tmdb.org/t/p/w780${s.poster_path}`,
            summary: s.overview || '',
            genre: [],
            isExternalData: true,
          });
        });
      }
    } catch {}
  }

  // Always augment with TVMaze real acclaimed shows across multiple pages (keyless & reliable)
  if (collected.length < 30) {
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
      collected.push({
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

async function loadDiscoverMoviesPool() {
  if (
    discoverCache.movies.length >= 18 &&
    Date.now() - discoverCache.moviesFetchedAt < DISCOVER_CACHE_TTL_MS
  ) {
    return discoverCache.movies;
  }

  const tmdbKey = process.env.TMDB_API_KEY;
  const collected = [];

  if (tmdbKey) {
    try {
      const r = await fetch(
        `https://api.themoviedb.org/3/trending/movie/week?api_key=${tmdbKey}&language=tr-TR`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (r.ok) {
        const d = await r.json();
        (d.results || []).forEach((m) => {
          if (!m.poster_path) return;
          collected.push({
            title: m.title || m.original_title,
            originalTitle: m.original_title || m.title,
            type: 'movie',
            year: m.release_date ? parseInt(m.release_date.slice(0, 4), 10) : undefined,
            imdbRating: m.vote_average ? Number(m.vote_average.toFixed(1)) : 0,
            posterUrl: `https://image.tmdb.org/t/p/w500${m.poster_path}`,
            backdropUrl: m.backdrop_path
              ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}`
              : `https://image.tmdb.org/t/p/w780${m.poster_path}`,
            summary: m.overview || '',
            genre: [],
            isExternalData: true,
          });
        });
      }
    } catch {}
  }

  if (collected.length < 18) {
    const sampleIds = shuffleArray(DISCOVER_MOVIE_IMDB_IDS).slice(0, 24);
    const fetched = await Promise.all(
      sampleIds.map(async (imdbId) => {
        try {
          const data = await fetchOmdb(`i=${encodeURIComponent(imdbId)}`);
          if (!data || data.Response !== 'True' || !data.Poster || data.Poster === 'N/A') {
            return null;
          }
          const poster = upgradeOmdbPoster(data.Poster);
          return {
            imdbId: data.imdbID || imdbId,
            title: data.Title,
            originalTitle: data.Title,
            type: 'movie',
            year: parseInt(data.Year, 10) || undefined,
            director: data.Director && data.Director !== 'N/A' ? data.Director : '',
            runtime: data.Runtime && data.Runtime !== 'N/A' ? data.Runtime : '',
            country: data.Country && data.Country !== 'N/A' ? data.Country : '',
            genre:
              data.Genre && data.Genre !== 'N/A'
                ? data.Genre.split(',').map((g) => g.trim()).filter(Boolean)
                : [],
            imdbRating: parseFloat(data.imdbRating) || 0,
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
    fetched.filter(Boolean).forEach((item) => collected.push(item));
  }

  if (collected.length > 0) {
    discoverCache.movies = collected;
    discoverCache.moviesFetchedAt = Date.now();
  }
  return discoverCache.movies;
}

// POST: Auto-repair missing/broken posterUrl & backdropUrl in MongoDB
router.post('/repair-artwork', async (req, res) => {
  try {
    const brokenIds = Array.isArray(req.body?.brokenIds) ? req.body.brokenIds : [];
    const query = {
      user: req.userId,
      $or: [
        { posterUrl: { $in: ['', null, 'N/A'] } },
        { backdropUrl: { $in: ['', null] } },
        { backdropUrl: { $exists: false } },
        ...(brokenIds.length > 0
          ? [{ _id: { $in: brokenIds.filter((id) => mongoose.Types.ObjectId.isValid(id)) } }]
          : []),
      ],
    };

    const candidates = await Media.find(query).limit(8);
    if (candidates.length === 0) {
      return res.json({ success: true, repaired: [] });
    }

    const repairedDocs = [];
    await Promise.all(
      candidates.map(async (doc) => {
        try {
          const isExplicitBroken = brokenIds.includes(String(doc._id));
          let posterNeedsFix = isExplicitBroken || !isValidImageUrl(doc.posterUrl);
          if (!posterNeedsFix && doc.posterUrl) {
            const ok = await verifyImageReachable(doc.posterUrl);
            if (!ok) posterNeedsFix = true;
          }
          const backdropNeedsFix = !isValidImageUrl(doc.backdropUrl);
          if (!posterNeedsFix && !backdropNeedsFix) return;

          const resolved = await resolveMediaArtwork({
            title: doc.title,
            originalTitle: doc.originalTitle,
            type: doc.type,
            imdbId: doc.imdbId,
          });

          let changed = false;
          if (posterNeedsFix && resolved.posterUrl) {
            doc.posterUrl = resolved.posterUrl;
            changed = true;
          }
          if (backdropNeedsFix && (resolved.backdropUrl || doc.posterUrl)) {
            doc.backdropUrl = resolved.backdropUrl || doc.posterUrl;
            changed = true;
          }
          if (changed) {
            await doc.save();
            repairedDocs.push(doc);
          }
        } catch {}
      })
    );

    res.json({ success: true, count: repairedDocs.length, repaired: repairedDocs });
  } catch (error) {
    res.status(500).json({ success: false, repaired: [], message: error.message });
  }
});

// GET: Dynamic Discover Feed (Trending Movies & Series from live external APIs)
router.get('/discover', async (req, res) => {
  try {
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
    res.json({ success: false, movies: [], series: [], message: error.message });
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

// POST: Create a new media item
router.post('/', async (req, res) => {
  try {
    const {
      title, originalTitle, type, genre, year, director,
      cast, imdbRating, personalRating, posterUrl, backdropUrl, trailerUrl,
      summary, status, seasons, episodes, currentSeason, currentEpisode, favorite, personalNotes, privateNote,
      favoriteQuote, moodTags, watchContext, rewatchCount, isPinnedFavorite, isExternalData, imdbId
    } = req.body;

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
      personalRating: personalRating !== undefined ? Number(personalRating) : 0,
      ratingHistory:
        personalRating !== undefined && Number(personalRating) > 0
          ? [{ rating: Number(personalRating), ratedAt: new Date() }]
          : [],
      posterUrl,
      backdropUrl: backdropUrl || '',
      trailerUrl,
      summary,
      status: status || 'plan_to_watch',
      watchedAt: status === 'watched' ? (req.body.watchedAt ? new Date(req.body.watchedAt) : new Date()) : null,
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

module.exports = router;
