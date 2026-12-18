import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Shuffle,
  Heart,
  Star,
  Plus,
  Check,
  X,
  Film,
  Tv,
  Play,
  Layers,
  RefreshCw,
  UserPlus,
  UserCheck,
  MessageSquare,
  SlidersHorizontal,
} from 'lucide-react';
import { communityAPI, episodeAPI, mediaAPI, userAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import HeroSection from './HeroSection';
import UserAvatar from './UserAvatar';
import { hiResPoster, formatRating } from '../utils/poster';

const GENRE_STRIP_PILLS = [
  { key: 'bilim-kurgu', label: 'Bilim Kurgu' },
  { key: 'gerilim', label: 'Gerilim' },
  { key: 'dram', label: 'Dram' },
  { key: 'aksiyon', label: 'Aksiyon' },
  { key: 'suc', label: 'Suç' },
  { key: 'animasyon', label: 'Animasyon' },
  { key: 'korku', label: 'Korku' },
  { key: 'kore', label: 'Kore Yapımları' },
];

const MOOD_ROBOT_PRESETS = [
  {
    id: 'scifi',
    label: 'Beyin Yakan Bilim Kurgu',
    preset: { type: 'movie', genres: ['Bilim Kurgu'], minRating: '7.5', sortBy: 'rating_desc' },
  },
  {
    id: 'thriller',
    label: 'Soluksuz Gerilim',
    preset: { type: 'movie', genres: ['Gerilim'], minRating: '7.0', sortBy: 'popularity_desc' },
  },
  {
    id: 'masterpieces',
    label: '8.0+ Başyapıtlar',
    preset: { type: 'movie', genres: [], minRating: '8.0', sortBy: 'rating_desc' },
  },
  {
    id: 'series',
    label: 'Sürükleyici Diziler',
    preset: { type: 'series', genres: [], minRating: '7.5', sortBy: 'rating_desc' },
  },
  {
    id: 'korean',
    label: 'Kore Sineması',
    preset: { type: 'movie', genres: [], language: 'ko', minRating: '7.5', sortBy: 'rating_desc' },
  },
];

const CURATED_MOVIES_POOL = [
  {
    title: 'Oppenheimer',
    originalTitle: 'Oppenheimer',
    type: 'movie',
    year: 2023,
    director: 'Christopher Nolan',
    runtime: '180 dk',
    genre: ['Dram', 'Tarih', 'Biyografi'],
    imdbRating: 8.4,
    posterUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    summary: 'Atom bombasının geliştirilme süreci ve J. Robert Oppenheimer’ın vicdani hesaplaşması.',
  },
  {
    title: 'Dune: Part Two',
    originalTitle: 'Dune: Part Two',
    type: 'movie',
    year: 2024,
    director: 'Denis Villeneuve',
    runtime: '166 dk',
    genre: ['Bilim Kurgu', 'Macera', 'Dram'],
    imdbRating: 8.6,
    posterUrl: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    summary: 'Paul Atreides, Fremen halkıyla birleşerek ailesini yok edenlere karşı destansı bir yolculuğa çıkar.',
  },
  {
    title: 'Interstellar',
    originalTitle: 'Interstellar',
    type: 'movie',
    year: 2014,
    director: 'Christopher Nolan',
    runtime: '169 dk',
    genre: ['Bilim Kurgu', 'Dram', 'Macera'],
    imdbRating: 8.7,
    posterUrl: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    summary: 'İnsanlığın hayatta kalması için bir solucan deliğinden geçen kaşiflerin zaman ve sevgiyle imtihanı.',
  },
  {
    title: 'Parasite',
    originalTitle: 'Gisaengchung',
    type: 'movie',
    year: 2019,
    director: 'Bong Joon-ho',
    runtime: '132 dk',
    genre: ['Gerilim', 'Dram', 'Komedi'],
    imdbRating: 8.5,
    posterUrl: 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
    summary: 'Yoksul Kim ailesinin varlıklı Park ailesinin hayatına sızmasıyla başlayan keskin bir sınıf taşlaması.',
  },
  {
    title: 'Blade Runner 2049',
    originalTitle: 'Blade Runner 2049',
    type: 'movie',
    year: 2017,
    director: 'Denis Villeneuve',
    runtime: '164 dk',
    genre: ['Bilim Kurgu', 'Noir', 'Dram'],
    imdbRating: 8.0,
    posterUrl: 'https://image.tmdb.org/t/p/w500/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg',
    summary: 'Genç bir blade runner, toplumun kalan düzenini kaosa sürükleyebilecek kadim bir sırrı keşfeder.',
  },
  {
    title: 'Se7en',
    originalTitle: 'Se7en',
    type: 'movie',
    year: 1995,
    director: 'David Fincher',
    runtime: '127 dk',
    genre: ['Suç', 'Gizem', 'Gerilim'],
    imdbRating: 8.6,
    posterUrl: 'https://image.tmdb.org/t/p/w500/6yoghtyTpznpBik8EngEmJskVUO.jpg',
    summary: 'İki dedektif, yedi ölümcül günahı işleyen seri katilin peşine düşer.',
  },
  {
    title: 'Inception',
    originalTitle: 'Inception',
    type: 'movie',
    year: 2010,
    director: 'Christopher Nolan',
    runtime: '148 dk',
    genre: ['Bilim Kurgu', 'Aksiyon', 'Gerilim'],
    imdbRating: 8.8,
    posterUrl: 'https://image.tmdb.org/t/p/w500/ljsZTbVsrQSqZgWeep2B1QiDKuh.jpg',
    summary: 'Rüyaların içine girerek bilinçaltından sır çalan bir hırsız, bu kez bir fikir yerleştirmek zorundadır.',
  },
];

const CURATED_SERIES_POOL = [
  {
    title: 'Succession',
    originalTitle: 'Succession',
    imdbId: 'tt7660850',
    type: 'series',
    year: 2018,
    director: 'Jesse Armstrong',
    seasons: 4,
    episodes: 39,
    genre: ['Dram'],
    imdbRating: 8.9,
    posterUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/454/1135813.jpg',
    summary: 'Medya devi Roy ailesinin acımasız güç ve taht savaşı.',
  },
  {
    title: 'Severance',
    originalTitle: 'Severance',
    imdbId: 'tt11280740',
    type: 'series',
    year: 2022,
    director: 'Ben Stiller',
    seasons: 2,
    episodes: 19,
    genre: ['Bilim Kurgu', 'Gerilim', 'Dram'],
    imdbRating: 8.7,
    posterUrl: 'https://static.tvmaze.com/uploads/images/original_untouched/546/1365934.jpg',
    summary: 'İş ve özel hayat anılarını cerrahi müdahaleyle ayıran gizemli şirket.',
  },
  {
    title: 'Dark',
    originalTitle: 'Dark',
    type: 'series',
    year: 2017,
    director: 'Baran bo Odar',
    seasons: 3,
    episodes: 26,
    genre: ['Bilim Kurgu', 'Gizem', 'Dram'],
    imdbRating: 8.7,
    posterUrl: 'https://image.tmdb.org/t/p/w500/apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg',
    summary: 'Winden kasabasında kaybolan çocuklar, dört ailenin nesiller boyu sakladığı zaman düğümünü açığa çıkarır.',
  },
  {
    title: 'Breaking Bad',
    originalTitle: 'Breaking Bad',
    type: 'series',
    year: 2008,
    director: 'Vince Gilligan',
    seasons: 5,
    episodes: 62,
    genre: ['Suç', 'Dram', 'Gerilim'],
    imdbRating: 9.5,
    posterUrl: 'https://image.tmdb.org/t/p/w500/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg',
    summary: 'Ölümcül bir teşhis alan kimya öğretmeni, ailesinin geleceğini kurtarmak için yeraltı dünyasına adım atar.',
  },
  {
    title: 'The Last of Us',
    originalTitle: 'The Last of Us',
    type: 'series',
    year: 2023,
    director: 'Craig Mazin',
    seasons: 2,
    episodes: 16,
    genre: ['Dram', 'Bilim Kurgu', 'Macera'],
    imdbRating: 8.7,
    posterUrl: 'https://image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrdxqAt2V7JMrne.jpg',
    summary: 'Kıyamet sonrası dünyada Joel, insanlık için umut taşıyan Ellie’yi güvenli bölgeye ulaştırmaya çalışır.',
  },
  {
    title: 'Chernobyl',
    originalTitle: 'Chernobyl',
    type: 'series',
    year: 2019,
    director: 'Johan Renck',
    seasons: 1,
    episodes: 5,
    genre: ['Dram', 'Tarih', 'Gerilim'],
    imdbRating: 9.3,
    posterUrl: 'https://image.tmdb.org/t/p/w500/hlLXt2tOPT6RRnjiUmoxyG1LTFi.jpg',
    summary: '1986 Çernobil nükleer felaketinin ardından gerçeği ortaya çıkarmak için hayatlarını riske atanların hikayesi.',
  },
  {
    title: 'Better Call Saul',
    originalTitle: 'Better Call Saul',
    type: 'series',
    year: 2015,
    director: 'Vince Gilligan',
    seasons: 6,
    episodes: 63,
    genre: ['Suç', 'Dram'],
    imdbRating: 9.0,
    posterUrl: 'https://image.tmdb.org/t/p/w500/fC2HDm5t0kHl7mTm7jxMR31b7by.jpg',
    summary: 'Küçük çaplı bir avukat olan Jimmy McGill’in, acımasız Saul Goodman’a dönüşüm süreci.',
  },
];

const CURATED_COLLECTIONS = [
  {
    id: 'midnight-noir',
    title: "Gece Yarısı Noir'leri",
    subtitle: 'Yağmurlu sokaklar, gölgeler ve ahlaki çıkmazlar',
    tag: 'NOIR & SUÇ',
    mediaType: 'movie',
    items: [
      CURATED_MOVIES_POOL[5],
      CURATED_MOVIES_POOL[4],
      {
        title: 'Drive',
        originalTitle: 'Drive',
        type: 'movie',
        year: 2011,
        director: 'Nicolas Winding Refn',
        genre: ['Suç', 'Dram', 'Noir'],
        imdbRating: 7.8,
        posterUrl: 'https://image.tmdb.org/t/p/w500/602vevIURmpDfzbnv5Ubi6wIkQm.jpg',
        summary: 'Gündüzleri dublörlük, geceleri soygun şoförlüğü yapan gizemli bir adamın hikayesi.',
      },
    ],
  },
  {
    id: 'prestige-series',
    title: 'Prestij Dizi Başyapıtları',
    subtitle: 'Sinema kalitesinde senaryo ve yönetmenlik',
    tag: 'DİZİ SEÇKİSİ',
    mediaType: 'series',
    items: [CURATED_SERIES_POOL[0], CURATED_SERIES_POOL[3], CURATED_SERIES_POOL[5]],
  },
  {
    id: 'mind-bending-scifi',
    title: 'Zihin Bükücü Bilim Kurgu',
    subtitle: 'Zaman paradoksları ve felsefi sorgulamalar',
    tag: 'BİLİM KURGU',
    mediaType: 'all',
    items: [CURATED_MOVIES_POOL[6], CURATED_MOVIES_POOL[2], CURATED_SERIES_POOL[2]],
  },
  {
    id: 'modern-masterpieces',
    title: 'Modern Sinema Başyapıtları',
    subtitle: 'Son yıllara damgasını vuran kült yapımlar',
    tag: 'EDİTÖR SEÇİMİ',
    mediaType: 'movie',
    items: [CURATED_MOVIES_POOL[0], CURATED_MOVIES_POOL[1], CURATED_MOVIES_POOL[3]],
  },
];

// Helper: count watched episodes from episodeTrack
const countWatchedEpisodes = (series) => {
  if (!series?.episodeTrack) return 0;
  return Object.values(series.episodeTrack).filter((ep) => ep && ep.watched).length;
};

const normalizeStripKey = (title) =>
  String(title || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9ğüşıöç]+/gi, ' ')
    .trim();

const HomePage = ({
  items = [],
  featured,
  isInArchive,
  onOpenDetail,
  onAddToArchive,
  onNavigate,
  onUpdateMedia,
  onOpenFilmRobot,
  showToast,
}) => {
  const { user, syncFollowing } = useAuth();
  // Global Segmented Mode: 'all' | 'movie' | 'series'
  const [contentMode, setContentMode] = useState('all');

  const [topReviews, setTopReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [activeCollection, setActiveCollection] = useState(null);
  const [randomPick, setRandomPick] = useState(null);
  const [pickSourceLabel, setPickSourceLabel] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [advancingSeriesId, setAdvancingSeriesId] = useState(null);

  // Dynamic Hero 5-slide showcase synced with contentMode ('all' | 'movie' | 'series')
  const [heroSlides, setHeroSlides] = useState([]);
  const [loadingHero, setLoadingHero] = useState(true);
  const heroCacheRef = useRef({});

  // Dynamic Discover strips from live external API + Shuffle loading state
  const [discoverMovies, setDiscoverMovies] = useState([]);
  const [discoverSeries, setDiscoverSeries] = useState([]);
  const [loadingDiscover, setLoadingDiscover] = useState(false);

  // Additional TMDB Showcase strips (Top Rated Classics + Now Playing / Fresh + Interactive Genre Strip)
  const [showcaseData, setShowcaseData] = useState({
    topRatedMovies: [],
    topRatedSeries: [],
    nowPlayingMovies: [],
    onTheAirSeries: [],
  });
  const [activeGenreKey, setActiveGenreKey] = useState('bilim-kurgu');
  const [genreStripItems, setGenreStripItems] = useState([]);
  const [loadingGenreStrip, setLoadingGenreStrip] = useState(false);
  const genreCacheRef = useRef({});

  const [failedImages, setFailedImages] = useState(() => new Set());
  const repairedTriggeredRef = useRef(false);

  // Social Pulse ("Takip Ettiklerinden Son Hareketler") on HomePage
  const [followingActivities, setFollowingActivities] = useState([]);
  const [suggestedCinephiles, setSuggestedCinephiles] = useState([]);
  const [loadingSocialPulse, setLoadingSocialPulse] = useState(false);
  const [homeFollowBusyId, setHomeFollowBusyId] = useState('');
  const [likedActivityKeys, setLikedActivityKeys] = useState(() => new Set());

  const fetchSocialPulse = async () => {
    if (!user) return;
    setLoadingSocialPulse(true);
    try {
      const res = await userAPI.getFollowingFeed();
      if (res?.success) {
        setFollowingActivities(Array.isArray(res.activities) ? res.activities : []);
        if (Array.isArray(res.suggestedUsers) && res.suggestedUsers.length > 0) {
          setSuggestedCinephiles(res.suggestedUsers.slice(0, 4));
        } else if ((res.activities || []).length === 0) {
          const searchRes = await userAPI.searchUsers('', 4);
          if (searchRes?.success && Array.isArray(searchRes.users)) {
            setSuggestedCinephiles(searchRes.users.slice(0, 4));
          }
        }
      }
    } catch {} finally {
      setLoadingSocialPulse(false);
    }
  };

  useEffect(() => {
    fetchSocialPulse();
  }, [user?._id]);

  const handleHomeQuickFollow = async (targetUser) => {
    if (!user) {
      if (showToast) showToast('Takip etmek için giriş yapmalısın.', 'info');
      return;
    }
    setHomeFollowBusyId(targetUser._id);
    try {
      const res = await userAPI.toggleFollow(targetUser._id);
      if (res?.success) {
        if (syncFollowing && Array.isArray(res.following)) {
          syncFollowing(res.following);
        }
        if (showToast) showToast(res.message, 'info');
        fetchSocialPulse();
      }
    } catch {
      if (showToast) showToast('Takip işlemi sırasında hata oluştu.', 'error');
    } finally {
      setHomeFollowBusyId('');
    }
  };

  const handleLikeHomeActivity = async (act, e) => {
    e.stopPropagation();
    if (!act?.reviewKey) return;
    setLikedActivityKeys((prev) => {
      const next = new Set(prev);
      if (next.has(act.reviewKey)) next.delete(act.reviewKey);
      else next.add(act.reviewKey);
      return next;
    });
    try {
      await communityAPI.toggleLike(act.reviewKey);
    } catch {}
  };

  const moviesScrollerRef = useRef(null);
  const seriesScrollerRef = useRef(null);
  const continueScrollerRef = useRef(null);
  const topRatedScrollerRef = useRef(null);
  const genreScrollerRef = useRef(null);
  const nowPlayingScrollerRef = useRef(null);

  const markImageFailed = (imgKey, mediaId) => {
    setFailedImages((prev) => {
      if (prev.has(imgKey)) return prev;
      const next = new Set(prev);
      next.add(imgKey);
      return next;
    });
    if (mediaId) {
      mediaAPI
        .repairArtwork([mediaId])
        .then((res) => {
          if (res?.success && Array.isArray(res.repaired) && onUpdateMedia) {
            res.repaired.forEach((doc) => onUpdateMedia(doc));
          }
        })
        .catch(() => {});
    }
  };

  const fetchDiscoverFeed = async () => {
    setLoadingDiscover(true);
    try {
      const res = await mediaAPI.discover({ limit: 12 });
      if (res?.success) {
        if (Array.isArray(res.movies) && res.movies.length > 0) {
          setDiscoverMovies(res.movies);
        }
        if (Array.isArray(res.series) && res.series.length > 0) {
          setDiscoverSeries(res.series);
        }
      }
    } catch {
      // keep existing fallback pool
    } finally {
      setLoadingDiscover(false);
    }
  };

  useEffect(() => {
    fetchDiscoverFeed();
    mediaAPI
      .getShowcase()
      .then((res) => {
        if (res?.success) {
          setShowcaseData({
            topRatedMovies: Array.isArray(res.topRatedMovies) ? res.topRatedMovies : [],
            topRatedSeries: Array.isArray(res.topRatedSeries) ? res.topRatedSeries : [],
            nowPlayingMovies: Array.isArray(res.nowPlayingMovies) ? res.nowPlayingMovies : [],
            onTheAirSeries: Array.isArray(res.onTheAirSeries) ? res.onTheAirSeries : [],
          });
        }
      })
      .catch(() => {});
  }, []);

  // Interactive "Türe Göre Keşfet" strip synced with activeGenreKey & contentMode
  useEffect(() => {
    let mounted = true;
    const cacheKey = `${contentMode}_${activeGenreKey}`;
    if (Array.isArray(genreCacheRef.current[cacheKey]) && genreCacheRef.current[cacheKey].length > 0) {
      setGenreStripItems(genreCacheRef.current[cacheKey]);
      setLoadingGenreStrip(false);
      return () => {
        mounted = false;
      };
    }

    setLoadingGenreStrip(true);
    mediaAPI
      .getGenreStrip(activeGenreKey, contentMode)
      .then((res) => {
        if (!mounted) return;
        if (res?.success && Array.isArray(res.items)) {
          genreCacheRef.current[cacheKey] = res.items;
          setGenreStripItems(res.items);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingGenreStrip(false);
      });

    return () => {
      mounted = false;
    };
  }, [activeGenreKey, contentMode]);

  // Fetch live 5-slide TMDB Hero whenever contentMode ('all' | 'movie' | 'series') changes
  useEffect(() => {
    let active = true;
    const cached = heroCacheRef.current[contentMode];
    if (Array.isArray(cached) && cached.length > 0) {
      setHeroSlides(cached);
      setLoadingHero(false);
      return () => {
        active = false;
      };
    }

    setLoadingHero(true);
    mediaAPI
      .getHero(contentMode)
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res.slides) && res.slides.length > 0) {
          heroCacheRef.current[contentMode] = res.slides;
          setHeroSlides(res.slides);
        } else {
          setHeroSlides([]);
        }
      })
      .catch(() => {
        if (active) setHeroSlides([]);
      })
      .finally(() => {
        if (active) setLoadingHero(false);
      });

    return () => {
      active = false;
    };
  }, [contentMode]);

  // Silent one-time background repair for archive items missing posterUrl / backdropUrl
  useEffect(() => {
    if (repairedTriggeredRef.current || items.length === 0) return;
    const needsRepair = items.some((m) => !m.posterUrl || !m.backdropUrl);
    if (!needsRepair) return;
    repairedTriggeredRef.current = true;
    mediaAPI
      .repairArtwork()
      .then((res) => {
        if (res?.success && Array.isArray(res.repaired) && onUpdateMedia) {
          res.repaired.forEach((doc) => onUpdateMedia(doc));
        }
      })
      .catch(() => {});
  }, [items, onUpdateMedia]);

  useEffect(() => {
    let mounted = true;
    setLoadingReviews(true);
    communityAPI
      .getReviews({ sort: 'weekly_top' })
      .then((res) => {
        if (mounted && res.success && Array.isArray(res.reviews)) {
          setTopReviews(res.reviews);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingReviews(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Actively watching series for "İzlemeye Devam Et"
  const activeWatchingSeries = useMemo(() => {
    return items
      .filter((i) => i.type === 'series' && i.status === 'watching')
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  }, [items]);

  // Quick "+1 Bölüm İzledim" handler connected to existing episodeAPI
  const handleQuickNextEpisode = async (series, e) => {
    e.stopPropagation();
    if (!series?._id) return;
    setAdvancingSeriesId(series._id);

    const totalSeasons = Math.max(series.seasons || 1, 1);
    const totalEpisodes = Math.max(series.episodes || 10, 1);
    const epsPerSeason = Math.max(Math.ceil(totalEpisodes / totalSeasons), 1);

    let nextSeason = series.currentSeason || 1;
    let nextEp = (series.currentEpisode || 0) + 1;

    // If current episode wasn't marked watched yet and it's S1 E1 with 0 watched, mark S1 E1
    const watchedCount = countWatchedEpisodes(series);
    if (watchedCount === 0 && (series.currentSeason || 1) === 1 && (series.currentEpisode || 1) === 1) {
      nextSeason = 1;
      nextEp = 1;
    } else if (nextEp > epsPerSeason && nextSeason < totalSeasons) {
      nextSeason += 1;
      nextEp = 1;
    }

    try {
      const res = await episodeAPI.updateEpisode(series._id, nextSeason, nextEp, {
        watched: true,
      });
      if (res.success && res.media) {
        if (onUpdateMedia) onUpdateMedia(res.media);
        if (showToast) {
          showToast(`${series.title}: S${nextSeason} B${nextEp} izlendi olarak işaretlendi!`, 'success');
        }
      }
    } catch {
      if (showToast) showToast('Bölüm güncellenirken hata oluştu.', 'error');
    } finally {
      setAdvancingSeriesId(null);
    }
  };

  // Separate Strip 1: "Öne Çıkan Filmler" (Live Discover API + Strict Dedup)
  const featuredMovies = useMemo(() => {
    const seen = new Set();
    const list = [];
    const pushUnique = (entry) => {
      if (!entry || !entry.title || !entry.posterUrl || entry.type === 'series') return;
      const key = normalizeStripKey(entry.title);
      if (!key || seen.has(key)) return;
      seen.add(key);
      list.push({ ...entry, type: 'movie' });
    };

    // 1. Live dynamic trending/popular movies from external API
    discoverMovies.forEach(pushUnique);

    // 2. Supplement if fewer than 12
    topReviews
      .filter((r) => (r.mediaType || 'movie') === 'movie')
      .forEach((r) =>
        pushUnique({
          _id: r.mediaId,
          title: r.title,
          originalTitle: r.originalTitle,
          type: 'movie',
          year: r.year,
          director: r.director,
          genre: r.genre || [],
          imdbRating: r.imdbRating,
          personalRating: r.personalRating,
          posterUrl: r.posterUrl,
          summary: r.summary,
        })
      );

    [...items]
      .filter((i) => i.type === 'movie' && i.posterUrl && i.status !== 'watched')
      .sort((a, b) => (b.personalRating || b.imdbRating || 0) - (a.personalRating || a.imdbRating || 0))
      .forEach(pushUnique);

    CURATED_MOVIES_POOL.forEach(pushUnique);
    return list.slice(0, 12);
  }, [discoverMovies, items, topReviews]);

  // Separate Strip 2: "Gündemdeki Diziler" (Live Discover API + Strict Dedup)
  const trendingSeries = useMemo(() => {
    const seen = new Set();
    const list = [];
    const pushUnique = (entry) => {
      if (!entry || !entry.title || !entry.posterUrl || entry.type !== 'series') return;
      const key = normalizeStripKey(entry.title);
      if (!key || seen.has(key)) return;
      seen.add(key);
      list.push({ ...entry, type: 'series' });
    };

    // 1. Live dynamic trending/popular series from external API
    discoverSeries.forEach(pushUnique);

    // 2. Supplement if fewer than 12
    topReviews
      .filter((r) => r.mediaType === 'series')
      .forEach((r) =>
        pushUnique({
          _id: r.mediaId,
          title: r.title,
          originalTitle: r.originalTitle,
          type: 'series',
          year: r.year,
          director: r.director,
          genre: r.genre || [],
          imdbRating: r.imdbRating,
          personalRating: r.personalRating,
          posterUrl: r.posterUrl,
          summary: r.summary,
        })
      );

    [...items]
      .filter((i) => i.type === 'series' && i.posterUrl && i.status !== 'watched')
      .sort((a, b) => (b.personalRating || b.imdbRating || 0) - (a.personalRating || a.imdbRating || 0))
      .forEach(pushUnique);

    CURATED_SERIES_POOL.forEach(pushUnique);
    return list.slice(0, 12);
  }, [discoverSeries, items, topReviews]);

  // Active 5-slide Hero list respecting global contentMode ('all' | 'movie' | 'series')
  const activeHeroSlides = useMemo(() => {
    const validLive = (heroSlides || []).filter((s) => s && s.posterUrl && s.backdropUrl);
    if (validLive.length > 0) return validLive.slice(0, 5);

    const pool =
      contentMode === 'movie'
        ? featuredMovies
        : contentMode === 'series'
        ? trendingSeries
        : [...featuredMovies.slice(0, 3), ...trendingSeries.slice(0, 2)];

    const fallbackSlides = pool
      .filter((i) => i && i.posterUrl && (i.backdropUrl || i.posterUrl))
      .map((i) => ({ ...i, backdropUrl: i.backdropUrl || i.posterUrl }))
      .slice(0, 5);

    if (fallbackSlides.length > 0) return fallbackSlides;
    if (featured && featured.posterUrl && featured.backdropUrl) return [featured];
    return [];
  }, [heroSlides, contentMode, featuredMovies, trendingSeries, featured]);

  const heroModeLabel =
    contentMode === 'movie'
      ? 'Haftanın Trend Filmleri'
      : contentMode === 'series'
      ? 'Haftanın Trend Dizileri'
      : 'Haftanın Trendleri · Vitrin';

  // Top Rated Classics & Masterpieces strip (mode-aware)
  const topRatedStrip = useMemo(() => {
    const { topRatedMovies, topRatedSeries } = showcaseData;
    const raw =
      contentMode === 'movie'
        ? topRatedMovies
        : contentMode === 'series'
        ? topRatedSeries
        : (() => {
            const out = [];
            const max = Math.max(topRatedMovies.length, topRatedSeries.length);
            for (let i = 0; i < max; i += 1) {
              if (topRatedMovies[i]) out.push(topRatedMovies[i]);
              if (topRatedSeries[i]) out.push(topRatedSeries[i]);
            }
            return out;
          })();
    const seen = new Set();
    const list = [];
    for (const item of raw) {
      if (!item || !item.title || !item.posterUrl) continue;
      const key = normalizeStripKey(item.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push(item);
      if (list.length >= 14) break;
    }
    return list;
  }, [showcaseData, contentMode]);

  // Now Playing & Fresh Releases strip (mode-aware)
  const nowPlayingStrip = useMemo(() => {
    const { nowPlayingMovies, onTheAirSeries } = showcaseData;
    const raw =
      contentMode === 'movie'
        ? nowPlayingMovies
        : contentMode === 'series'
        ? onTheAirSeries
        : (() => {
            const out = [];
            const max = Math.max(nowPlayingMovies.length, onTheAirSeries.length);
            for (let i = 0; i < max; i += 1) {
              if (nowPlayingMovies[i]) out.push(nowPlayingMovies[i]);
              if (onTheAirSeries[i]) out.push(onTheAirSeries[i]);
            }
            return out;
          })();
    const seen = new Set();
    const list = [];
    for (const item of raw) {
      if (!item || !item.title || !item.posterUrl) continue;
      const key = normalizeStripKey(item.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push(item);
      if (list.length >= 14) break;
    }
    return list;
  }, [showcaseData, contentMode]);

  // Filtered Curated Collections
  const visibleCollections = useMemo(() => {
    if (contentMode === 'all') return CURATED_COLLECTIONS;
    return CURATED_COLLECTIONS.filter(
      (c) => c.mediaType === 'all' || c.mediaType === contentMode
    );
  }, [contentMode]);

  // Filtered Community Reviews
  const featuredReviews = useMemo(() => {
    const filtered =
      contentMode === 'all'
        ? topReviews
        : topReviews.filter((r) => (r.mediaType || 'movie') === contentMode);
    return filtered.slice(0, 3);
  }, [topReviews, contentMode]);

  const scrollTrack = (ref, dir) => {
    ref.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  // "Ne İzlesem?" interactive random picker respecting contentMode
  const handlePickRandom = () => {
    const matchesMode = (i) => contentMode === 'all' || i.type === contentMode;
    const watchlistPool = items.filter((i) => i.status === 'plan_to_watch' && matchesMode(i));
    const archivePool = items.filter(matchesMode);
    const fallbackPool =
      contentMode === 'series'
        ? trendingSeries
        : contentMode === 'movie'
        ? featuredMovies
        : [...featuredMovies, ...trendingSeries];

    let pool = [];
    let sourceLabel = '';

    if (watchlistPool.length > 0) {
      pool = watchlistPool;
      sourceLabel = 'İzleme Listenden Seçildi';
    } else if (archivePool.length > 0) {
      pool = archivePool;
      sourceLabel = 'Kişisel Arşivinden Seçildi';
    } else {
      pool = fallbackPool;
      sourceLabel = 'Vitrinden Önerildi';
    }

    if (pool.length === 0) return;

    setIsSpinning(true);
    setTimeout(() => {
      let candidates = pool;
      if (randomPick && pool.length > 1) {
        candidates = pool.filter((p) => p.title !== randomPick.title);
      }
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      setRandomPick(chosen);
      setPickSourceLabel(sourceLabel);
      setIsSpinning(false);
    }, 260);
  };

  const renderPosterStrip = (title, eyebrow, list, scrollerRef, stripId) => (
    <section className="home-section">
      <div className="home-section-head">
        <div>
          <span className="home-eyebrow mono">{eyebrow}</span>
          <h2 className="home-section-title">{title}</h2>
        </div>
        <div className="home-scroll-controls">
          <button
            type="button"
            className="home-shuffle-pill"
            onClick={fetchDiscoverFeed}
            disabled={loadingDiscover}
            title="Yeni yapımlar getir / Karıştır"
          >
            <RefreshCw size={13} strokeWidth={1.75} className={loadingDiscover ? 'trailer-spin-icon' : ''} />
            <span>Karıştır</span>
          </button>
          <button
            type="button"
            className="home-scroll-arrow"
            onClick={() => scrollTrack(scrollerRef, -1)}
            aria-label="Sola kaydır"
          >
            <ChevronLeft size={18} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className="home-scroll-arrow"
            onClick={() => scrollTrack(scrollerRef, 1)}
            aria-label="Sağa kaydır"
          >
            <ChevronRight size={18} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="home-popular-track" ref={scrollerRef}>
        {list.map((item, idx) => {
          const score = formatRating(item.personalRating) || formatRating(item.imdbRating);
          const saved = isInArchive(item);
          const imgKey = `${stripId}-${item._id || item.imdbId || item.title}`;
          const isBroken = !item.posterUrl || failedImages.has(imgKey);
          return (
            <article
              key={`${stripId}-${item.imdbId || item._id || item.title}-${idx}`}
              className="home-popular-card"
              onClick={() => onOpenDetail(item)}
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onOpenDetail(item)}
            >
              <div className="home-popular-poster-wrap">
                <span className="home-rank-badge mono">{String(idx + 1).padStart(2, '0')}</span>
                {!isBroken ? (
                  <img
                    src={hiResPoster(item.posterUrl, 'w500')}
                    alt={item.title}
                    loading="lazy"
                    className="home-popular-poster"
                    onError={() => markImageFailed(imgKey, item._id)}
                  />
                ) : (
                  <div className="poster-safe-fallback">
                    {item.type === 'series' ? <Tv size={24} strokeWidth={1.4} /> : <Film size={24} strokeWidth={1.4} />}
                    <span>{item.title}</span>
                  </div>
                )}
                <div className="home-popular-overlay">
                  <button
                    type="button"
                    className={`home-quick-add ${saved ? 'is-saved' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!saved) onAddToArchive(item);
                    }}
                    title={saved ? 'Arşivinde mevcut' : 'İzleme listesine ekle'}
                  >
                    {saved ? <Check size={14} strokeWidth={2} /> : <Plus size={14} strokeWidth={2} />}
                  </button>
                </div>
              </div>
              <div className="home-popular-meta">
                <h3 className="home-popular-title" title={item.title}>{item.title}</h3>
                <div className="home-popular-sub mono">
                  <span>{item.year || '—'}</span>
                  {score && (
                    <span className="home-popular-rating">
                      <Star size={11} fill="currentColor" strokeWidth={0} /> {score}
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );

  const modeSwitcherCapsule = (
    <div className="global-segmented-control" role="tablist" aria-label="İçerik türü modu">
      <button
        type="button"
        role="tab"
        aria-selected={contentMode === 'all'}
        className={`seg-btn ${contentMode === 'all' ? 'active' : ''}`}
        onClick={() => setContentMode('all')}
      >
        <Layers size={14} strokeWidth={1.6} /> Tümü
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={contentMode === 'movie'}
        className={`seg-btn ${contentMode === 'movie' ? 'active' : ''}`}
        onClick={() => setContentMode('movie')}
      >
        <Film size={14} strokeWidth={1.6} /> Filmler
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={contentMode === 'series'}
        className={`seg-btn ${contentMode === 'series' ? 'active' : ''}`}
        onClick={() => setContentMode('series')}
      >
        <Tv size={14} strokeWidth={1.6} /> Diziler
      </button>
    </div>
  );

  return (
    <div className="home-showcase">
      {/* 1. SINEMATIK 5'Lİ HERO SLIDER (Doğrudan Navbar altında, yüzen mod seçici ile) */}
      <HeroSection
        slides={activeHeroSlides}
        label={heroModeLabel}
        isInArchive={isInArchive}
        loading={loadingHero}
        topOverlay={modeSwitcherCapsule}
        onOpenDetail={onOpenDetail}
        onAddToList={(m) =>
          onAddToArchive({
            ...m,
            note: m.quote ? `Topluluk seçimi (${m.quoteAuthor}): "${m.quote}"` : '',
          })
        }
      />

      <div className="view-shell home-wide-shell home-sections-stack">
        {/* 3. İZLEMEYE DEVAM ET (SADECE DİZİLER — Tümü ve Diziler modunda her zaman erişilebilir) */}
        {(contentMode === 'all' || contentMode === 'series') && (
          <section className="home-section">
            <div className="home-section-head">
              <div>
                <span className="home-eyebrow mono">AKTİF DİZİ TAKİBİ</span>
                <h2 className="home-section-title">İzlemeye Devam Et</h2>
              </div>
              {activeWatchingSeries.length > 0 && (
                <div className="home-scroll-controls">
                  <button
                    type="button"
                    className="home-scroll-arrow"
                    onClick={() => scrollTrack(continueScrollerRef, -1)}
                    aria-label="Sola kaydır"
                  >
                    <ChevronLeft size={18} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    className="home-scroll-arrow"
                    onClick={() => scrollTrack(continueScrollerRef, 1)}
                    aria-label="Sağa kaydır"
                  >
                    <ChevronRight size={18} strokeWidth={1.5} />
                  </button>
                </div>
              )}
            </div>

            {activeWatchingSeries.length === 0 ? (
              <div className="continue-empty-strip">
                <div className="continue-empty-left">
                  <Tv size={18} strokeWidth={1.6} className="continue-empty-icon" />
                  <span>
                    Şu an <strong>İzleniyor</strong> durumunda aktif bir dizin yok. Bir diziyi başlattığında kaldığın sezon/bölüm burada takip edilir.
                  </span>
                </div>
                <button
                  type="button"
                  className="cine-btn cine-btn-ghost"
                  onClick={() => onNavigate('archive', 'series')}
                >
                  Dizilerime Git
                </button>
              </div>
            ) : (
              <div className="continue-watching-track" ref={continueScrollerRef}>
                {activeWatchingSeries.map((series) => {
                  const watched = countWatchedEpisodes(series);
                  const total = Math.max(series.episodes || series.seasons * 10 || 10, watched, 1);
                  const pct = Math.min(Math.round((watched / total) * 100), 100);
                  const curS = series.currentSeason || 1;
                  const curE = series.currentEpisode || 1;
                  const isBusy = advancingSeriesId === series._id;

                  return (
                    <article
                      key={series._id}
                      className="continue-series-card"
                      onClick={() => onOpenDetail(series)}
                    >
                      <div className="continue-poster-wrap">
                        {series.posterUrl && !failedImages.has(`cont-${series._id}`) ? (
                          <img
                            src={hiResPoster(series.posterUrl, 'w342')}
                            alt={series.title}
                            className="continue-poster"
                            loading="lazy"
                            onError={() => markImageFailed(`cont-${series._id}`, series._id)}
                          />
                        ) : (
                          <div className="continue-poster-fallback">
                            <Tv size={20} />
                          </div>
                        )}
                      </div>

                      <div className="continue-body">
                        <div className="continue-top-row">
                          <span className="continue-pos-badge mono">
                            S{curS} B{curE}
                          </span>
                          <span className="continue-pct mono">%{pct}</span>
                        </div>

                        <h3 className="continue-title">{series.title}</h3>
                        <span className="continue-sub mono">
                          {watched} / {total} bölüm izlendi
                        </span>

                        <div className="continue-progress-track">
                          <div
                            className="continue-progress-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <button
                          type="button"
                          className="continue-plus-btn"
                          disabled={isBusy}
                          onClick={(e) => handleQuickNextEpisode(series, e)}
                        >
                          <Play size={12} fill="currentColor" strokeWidth={0} />
                          <span>{isBusy ? 'Kaydediliyor...' : '+1 Bölüm'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 4. AYRI ŞERİT 1: ÖNE ÇIKAN FİLMLER */}
        {(contentMode === 'all' || contentMode === 'movie') &&
          renderPosterStrip('Öne Çıkan Filmler', 'SİNEMA VİTRİNİ', featuredMovies, moviesScrollerRef, 'movies')}

        {/* 5. AYRI ŞERİT 2: GÜNDEMDEKİ DİZİLER */}
        {(contentMode === 'all' || contentMode === 'series') &&
          renderPosterStrip('Gündemdeki Diziler', 'DİZİ SEÇKİSİ', trendingSeries, seriesScrollerRef, 'series')}

        {/* 5.1. TÜM ZAMANLARIN EN İYİLERİ (KLASİKLER & BAŞYAPITLAR) */}
        {topRatedStrip.length > 0 &&
          renderPosterStrip(
            contentMode === 'movie'
              ? 'Tüm Zamanların En İyi Filmleri'
              : contentMode === 'series'
              ? 'Tüm Zamanların En İyi Dizileri'
              : 'Tüm Zamanların En İyileri (Klasikler & Başyapıtlar)',
            'BAŞYAPITLAR',
            topRatedStrip,
            topRatedScrollerRef,
            'top-rated'
          )}

        {/* 5.2. TÜRE GÖRE KEŞFET (İNTERAKTİF ŞERİT) */}
        <section className="home-section">
          <div className="home-section-head home-genre-strip-head">
            <div className="home-genre-title-row">
              <div>
                <span className="home-eyebrow mono">TÜRE GÖRE VİTRİN</span>
                <h2 className="home-section-title">Türe Göre Keşfet</h2>
              </div>
              <div className="home-genre-pills-bar" role="tablist" aria-label="Tür seçici">
                {GENRE_STRIP_PILLS.map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    role="tab"
                    aria-selected={activeGenreKey === g.key}
                    className={`home-genre-pill ${activeGenreKey === g.key ? 'active' : ''}`}
                    onClick={() => {
                      setActiveGenreKey(g.key);
                      if (genreScrollerRef.current) {
                        genreScrollerRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                      }
                    }}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="home-scroll-controls">
              <button
                type="button"
                className="home-scroll-arrow"
                onClick={() => scrollTrack(genreScrollerRef, -1)}
                aria-label="Sola kaydır"
              >
                <ChevronLeft size={18} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                className="home-scroll-arrow"
                onClick={() => scrollTrack(genreScrollerRef, 1)}
                aria-label="Sağa kaydır"
              >
                <ChevronRight size={18} strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {loadingGenreStrip && genreStripItems.length === 0 ? (
            <div className="home-popular-track">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="home-popular-card">
                  <div className="home-popular-poster-wrap cine-shimmer" />
                </div>
              ))}
            </div>
          ) : (
            <div className="home-popular-track" ref={genreScrollerRef}>
              {genreStripItems.map((item, idx) => {
                const score = formatRating(item.personalRating) || formatRating(item.imdbRating);
                const saved = isInArchive(item);
                const imgKey = `genre-${activeGenreKey}-${item.imdbId || item._id || item.title}`;
                const isBroken = !item.posterUrl || failedImages.has(imgKey);
                return (
                  <article
                    key={`genre-${activeGenreKey}-${item.imdbId || item.title}-${idx}`}
                    className="home-popular-card"
                    onClick={() => onOpenDetail(item)}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && onOpenDetail(item)}
                  >
                    <div className="home-popular-poster-wrap">
                      <span className="home-rank-badge mono">{String(idx + 1).padStart(2, '0')}</span>
                      {!isBroken ? (
                        <img
                          src={hiResPoster(item.posterUrl, 'w500')}
                          alt={item.title}
                          loading="lazy"
                          className="home-popular-poster"
                          onError={() => markImageFailed(imgKey, item._id)}
                        />
                      ) : (
                        <div className="poster-safe-fallback">
                          {item.type === 'series' ? <Tv size={24} strokeWidth={1.4} /> : <Film size={24} strokeWidth={1.4} />}
                          <span>{item.title}</span>
                        </div>
                      )}
                      <div className="home-popular-overlay">
                        <button
                          type="button"
                          className={`home-quick-add ${saved ? 'is-saved' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!saved) onAddToArchive(item);
                          }}
                          title={saved ? 'Arşivinde mevcut' : 'İzleme listesine ekle'}
                        >
                          {saved ? <Check size={14} strokeWidth={2} /> : <Plus size={14} strokeWidth={2} />}
                        </button>
                      </div>
                    </div>
                    <div className="home-popular-meta">
                      <h3 className="home-popular-title" title={item.title}>{item.title}</h3>
                      <div className="home-popular-sub mono">
                        <span>{item.year || '—'}</span>
                        {score && (
                          <span className="home-popular-rating">
                            <Star size={11} fill="currentColor" strokeWidth={0} /> {score}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 5.3. YAKINDA & VİZYONDAKİLER */}
        {nowPlayingStrip.length > 0 &&
          renderPosterStrip(
            contentMode === 'series' ? 'Yeni & Güncel Diziler' : 'Yakında & Vizyondakiler',
            'GÜNCEL VİTRİN',
            nowPlayingStrip,
            nowPlayingScrollerRef,
            'now-playing'
          )}

        {/* 5.5. TAKİP ETTİKLERİNDEN SON HAREKETLER (SOSYAL NABIZ) */}
        {user && (
          <section className="home-section">
            <div className="home-section-head">
              <div>
                <span className="home-eyebrow mono">SOSYAL NABIZ</span>
                <h2 className="home-section-title">Takip Ettiklerinden Son Hareketler</h2>
              </div>
              <button
                type="button"
                className="home-see-all-btn"
                onClick={() => onNavigate('community')}
              >
                Topluluğa Git <ArrowRight size={15} strokeWidth={1.5} />
              </button>
            </div>

            {loadingSocialPulse ? (
              <div className="home-pulse-grid">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="home-pulse-card cine-shimmer" style={{ minHeight: 112 }} />
                ))}
              </div>
            ) : followingActivities.length > 0 ? (
              <div className="home-pulse-grid">
                {followingActivities.slice(0, 6).map((act) => {
                  const isMedia = act.kind === 'media' && act.media;
                  const poster = isMedia
                    ? act.media.posterUrl
                    : act.collection?.previewPosters?.[0] || '';
                  const pulseKey = `pulse-${act.id}`;
                  const isLiked = act.reviewKey && likedActivityKeys.has(act.reviewKey);
                  return (
                    <article
                      key={act.id}
                      className="home-pulse-card"
                      onClick={() => (isMedia ? onOpenDetail(act.media) : onNavigate('community'))}
                    >
                      <div className="home-pulse-poster-wrap">
                        {poster && !failedImages.has(pulseKey) ? (
                          <img
                            src={hiResPoster(poster, 'w342')}
                            alt={isMedia ? act.media.title : act.collection?.title || 'Koleksiyon'}
                            className="home-pulse-poster"
                            loading="lazy"
                            onError={() => markImageFailed(pulseKey, isMedia ? act.media._id : null)}
                          />
                        ) : (
                          <div className="poster-safe-fallback is-mini">
                            <Film size={16} />
                          </div>
                        )}
                      </div>

                      <div className="home-pulse-body">
                        <div className="home-pulse-user">
                          <UserAvatar user={act.user} size="sm" />
                          <span className="home-pulse-text">
                            <strong>{act.user?.username || 'Üye'}</strong>,{' '}
                            <em className="home-pulse-target">
                              {isMedia ? act.media.title : act.collection?.title}
                            </em>{' '}
                            {act.actionLabel}
                          </span>
                        </div>

                        {isMedia && act.media.personalNotes && (
                          <p className="home-pulse-quote">“{act.media.personalNotes}”</p>
                        )}

                        <div className="home-pulse-footer">
                          {isMedia && act.media.personalRating > 0 && (
                            <span className="home-pulse-score mono">
                              <Star size={11} fill="currentColor" strokeWidth={0} />{' '}
                              {Number(act.media.personalRating).toFixed(1)}/10
                            </span>
                          )}
                          <div className="home-pulse-actions">
                            {act.reviewKey && (
                              <button
                                type="button"
                                className={`home-pulse-action-btn ${isLiked ? 'is-liked' : ''}`}
                                onClick={(e) => handleLikeHomeActivity(act, e)}
                                title="Beğen"
                              >
                                <Heart size={12} fill={isLiked ? 'currentColor' : 'none'} />
                                <span>{isLiked ? 'Beğendin' : 'Beğen'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              className="home-pulse-action-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isMedia) onOpenDetail(act.media);
                                else onNavigate('community');
                              }}
                            >
                              <MessageSquare size={12} />
                              <span>Yanıtla</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="home-pulse-discover-box">
                <div className="home-pulse-discover-head">
                  <p>
                    Henüz kimseyi takip etmiyorsun — bu üyeleri keşfet ve ne izlediklerini anında gör.
                  </p>
                </div>
                <div className="home-pulse-suggest-grid">
                  {suggestedCinephiles.map((su) => {
                    const isFol = (user?.following || []).some((id) => String(id) === String(su._id));
                    return (
                      <div key={su._id} className="home-suggest-user-card">
                        <UserAvatar user={su} size="md" />
                        <div className="home-suggest-user-meta">
                          <strong>{su.username}</strong>
                          <span className="mono">
                            {su.mediaCount || 0} yapım · {su.reviewCount || 0} inceleme
                          </span>
                        </div>
                        <button
                          type="button"
                          className={`uf-follow-btn ${isFol ? 'is-following' : ''}`}
                          disabled={homeFollowBusyId === su._id}
                          onClick={() => handleHomeQuickFollow(su)}
                        >
                          {isFol ? <UserCheck size={13} /> : <UserPlus size={13} />}
                          <span>{isFol ? 'Takip Ediliyor' : 'Takip Et'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 6. KÜRASYON / ÖNE ÇIKAN LİSTELER */}
        <section className="home-section">
          <div className="home-section-head">
            <div>
              <span className="home-eyebrow mono">EDİTORYAL KOLEKSİYONLAR</span>
              <h2 className="home-section-title">Kürasyon & Öne Çıkan Listeler</h2>
            </div>
          </div>

          <div className="home-curation-grid">
            {visibleCollections.map((col) => {
              const isSelected = activeCollection?.id === col.id;
              return (
                <article
                  key={col.id}
                  className={`home-curation-card ${isSelected ? 'is-active' : ''}`}
                  onClick={() => setActiveCollection(isSelected ? null : col)}
                >
                  <div className="curation-poster-stack" aria-hidden="true">
                    {col.items.slice(0, 3).map((m, i) => {
                      const cKey = `cur-${col.id}-${m.title}`;
                      return (
                        <div key={m.title} className={`curation-mini-poster pos-${i}`}>
                          {m.posterUrl && !failedImages.has(cKey) ? (
                            <img
                              src={hiResPoster(m.posterUrl, 'w342')}
                              alt={m.title}
                              loading="lazy"
                              onError={() => markImageFailed(cKey, m._id)}
                            />
                          ) : (
                            <div className="poster-safe-fallback is-mini">
                              <Film size={16} strokeWidth={1.5} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="curation-info">
                    <span className="curation-tag mono">{col.tag}</span>
                    <h3 className="curation-title">{col.title}</h3>
                    <p className="curation-sub">{col.subtitle}</p>
                    <div className="curation-footer mono">
                      <span>{col.items.length} YAPIM</span>
                      <span className="curation-link">
                        İncele <ArrowRight size={13} strokeWidth={1.5} />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {activeCollection && (
            <div className="curation-expanded-panel">
              <div className="curation-expanded-head">
                <div>
                  <span className="curation-tag mono">{activeCollection.tag}</span>
                  <h3>{activeCollection.title}</h3>
                </div>
                <button
                  type="button"
                  className="curation-close-btn"
                  onClick={() => setActiveCollection(null)}
                  title="Kapat"
                >
                  <X size={16} strokeWidth={1.5} />
                </button>
              </div>
              <div className="curation-expanded-items">
                {activeCollection.items.map((m) => {
                  const saved = isInArchive(m);
                  return (
                    <div
                      key={m.title}
                      className="curation-expanded-item"
                      onClick={() => onOpenDetail(m)}
                    >
                      {m.posterUrl && !failedImages.has(`curexp-${m.title}`) ? (
                        <img
                          src={hiResPoster(m.posterUrl, 'w342')}
                          alt={m.title}
                          className="curation-expanded-poster"
                          onError={() => markImageFailed(`curexp-${m.title}`, m._id)}
                        />
                      ) : (
                        <div className="curation-expanded-poster poster-safe-fallback is-mini">
                          <Film size={18} />
                        </div>
                      )}
                      <div className="curation-expanded-meta">
                        <h4>{m.title}</h4>
                        <span className="mono">
                          {m.director} · {m.year} · IMDb {m.imdbRating}
                        </span>
                        <p>{m.summary}</p>
                        <button
                          type="button"
                          className={`cine-btn-subtle-add ${saved ? 'is-saved' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!saved) onAddToArchive(m);
                          }}
                          disabled={saved}
                        >
                          {saved ? (
                            <>
                              <Check size={13} /> Listende
                            </>
                          ) : (
                            <>
                              <Plus size={13} /> İzleme Listeme Ekle
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 7. TOPLULUKTAN ÖNE ÇIKAN İNCELEMELER */}
        <section className="home-section">
          <div className="home-section-head">
            <div>
              <span className="home-eyebrow mono">TOPLULUK GÜNDEMİ</span>
              <h2 className="home-section-title">Topluluktan Öne Çıkan İncelemeler</h2>
            </div>
            <button
              type="button"
              className="home-see-all-btn"
              onClick={() => onNavigate('community')}
            >
              Tümünü Gör <ArrowRight size={15} strokeWidth={1.5} />
            </button>
          </div>

          {loadingReviews ? (
            <div className="home-reviews-grid">
              {[0, 1, 2].map((i) => (
                <div key={i} className="home-review-card cine-shimmer" style={{ minHeight: 190 }} />
              ))}
            </div>
          ) : featuredReviews.length === 0 ? (
            <div className="home-reviews-empty">
              <Film size={24} strokeWidth={1.5} />
              <p>Bu kategoride henüz öne çıkan bir topluluk incelemesi yok.</p>
              <button
                type="button"
                className="cine-btn cine-btn-ghost"
                onClick={() => onNavigate('community')}
              >
                Topluluğu Keşfet
              </button>
            </div>
          ) : (
            <div className="home-reviews-grid">
              {featuredReviews.map((rev) => (
                <article
                  key={rev.reviewKey}
                  className="home-review-card"
                  onClick={() =>
                    onOpenDetail({
                      _id: rev.mediaId,
                      title: rev.title,
                      originalTitle: rev.originalTitle,
                      type: rev.mediaType || 'movie',
                      year: rev.year,
                      director: rev.director,
                      genre: rev.genre || [],
                      imdbRating: rev.imdbRating,
                      personalRating: rev.personalRating,
                      posterUrl: rev.posterUrl,
                      summary: rev.summary,
                    })
                  }
                >
                  <div className="home-review-top">
                    {rev.posterUrl && !failedImages.has(`rev-${rev.reviewKey}`) ? (
                      <img
                        src={hiResPoster(rev.posterUrl, 'w342')}
                        alt={rev.title}
                        className="home-review-thumb"
                        onError={() => markImageFailed(`rev-${rev.reviewKey}`, rev.mediaId)}
                      />
                    ) : (
                      <div className="home-review-thumb-fallback">
                        <Film size={18} />
                      </div>
                    )}
                    <div className="home-review-film-meta">
                      <h3 className="home-review-film-title">{rev.title}</h3>
                      <div className="home-review-sub mono">
                        {rev.year && <span>{rev.year}</span>}
                        {rev.personalRating > 0 && (
                          <span className="home-review-score">
                            <Star size={11} fill="currentColor" strokeWidth={0} />{' '}
                            {Number(rev.personalRating).toFixed(1)}/10
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <blockquote className="home-review-quote">“{rev.text}”</blockquote>

                  <div className="home-review-footer">
                    <div className="home-review-author">
                      <UserAvatar user={rev.user} size="sm" />
                      <span>{rev.user?.username || 'Üye'}</span>
                    </div>
                    <span className="home-review-likes mono">
                      <Heart size={12} strokeWidth={1.5} /> {rev.likesCount || 0}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* 8. MODUNA GÖRE FİLM ROBOTU BANDI */}
        <section className="home-section">
          <div className="mood-robot-banner">
            <div className="mood-robot-top">
              <div className="mood-robot-copy">
                <span className="mood-robot-eyebrow mono">
                  <Sparkles size={13} strokeWidth={1.8} />
                  MODUNA GÖRE FİLM ROBOTU
                </span>
                <h2 className="mood-robot-title">Bu akşam ne izleyeceğine karar veremedin mi?</h2>
                <p className="mood-robot-desc">
                  Ruh haline göre hızlı bir mod seç veya Film Robotu ile tür, yıl, dil ve puana göre nokta atışı yapım keşfet.
                </p>
              </div>

              <div className="mood-robot-cta-group">
                {onOpenFilmRobot && (
                  <button
                    type="button"
                    className="cine-btn cine-btn-primary mood-robot-main-btn"
                    onClick={() => onOpenFilmRobot(null)}
                  >
                    <SlidersHorizontal size={16} strokeWidth={2} />
                    <span>Film Robotu&apos;nu Aç</span>
                  </button>
                )}
                <button
                  type="button"
                  className="cine-btn cine-btn-ghost mood-robot-shuffle-btn"
                  onClick={handlePickRandom}
                  disabled={isSpinning}
                >
                  <Shuffle size={15} strokeWidth={1.75} className={isSpinning ? 'wtw-spin' : ''} />
                  <span>{randomPick ? 'Başka Öner' : 'Rastgele Seç'}</span>
                </button>
              </div>
            </div>

            <div className="mood-robot-pills">
              {MOOD_ROBOT_PRESETS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="mood-robot-pill"
                  onClick={() => (onOpenFilmRobot ? onOpenFilmRobot(m.preset) : handlePickRandom())}
                >
                  <Sparkles size={13} strokeWidth={1.7} />
                  <span>{m.label}</span>
                  <ArrowRight size={13} strokeWidth={1.7} className="mood-pill-arrow" />
                </button>
              ))}
            </div>
          </div>

          {randomPick && (
            <div className="wtw-result-card">
              <div className="wtw-result-poster-wrap" onClick={() => onOpenDetail(randomPick)}>
                {randomPick.posterUrl && !failedImages.has(`wtw-${randomPick.title}`) ? (
                  <img
                    src={hiResPoster(randomPick.posterUrl, 'w342')}
                    alt={randomPick.title}
                    className="wtw-result-poster"
                    onError={() => markImageFailed(`wtw-${randomPick.title}`, randomPick._id)}
                  />
                ) : (
                  <div className="wtw-result-poster-fallback">
                    <Film size={24} />
                  </div>
                )}
              </div>

              <div className="wtw-result-body">
                <span className="wtw-source-tag mono">{pickSourceLabel}</span>
                <h3 className="wtw-result-title">{randomPick.title}</h3>
                <div className="wtw-result-meta mono">
                  {randomPick.director && <span>{randomPick.director}</span>}
                  {randomPick.year && <span>{randomPick.year}</span>}
                  <span>{randomPick.type === 'series' ? 'Dizi' : 'Film'}</span>
                  {formatRating(randomPick.imdbRating) && (
                    <span className="wtw-imdb">IMDb {formatRating(randomPick.imdbRating)}</span>
                  )}
                </div>
                {randomPick.summary && <p className="wtw-result-summary">{randomPick.summary}</p>}
                <div className="wtw-result-actions">
                  <button
                    type="button"
                    className="cine-btn cine-btn-primary"
                    onClick={() => onOpenDetail(randomPick)}
                  >
                    Detayları Gör
                  </button>
                  <button
                    type="button"
                    className="cine-btn cine-btn-ghost"
                    onClick={handlePickRandom}
                  >
                    <Shuffle size={14} strokeWidth={1.5} /> Tekrar Çek
                  </button>
                  <button
                    type="button"
                    className="wtw-dismiss"
                    onClick={() => setRandomPick(null)}
                    title="Kapat"
                  >
                    <X size={16} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default HomePage;
