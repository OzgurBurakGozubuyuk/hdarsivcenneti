import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Star,
  Check,
  Bookmark,
  Heart,
  Lock,
  Save,
  MessageSquare,
  Send,
  Play,
  Film,
  Tv,
  Share2,
  ListOrdered,
  Pencil,
  Clock,
  Globe,
  Calendar,
  User as UserIcon,
  RefreshCw,
  Award,
  X,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { communityAPI, episodeAPI, mediaAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import { hiResPoster, formatRating } from '../utils/poster';

const SIMILAR_FALLBACK_POOL = [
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
    summary: 'İnsanlığın yıldızlar arasında yeni bir yuva arayışı ve zamanla imtihanı.',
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
    title: 'Dark',
    originalTitle: 'Dark',
    type: 'series',
    year: 2017,
    director: 'Baran bo Odar',
    runtime: '60 dk',
    genre: ['Bilim Kurgu', 'Gizem', 'Dram'],
    imdbRating: 8.7,
    posterUrl: 'https://image.tmdb.org/t/p/w500/apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg',
    summary: 'Winden kasabasında kaybolan çocuklar, dört ailenin nesiller boyu sakladığı zaman düğümünü açığa çıkarır.',
  },
];

const MediaDetailPage = ({
  item,
  allItems = [],
  onBack,
  onOpenDetail,
  onUpsertMediaAction,
  onOpenEdit,
  onOpenEpisodeTracker,
  onRecommend,
  onMediaSynced,
  showToast,
}) => {
  const { user } = useAuth();

  // Find live synced copy in user's archive if it exists (strips parenthetical translations)
  const archiveMatch = useMemo(() => {
    if (!item) return null;
    const norm = (s) =>
      String(s || '')
        .toLowerCase()
        .replace(/\([^)]*\)/g, '')
        .replace(/[^a-z0-9ğüşıöç]+/gi, ' ')
        .trim();
    const t = norm(item.title);
    const o = norm(item.originalTitle);
    return (
      allItems.find((m) => {
        if (item._id && m._id === item._id) return true;
        if (item.imdbId && m.imdbId && m.imdbId === item.imdbId) return true;
        const mt = norm(m.title);
        const mo = norm(m.originalTitle);
        if (t && (mt === t || mo === t)) return true;
        if (o && (mt === o || mo === o)) return true;
        return false;
      }) || null
    );
  }, [item, allItems]);

  // Merged display object (preferring live archive fields for user state)
  const media = useMemo(() => {
    if (!item) return null;
    return archiveMatch ? { ...item, ...archiveMatch } : item;
  }, [item, archiveMatch]);

  const [bgError, setBgError] = useState(false);
  const [posterError, setPosterError] = useState(false);
  const [isPlayingTrailer, setIsPlayingTrailer] = useState(false);
  const [thumbQuality, setThumbQuality] = useState('maxres'); // 'maxres' -> 'hq' -> 'fallback'
  const [enrichedData, setEnrichedData] = useState(null);
  const [isEnriching, setIsEnriching] = useState(() =>
    Boolean(item?.title && !item?.trailerYoutubeId && !item?.trailerUrl)
  );
  const [settledEnrichKey, setSettledEnrichKey] = useState('');
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [failedCastPhotos, setFailedCastPhotos] = useState(() => new Set());
  const [externalSimilar, setExternalSimilar] = useState([]);
  const [failedSimilarImgs, setFailedSimilarImgs] = useState(() => new Set());

  // Merge enriched data from OMDB/TVMaze seamlessly on top of base media
  const fullMedia = useMemo(() => {
    if (!media) return null;
    if (!enrichedData) return media;
    return {
      ...media,
      ...enrichedData,
      // Always keep live user archive state
      _id: media._id,
      status: media.status,
      favorite: media.favorite,
      personalRating: media.personalRating,
      personalNotes: media.personalNotes,
      privateNote: media.privateNote,
      ratingHistory: media.ratingHistory,
      episodeTrack: media.episodeTrack,
      posterUrl: media.posterUrl || enrichedData.posterUrl,
      summary:
        enrichedData.summary && enrichedData.summary.length > (media.summary || '').length
          ? enrichedData.summary
          : media.summary,
    };
  }, [media, enrichedData]);

  // Interactive quick-action states (explicit save for rating)
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);
  const [busyAction, setBusyAction] = useState('');

  // Auto-fetched TVMaze episode names (works even for non-archived series)
  const [fetchedEpNames, setFetchedEpNames] = useState({});
  const [fetchedTotals, setFetchedTotals] = useState({ seasons: 0, episodes: 0 });

  // Private personal note state
  const [privateNote, setPrivateNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Community reviews for this title
  const [titleReviews, setTitleReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(0);
  const [submittingReview, setSubmittingReview] = useState(false);

  // Series Episode Tracking inline state
  const [activeSeason, setActiveSeason] = useState(1);
  const [openEpNoteKey, setOpenEpNoteKey] = useState(null);
  const [epNoteDrafts, setEpNoteDrafts] = useState({});
  const [syncingEpisodes, setSyncingEpisodes] = useState(false);
  const [busyEpKey, setBusyEpKey] = useState('');

  // Sync local inputs whenever media changes
  useEffect(() => {
    if (!media) return;
    setBgError(false);
    setPosterError(false);
    setIsPlayingTrailer(false);
    setThumbQuality('maxres');
    setEnrichedData(null);
    setSummaryExpanded(false);
    setFailedCastPhotos(new Set());
    setPrivateNote(media.privateNote || '');
    setReviewText(archiveMatch?.personalNotes || '');
    setReviewRating(archiveMatch?.personalRating || 0);
    setSelectedRating(Number(archiveMatch?.personalRating) || 0);
    setActiveSeason(archiveMatch?.currentSeason || 1);
    setOpenEpNoteKey(null);
  }, [media?._id, media?.title, archiveMatch?.privateNote, archiveMatch?.personalNotes, archiveMatch?.personalRating]);

  const currentMediaKey = `${media?._id || ''}|${media?.title || ''}`;

  // Auto-enrich missing rich metadata, actor portraits & trailerYoutubeId from backend (cached in MongoDB)
  useEffect(() => {
    if (!media?.title) {
      setIsEnriching(false);
      setSettledEnrichKey(currentMediaKey);
      return;
    }
    const cachedCast = Array.isArray(media.castDetails) ? media.castDetails : [];
    const hasCastPhotos = cachedCast.some((c) => c && c.photoUrl);
    const hasTrailer = Boolean(media.trailerYoutubeId || media.trailerUrl);
    const alreadyRich = media.enrichedAt && hasCastPhotos && cachedCast.length > 3 && hasTrailer;
    if (alreadyRich) {
      setIsEnriching(false);
      setSettledEnrichKey(currentMediaKey);
      return;
    }

    let mounted = true;
    setIsEnriching(true);
    mediaAPI
      .enrich({
        id: archiveMatch?._id || '',
        title: media.title,
        originalTitle: media.originalTitle || '',
        imdbId: media.imdbId || '',
        type: media.type || 'movie',
      })
      .then((res) => {
        if (mounted && res.success && res.enriched) {
          setEnrichedData(res.enriched);
          if (res.media && onMediaSynced) {
            onMediaSynced(res.media);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) {
          setIsEnriching(false);
          setSettledEnrichKey(currentMediaKey);
        }
      });

    return () => {
      mounted = false;
    };
  }, [currentMediaKey, media?.title, media?.originalTitle, media?.imdbId, media?.type, media?.enrichedAt, media?.trailerYoutubeId, archiveMatch?._id]);

  // Auto-load real TVMaze episode names whenever a Series Detail Page opens
  useEffect(() => {
    if (!media || media.type !== 'series' || !media.title) {
      setFetchedEpNames({});
      setFetchedTotals({ seasons: 0, episodes: 0 });
      return;
    }
    let mounted = true;
    episodeAPI
      .getSeriesEpisodes({
        title: media.title,
        originalTitle: media.originalTitle || '',
        imdbId: media.imdbId || '',
      })
      .then((res) => {
        if (mounted && res.success && res.episodes) {
          setFetchedEpNames(res.episodes);
          if (res.totalSeasons || res.totalEpisodes) {
            setFetchedTotals({
              seasons: res.totalSeasons || 0,
              episodes: res.totalEpisodes || 0,
            });
          }
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [media?.type, media?.title, media?.originalTitle, media?.imdbId]);

  // Fetch community reviews for this title
  const fetchTitleReviews = useCallback(async () => {
    if (!media?.title) return;
    setLoadingReviews(true);
    try {
      const res = await communityAPI.getTitleReviews({
        title: media.title,
        originalTitle: media.originalTitle || '',
        imdbId: media.imdbId || '',
      });
      if (res.success && Array.isArray(res.reviews)) {
        setTitleReviews(res.reviews);
      }
    } catch (err) {
      console.error('Error fetching title reviews:', err);
    } finally {
      setLoadingReviews(false);
    }
  }, [media?.title, media?.originalTitle, media?.imdbId]);

  useEffect(() => {
    fetchTitleReviews();
  }, [fetchTitleReviews]);

  if (!fullMedia) return null;

  // Format runtime nicely (e.g. "180 min" -> "3s 0dk")
  const formatPrettyRuntime = (rt) => {
    if (!rt) return '';
    const m = String(rt).match(/(\d+)/);
    if (!m) return rt;
    const mins = parseInt(m[1], 10);
    if (isNaN(mins) || mins < 60) return `${mins} dk`;
    const h = Math.floor(mins / 60);
    const rem = mins % 60;
    return `${h}s ${rem}dk`;
  };

  // Format IMDb votes compactly (e.g. "750,420" -> "750B oy", "1,240,000" -> "1.2M oy")
  const formatVotesCompact = (votesStr) => {
    if (!votesStr) return '';
    const num = parseInt(String(votesStr).replace(/[^0-9]/g, ''), 10);
    if (!num) return '';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M oy`;
    if (num >= 1000) return `${Math.round(num / 1000)}B oy`;
    return `${num} oy`;
  };

  // Community average rating for this title
  const communityAvg = useMemo(() => {
    const rated = titleReviews.filter((r) => Number(r.personalRating) > 0);
    if (rated.length === 0) return null;
    const avg = rated.reduce((acc, r) => acc + Number(r.personalRating), 0) / rated.length;
    return { score: avg.toFixed(1), count: rated.length };
  }, [titleReviews]);

  // Unified cast list (prefer rich castDetails with photos & characters, fallback to cast string array)
  const displayCast = useMemo(() => {
    if (Array.isArray(fullMedia.castDetails) && fullMedia.castDetails.length > 0) {
      return fullMedia.castDetails.slice(0, 12);
    }
    if (Array.isArray(fullMedia.cast) && fullMedia.cast.length > 0) {
      return fullMedia.cast.slice(0, 12).map((name) => ({ name, character: '', photoUrl: '' }));
    }
    return [];
  }, [fullMedia.castDetails, fullMedia.cast]);

  const isSeries = fullMedia.type === 'series';
  const isWatched = archiveMatch?.status === 'watched';
  const isWatchlist = archiveMatch?.status === 'plan_to_watch';
  const isFavorite = !!archiveMatch?.favorite;
  const currentRating = Number(archiveMatch?.personalRating) || 0;
  const displayRating = hoverRating || selectedRating || currentRating;
  const ratingHistory = Array.isArray(archiveMatch?.ratingHistory) ? archiveMatch.ratingHistory : [];
  const hasUnsavedRating = selectedRating > 0 && selectedRating !== currentRating;

  const prettyRuntime = formatPrettyRuntime(fullMedia.runtime);
  const compactVotes = formatVotesCompact(fullMedia.imdbVotes);
  const posterSrc = fullMedia.posterUrl ? hiResPoster(fullMedia.posterUrl, 'w780') : '';
  const backdropSrc = fullMedia.posterUrl ? hiResPoster(fullMedia.posterUrl, 'w1280') : '';
  const imdb = formatRating(fullMedia.imdbRating);

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('tr-TR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  // Resolve YouTube Trailer ID (preferring cached trailerYoutubeId, falling back to trailerUrl regex)
  const trailerYoutubeId = useMemo(() => {
    if (fullMedia.trailerYoutubeId) return fullMedia.trailerYoutubeId;
    if (!fullMedia.trailerUrl) return '';
    const match = String(fullMedia.trailerUrl).match(
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=)|youtube-nocookie\.com\/embed\/)([\w-]{11})/
    );
    return match ? match[1] : '';
  }, [fullMedia.trailerYoutubeId, fullMedia.trailerUrl]);

  // Facade thumbnail URL with automatic fallback chain (maxresdefault -> hqdefault -> backdrop/poster)
  const trailerCoverUrl = useMemo(() => {
    if (trailerYoutubeId) {
      if (thumbQuality === 'maxres') return `https://i.ytimg.com/vi/${trailerYoutubeId}/maxresdefault.jpg`;
      if (thumbQuality === 'hq') return `https://i.ytimg.com/vi/${trailerYoutubeId}/hqdefault.jpg`;
    }
    return backdropSrc || posterSrc || '';
  }, [trailerYoutubeId, thumbQuality, backdropSrc, posterSrc]);

  // Quick Action Handler (updates existing MongoDB record or creates it seamlessly)
  const triggerAction = async (actionKey, payload, successMsg) => {
    if (!onUpsertMediaAction) return;
    setBusyAction(actionKey);
    try {
      await onUpsertMediaAction(media, archiveMatch, payload, successMsg);
    } finally {
      setBusyAction('');
    }
  };

  // Save Private Note
  const handleSavePrivateNote = async (e) => {
    e.preventDefault();
    setSavingNote(true);
    try {
      await onUpsertMediaAction(
        media,
        archiveMatch,
        { privateNote },
        'Kişisel notun kaydedildi!'
      );
    } finally {
      setSavingNote(false);
    }
  };

  // Publish Community Review directly from Detail Page
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('İnceleme yazmak için giriş yapmalısınız.', 'info');
      return;
    }
    const clean = reviewText.trim();
    if (!clean) {
      showToast('Lütfen bir inceleme metni yazın.', 'info');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await communityAPI.postTitleReview({
        mediaData: media,
        text: clean,
        personalRating: reviewRating || currentRating || 0,
      });
      if (res.success) {
        showToast('Topluluk incelemen yayınlandı!', 'success');
        if (res.media && onMediaSynced) {
          onMediaSynced(res.media);
        }
        fetchTitleReviews();
      } else {
        showToast(res.message || 'İnceleme yayınlanamadı.', 'error');
      }
    } catch (err) {
      showToast('İnceleme gönderilirken hata oluştu.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Like a community review
  const handleToggleLike = async (rev) => {
    if (!user) {
      showToast('Beğenmek için giriş yapmalısınız.', 'info');
      return;
    }
    const prevLiked = rev.likedByMe;
    const prevCount = rev.likesCount;

    setTitleReviews((prev) =>
      prev.map((r) =>
        r.reviewKey === rev.reviewKey
          ? {
              ...r,
              likedByMe: !prevLiked,
              likesCount: !prevLiked ? prevCount + 1 : Math.max(prevCount - 1, 0),
            }
          : r
      )
    );

    try {
      const res = await communityAPI.toggleLike(rev.reviewKey);
      if (res.success) {
        setTitleReviews((prev) =>
          prev.map((r) =>
            r.reviewKey === rev.reviewKey
              ? { ...r, likedByMe: res.liked, likesCount: res.likesCount }
              : r
          )
        );
      }
    } catch {
      setTitleReviews((prev) =>
        prev.map((r) =>
          r.reviewKey === rev.reviewKey
            ? { ...r, likedByMe: prevLiked, likesCount: prevCount }
            : r
        )
      );
    }
  };

  // Fetch real similar titles from external API (6 distinct items excluding current title)
  useEffect(() => {
    if (!media?.title) {
      setExternalSimilar([]);
      return;
    }
    let mounted = true;
    setFailedSimilarImgs(new Set());
    mediaAPI
      .getSimilar({
        title: media.title,
        originalTitle: media.originalTitle || '',
        imdbId: media.imdbId || '',
        type: media.type || 'movie',
        genres: Array.isArray(media.genre) ? media.genre.join(',') : '',
        director: media.director || '',
        limit: 6,
      })
      .then((res) => {
        if (mounted && res?.success && Array.isArray(res.items)) {
          setExternalSimilar(res.items);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [media?._id, media?.title, media?.imdbId, media?.type]);

  // Compute "Benzer Yapımlar" (6 distinct posters, prioritizing external API similar titles)
  const similarItems = useMemo(() => {
    const normalizeKey = (t) =>
      String(t || '')
        .toLowerCase()
        .replace(/\([^)]*\)/g, '')
        .replace(/[^a-z0-9ğüşıöç]+/gi, ' ')
        .trim();

    const myGenres = new Set((media.genre || []).map((g) => g.toLowerCase().trim()));
    const seen = new Set(
      [normalizeKey(media.title), normalizeKey(media.originalTitle)].filter(Boolean)
    );
    const result = [];

    const tryAdd = (candidate) => {
      if (!candidate || !candidate.title || !candidate.posterUrl) return false;
      if (media.imdbId && candidate.imdbId && candidate.imdbId === media.imdbId) return false;
      const key = normalizeKey(candidate.title);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      result.push(candidate);
      return true;
    };

    // 1. Live external API similar recommendations first
    externalSimilar.forEach(tryAdd);

    // 2. Supplement up to 6 if needed from archive + fallback pool
    if (result.length < 6) {
      const scored = [];
      const consider = (candidate) => {
        if (!candidate || !candidate.title || !candidate.posterUrl) return;
        const key = normalizeKey(candidate.title);
        if (!key || seen.has(key)) return;
        const candGenres = (candidate.genre || []).map((g) => g.toLowerCase().trim());
        let overlap = 0;
        candGenres.forEach((g) => {
          if (myGenres.has(g)) overlap += 1;
        });
        scored.push({
          item: candidate,
          overlap,
          rating: candidate.imdbRating || candidate.personalRating || 0,
        });
      };

      allItems.forEach(consider);
      SIMILAR_FALLBACK_POOL.forEach(consider);
      scored.sort((a, b) => b.overlap - a.overlap || b.rating - a.rating);
      for (const s of scored) {
        if (result.length >= 6) break;
        tryAdd(s.item);
      }
    }

    return result.slice(0, 6);
  }, [media.genre, media.title, media.originalTitle, media.imdbId, externalSimilar, allItems]);

  // Series-specific computed metrics & episode handlers
  const totalSeasons = Math.max(media.seasons || media.totalSeasons || 0, fetchedTotals.seasons || 0, 1);
  const seasonNumbers = Array.from({ length: totalSeasons }, (_, i) => i + 1);
  const episodeTrack = archiveMatch?.episodeTrack || {};

  const totalWatchedEpisodes = useMemo(() => {
    return Object.values(episodeTrack).filter((ep) => ep && ep.watched).length;
  }, [episodeTrack]);

  const totalEpisodesCount = useMemo(() => {
    const trackedTotal = Object.keys(episodeTrack).length;
    return Math.max(
      media.episodes || media.totalEpisodes || 0,
      fetchedTotals.episodes || 0,
      trackedTotal,
      totalSeasons * 8
    );
  }, [media.episodes, media.totalEpisodes, fetchedTotals.episodes, episodeTrack, totalSeasons]);

  const seriesProgressPct = Math.min(
    Math.round((totalWatchedEpisodes / Math.max(totalEpisodesCount, 1)) * 100),
    100
  );

  // Determine series ongoing/ended badge
  const isSeriesEnded =
    archiveMatch?.status === 'watched' ||
    (media.year && Number(media.year) <= new Date().getFullYear() - 3 && totalSeasons >= 1);

  const activeSeasonEpisodeNumbers = useMemo(() => {
    const allKeys = [...Object.keys(episodeTrack), ...Object.keys(fetchedEpNames)];
    const keysForSeason = allKeys.filter((k) => {
      const m = k.match(/S(\d+):E(\d+)/i);
      return m && parseInt(m[1], 10) === activeSeason;
    });
    let epCount = Math.max(Math.ceil(totalEpisodesCount / totalSeasons), 1);
    if (keysForSeason.length > 0) {
      const maxEp = Math.max(
        ...keysForSeason.map((k) => {
          const m = k.match(/S\d+:E(\d+)/i);
          return m ? parseInt(m[1], 10) : 0;
        })
      );
      epCount = Math.max(maxEp, 1);
    }
    return Array.from({ length: Math.min(epCount, 50) }, (_, i) => i + 1);
  }, [episodeTrack, fetchedEpNames, activeSeason, totalEpisodesCount, totalSeasons]);

  const ensureArchiveSeriesId = async () => {
    if (archiveMatch?._id) return archiveMatch._id;
    const created = await onUpsertMediaAction(
      media,
      null,
      { status: 'watching' },
      `"${media.title}" dizi takibi için arşivine eklendi!`
    );
    return created?._id || null;
  };

  const handleToggleEpisodeWatched = async (seasonNum, epNum) => {
    const epKey = `S${seasonNum}:E${epNum}`;
    setBusyEpKey(epKey);
    try {
      const mediaId = await ensureArchiveSeriesId();
      if (!mediaId) return;
      const existing = episodeTrack[epKey] || {};
      const newWatched = !existing.watched;
      const res = await episodeAPI.updateEpisode(mediaId, seasonNum, epNum, {
        watched: newWatched,
        rating: existing.rating,
        note: existing.note,
      });
      if (res.success && res.media && onMediaSynced) {
        onMediaSynced(res.media);
        showToast(
          newWatched ? `S${seasonNum} B${epNum} izlendi olarak işaretlendi.` : `S${seasonNum} B${epNum} işareti kaldırıldı.`,
          'info'
        );
      }
    } catch {
      showToast('Bölüm güncellenirken hata oluştu.', 'error');
    } finally {
      setBusyEpKey('');
    }
  };

  const handleSaveEpisodeNote = async (seasonNum, epNum) => {
    const epKey = `S${seasonNum}:E${epNum}`;
    setBusyEpKey(epKey);
    try {
      const mediaId = await ensureArchiveSeriesId();
      if (!mediaId) return;
      const existing = episodeTrack[epKey] || {};
      const noteText = epNoteDrafts[epKey] !== undefined ? epNoteDrafts[epKey] : existing.note || '';
      const res = await episodeAPI.updateEpisode(mediaId, seasonNum, epNum, {
        watched: existing.watched !== undefined ? existing.watched : true,
        rating: existing.rating,
        note: noteText.trim(),
      });
      if (res.success && res.media && onMediaSynced) {
        onMediaSynced(res.media);
        showToast(`S${seasonNum} B${epNum} bölüm notun kaydedildi!`, 'success');
        setOpenEpNoteKey(null);
      }
    } catch {
      showToast('Bölüm notu kaydedilirken hata oluştu.', 'error');
    } finally {
      setBusyEpKey('');
    }
  };

  const handleSyncEpisodesFromTVMaze = async () => {
    setSyncingEpisodes(true);
    try {
      const mediaId = await ensureArchiveSeriesId();
      if (!mediaId) return;
      const res = await episodeAPI.fetchEpisodes(mediaId);
      if (res.success && res.media && onMediaSynced) {
        onMediaSynced(res.media);
        showToast('Bölüm isimleri TVMaze üzerinden senkronize edildi!', 'success');
      } else {
        showToast(res.message || 'Bölüm isimleri bulunamadı.', 'info');
      }
    } catch {
      showToast('Bölümler çekilirken hata oluştu.', 'error');
    } finally {
      setSyncingEpisodes(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="detail-page">
      {/* =================================================
          1. ÜST SİNEMATİK ALAN (Full-Bleed Backdrop + 3-Col)
         ================================================= */}
      <section className="detail-hero-band">
        {/* Full-bleed backdrop melting into #0D0D0F */}
        <div className="detail-backdrop-wrap" aria-hidden="true">
          {backdropSrc && !bgError && (
            <img
              src={backdropSrc}
              alt=""
              className="detail-backdrop-img"
              onError={() => setBgError(true)}
            />
          )}
          <div className="detail-backdrop-fade" />
        </div>

        <div className="view-shell detail-hero-inner">
          {/* Top Back Bar */}
          <div className="detail-top-nav">
            <button type="button" className="detail-back-pill" onClick={onBack}>
              <ArrowLeft size={15} strokeWidth={1.75} />
              <span>Geri Dön</span>
            </button>

            <div className="detail-top-right-pills">
              {isSeries && archiveMatch && onOpenEpisodeTracker && (
                <button
                  type="button"
                  className="detail-mini-action"
                  onClick={() => onOpenEpisodeTracker(archiveMatch)}
                >
                  <ListOrdered size={14} strokeWidth={1.6} /> Bölüm Takibi
                </button>
              )}
              {archiveMatch && onOpenEdit && (
                <button
                  type="button"
                  className="detail-mini-action"
                  onClick={() => onOpenEdit(archiveMatch)}
                >
                  <Pencil size={13} strokeWidth={1.6} /> Düzenle
                </button>
              )}
              {onRecommend && (
                <button
                  type="button"
                  className="detail-mini-action"
                  onClick={() => onRecommend(media)}
                >
                  <Share2 size={13} strokeWidth={1.6} /> Arkadaşına Öner
                </button>
              )}
            </div>
          </div>

          {/* 3-Column Hero Content: Left Poster | Center Meta | Right Quick Action Panel */}
          <div className="detail-hero-grid">
            {/* LEFT: 2:3 Crisp Poster */}
            <div className="detail-poster-col">
              <div className="detail-poster-frame">
                {posterSrc && !posterError ? (
                  <img
                    src={posterSrc}
                    alt={fullMedia.title}
                    className="detail-poster-img"
                    onError={() => setPosterError(true)}
                  />
                ) : (
                  <div className="detail-poster-fallback">
                    <Film size={36} strokeWidth={1.25} />
                    <span>{fullMedia.title}</span>
                  </div>
                )}
              </div>
            </div>

            {/* CENTER: Title, Prominent Meta, Score Badges, Full Synopsis & Trailer Button */}
            <div className="detail-info-col">
              <div className="detail-type-row mono">
                <span className="detail-type-badge">
                  {isSeries ? <Tv size={12} /> : <Film size={12} />}
                  {isSeries ? 'DİZİ' : 'FİLM'}
                </span>
                {isSeries && (
                  <span className={`detail-series-status ${isSeriesEnded ? 'is-ended' : 'is-ongoing'}`}>
                    {isSeriesEnded ? 'FİNAL YAPTI' : 'DEVAM EDİYOR'}
                  </span>
                )}
                {isSeries && (
                  <span className="detail-season-info">
                    {totalSeasons} Sezon · {totalEpisodesCount} Bölüm
                  </span>
                )}
                {fullMedia.rated && (
                  <span className="detail-rated-pill">{fullMedia.rated}</span>
                )}
              </div>

              <h1 className="detail-main-title">{fullMedia.title}</h1>
              {fullMedia.tagline && (
                <p className="detail-tagline">“{fullMedia.tagline}”</p>
              )}
              {fullMedia.originalTitle &&
                fullMedia.originalTitle.toLowerCase() !== fullMedia.title.toLowerCase() && (
                  <p className="detail-orig-title">{fullMedia.originalTitle}</p>
                )}

              {/* Legible Technical Metadata Row */}
              <div className="detail-tech-meta detail-tech-meta-lg mono">
                {fullMedia.year && (
                  <span>
                    <Calendar size={14} strokeWidth={1.6} /> {fullMedia.year}
                  </span>
                )}
                {prettyRuntime && (
                  <span>
                    <Clock size={14} strokeWidth={1.6} /> {prettyRuntime}
                  </span>
                )}
                {fullMedia.director && (
                  <span>
                    <UserIcon size={14} strokeWidth={1.6} /> {fullMedia.director}
                  </span>
                )}
                {fullMedia.country && (
                  <span>
                    <Globe size={14} strokeWidth={1.6} /> {fullMedia.country}
                  </span>
                )}
              </div>

              {/* Prominent Score Badges Strip (IMDb + Rotten Tomatoes + Metascore + Community Avg) */}
              <div className="detail-scores-strip">
                {imdb && (
                  <div className="score-pill-imdb">
                    <span className="imdb-tag">IMDb</span>
                    <strong className="mono">{imdb}</strong>
                    <span className="score-denom mono">/10</span>
                    {compactVotes && <span className="score-votes mono">· {compactVotes}</span>}
                  </div>
                )}

                {fullMedia.rottenTomatoes && (
                  <div className="score-pill-rt mono" title="Rotten Tomatoes">
                    <span className="rt-dot" />
                    <strong>{fullMedia.rottenTomatoes}</strong>
                    <small>RT</small>
                  </div>
                )}

                {fullMedia.metascore && (
                  <div className="score-pill-meta mono" title="Metascore">
                    <span className="meta-square">{fullMedia.metascore}</span>
                    <small>Metascore</small>
                  </div>
                )}

                {communityAvg && (
                  <div className="score-pill-community mono" title="hdarşivcenneti Topluluk Ortalaması">
                    <Star size={13} fill="currentColor" strokeWidth={0} />
                    <strong>{communityAvg.score}</strong>
                    <small>Topluluk ({communityAvg.count})</small>
                  </div>
                )}
              </div>

              {/* Genre Tags */}
              {Array.isArray(fullMedia.genre) && fullMedia.genre.length > 0 && (
                <div className="detail-genre-row">
                  {fullMedia.genre.map((g) => (
                    <span key={g} className="detail-genre-tag">
                      {g}
                    </span>
                  ))}
                </div>
              )}

              {/* Expandable Synopsis (Default 3-line clamp + Devamını Oku / Daha Az Göster) */}
              {fullMedia.summary && (
                <div className="detail-summary-wrap">
                  <p
                    className={`detail-summary-text detail-summary-full ${
                      !summaryExpanded && fullMedia.summary.length > 180 ? 'is-clamped' : ''
                    }`}
                  >
                    {fullMedia.summary}
                  </p>
                  {fullMedia.summary.length > 180 && (
                    <button
                      type="button"
                      className="summary-toggle-btn"
                      onClick={() => setSummaryExpanded((prev) => !prev)}
                    >
                      <span>{summaryExpanded ? 'Daha Az Göster' : 'Devamını Oku'}</span>
                      {summaryExpanded ? (
                        <ChevronUp size={15} strokeWidth={2} />
                      ) : (
                        <ChevronDown size={15} strokeWidth={2} />
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT: Quick Action Panel (Connected to MongoDB APIs) */}
            <aside className="detail-action-panel">
              <div className="action-panel-head">
                <span className="action-panel-label mono">SENİN DEĞERLENDİRMEN</span>
                <span className="action-panel-score mono">
                  {displayRating > 0 ? (
                    <>
                      <strong>{displayRating}</strong>
                      <small>/10</small>
                    </>
                  ) : (
                    <small>Puansız</small>
                  )}
                </span>
              </div>

              {/* Interactive 1-10 Rating Scale (Select first, then explicitly Save) */}
              <div
                className="detail-rating-scale"
                onMouseLeave={() => setHoverRating(0)}
                role="group"
                aria-label="1'den 10'a puan seç"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                  const isFilled = num <= displayRating;
                  return (
                    <button
                      key={num}
                      type="button"
                      className={`rating-num-btn mono ${isFilled ? 'is-filled' : ''}`}
                      onMouseEnter={() => setHoverRating(num)}
                      onClick={() => setSelectedRating(num)}
                      title={`${num} puan seç`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className={`cine-btn ${hasUnsavedRating ? 'cine-btn-primary' : 'cine-btn-ghost'} rating-save-btn`}
                disabled={!selectedRating || selectedRating === currentRating || busyAction === 'rating'}
                onClick={() =>
                  triggerAction(
                    'rating',
                    { personalRating: selectedRating, status: archiveMatch?.status || 'watched' },
                    `${media.title} için ${selectedRating}/10 puanın tarih damgasıyla kaydedildi!`
                  )
                }
              >
                <Save size={14} strokeWidth={1.75} />
                <span>
                  {busyAction === 'rating'
                    ? 'Kaydediliyor...'
                    : hasUnsavedRating
                    ? `Puanı Kaydet (${selectedRating}/10)`
                    : currentRating > 0
                    ? `Kayıtlı Puan: ${currentRating}/10`
                    : 'Puan Seç ve Kaydet'}
                </span>
              </button>

              {/* Rating History with Date & Time */}
              {ratingHistory.length > 0 && (
                <div className="rating-history-box">
                  <span className="rating-history-label mono">PUAN GEÇMİŞİ</span>
                  <div className="rating-history-list">
                    {[...ratingHistory].reverse().slice(0, 4).map((h, idx) => (
                      <div key={idx} className="rating-history-row mono">
                        <span className="rh-date">{formatDateTime(h.ratedAt)}</span>
                        <span className="rh-score">★ {h.rating}/10</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="action-panel-divider" />

              {/* Compact 3-in-a-row Status & Favorite Pill Buttons */}
              <div className="detail-action-buttons-row">
                <button
                  type="button"
                  className={`detail-compact-action-btn ${isWatched ? 'is-watched' : ''}`}
                  disabled={busyAction === 'watched'}
                  onClick={() =>
                    triggerAction(
                      'watched',
                      { status: isWatched ? 'plan_to_watch' : 'watched' },
                      isWatched
                        ? `"${fullMedia.title}" izleneceklere taşındı.`
                        : `"${fullMedia.title}" izlendi olarak işaretlendi!`
                    )
                  }
                  title={isWatched ? 'İzlendi' : 'İzledim olarak işaretle'}
                >
                  <Check size={15} strokeWidth={2} />
                  <span>{isWatched ? 'İzlendi' : 'İzledim'}</span>
                </button>

                <button
                  type="button"
                  className={`detail-compact-action-btn ${isWatchlist ? 'is-watchlist' : ''}`}
                  disabled={busyAction === 'watchlist'}
                  onClick={() =>
                    triggerAction(
                      'watchlist',
                      { status: isWatchlist ? 'dropped' : 'plan_to_watch' },
                      isWatchlist
                        ? `"${fullMedia.title}" izleme listesinden çıkarıldı.`
                        : `"${fullMedia.title}" izleme listene eklendi!`
                    )
                  }
                  title={isWatchlist ? 'İzleme listende' : 'İzleme listesine ekle'}
                >
                  <Bookmark size={15} strokeWidth={1.75} fill={isWatchlist ? 'currentColor' : 'none'} />
                  <span>{isWatchlist ? 'Listende' : 'Liste'}</span>
                </button>

                <button
                  type="button"
                  className={`detail-compact-action-btn ${isFavorite ? 'is-favorite' : ''}`}
                  disabled={busyAction === 'favorite'}
                  onClick={() =>
                    triggerAction(
                      'favorite',
                      { favorite: !isFavorite },
                      isFavorite ? 'Favorilerden çıkarıldı.' : `"${fullMedia.title}" favorilerine eklendi!`
                    )
                  }
                  title={isFavorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                >
                  <Heart size={15} strokeWidth={1.75} fill={isFavorite ? 'currentColor' : 'none'} />
                  <span>{isFavorite ? 'Favori' : 'Beğen'}</span>
                </button>
              </div>
            </aside>
          </div>

        </div>
      </section>

      {/* =================================================
          2. ALT BÖLÜMLER (Medya & Künye, Kadro, Dizi Takibi, Not/Yorum, Benzerler)
         ================================================= */}
      <div className="view-shell detail-lower-stack">
        {/* MEDYA & KÜNYE: 2-Column Balanced Row (58% Inline Facade Trailer + 42% Awards & Credits) */}
        <section className="detail-media-credits-grid">
          {/* LEFT (58%): INLINE FACADE YOUTUBE TRAILER PLAYER */}
          <div className="detail-trailer-col">
            <div className="home-section-head">
              <h2 className="home-section-title">Resmi Fragman</h2>
              {trailerYoutubeId && (
                <span className="mono" style={{ fontSize: '0.68rem', color: '#94A3B8' }}>
                  HD · YOUTUBE
                </span>
              )}
            </div>

            <div className="inline-trailer-shell">
              {trailerYoutubeId && isPlayingTrailer ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${trailerYoutubeId}?autoplay=1&rel=0`}
                  title={`${fullMedia.title} Resmi Fragman`}
                  className="inline-trailer-iframe"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : trailerYoutubeId ? (
                <button
                  type="button"
                  className="trailer-facade-btn"
                  onClick={() => setIsPlayingTrailer(true)}
                  aria-label={`${fullMedia.title} fragmanını oynat`}
                >
                  {trailerCoverUrl && (
                    <img
                      src={trailerCoverUrl}
                      alt={`${fullMedia.title} fragman kapağı`}
                      className="trailer-facade-img"
                      onError={() => {
                        if (thumbQuality === 'maxres') setThumbQuality('hq');
                        else if (thumbQuality === 'hq') setThumbQuality('fallback');
                      }}
                    />
                  )}
                  <div className="trailer-facade-vignette" />
                  <span className="trailer-play-orb" aria-hidden="true">
                    <Play size={28} fill="currentColor" strokeWidth={0} style={{ marginLeft: 3 }} />
                  </span>
                  <span className="trailer-hd-badge mono">RESMİ FRAGMAN · HD</span>
                </button>
              ) : isEnriching || settledEnrichKey !== currentMediaKey ? (
                <div className="trailer-skeleton-box" aria-busy="true" aria-label="Fragman hazırlanıyor">
                  <div className="trailer-skeleton-shimmer" />
                  <div className="trailer-skeleton-center">
                    <span className="trailer-skeleton-orb">
                      <Loader2 size={22} className="trailer-spin-icon" />
                    </span>
                    <span className="trailer-skeleton-text">Fragman hazırlanıyor...</span>
                  </div>
                </div>
              ) : (
                <div className="trailer-fallback-box">
                  {trailerCoverUrl && (
                    <img
                      src={trailerCoverUrl}
                      alt={fullMedia.title}
                      className="trailer-facade-img is-dimmed"
                    />
                  )}
                  <div className="trailer-facade-vignette" />
                  <div className="trailer-fallback-center">
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                        `${fullMedia.originalTitle || fullMedia.title} ${fullMedia.year || ''} official trailer`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="trailer-fallback-pill"
                    >
                      <Play size={15} fill="currentColor" strokeWidth={0} />
                      <span>Fragman bulunamadı — YouTube&apos;da Aç</span>
                      <ExternalLink size={13} strokeWidth={1.6} />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT (42%): ÖDÜLLER & TEKNİK KÜNYE VERTICAL CARD */}
          <aside className="detail-credits-card">
            <div className="home-section-head">
              <h2 className="home-section-title">Ödüller & Teknik Künye</h2>
            </div>

            {fullMedia.awards && (
              <div className="detail-awards-banner">
                <Award size={16} strokeWidth={1.75} className="awards-icon" />
                <span>{fullMedia.awards}</span>
              </div>
            )}

            <div className="detail-facts-grid-2col">
              {fullMedia.director && (
                <div className="fact-cell">
                  <span className="fact-label mono">YÖNETMEN</span>
                  <span className="fact-value">{fullMedia.director}</span>
                </div>
              )}
              {fullMedia.writers && (
                <div className="fact-cell">
                  <span className="fact-label mono">SENARİSTLER</span>
                  <span className="fact-value">{fullMedia.writers}</span>
                </div>
              )}
              {fullMedia.country && (
                <div className="fact-cell">
                  <span className="fact-label mono">YAPIM ÜLKESİ</span>
                  <span className="fact-value">{fullMedia.country}</span>
                </div>
              )}
              {fullMedia.language && (
                <div className="fact-cell">
                  <span className="fact-label mono">ORİJİNAL DİL</span>
                  <span className="fact-value">{fullMedia.language}</span>
                </div>
              )}
              {prettyRuntime && (
                <div className="fact-cell">
                  <span className="fact-label mono">SÜRE</span>
                  <span className="fact-value mono">{prettyRuntime}</span>
                </div>
              )}
              {fullMedia.boxOffice && (
                <div className="fact-cell">
                  <span className="fact-label mono">GİŞE</span>
                  <span className="fact-value mono">{fullMedia.boxOffice}</span>
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* OYUNCU KADROSU (CAST) ŞERİDİ — Below Medya & Künye */}
        {displayCast.length > 0 && (
          <section className="detail-cast-strip-wrap">
            <div className="home-section-head">
              <h2 className="home-section-title">Oyuncu Kadrosu</h2>
              <span className="mono" style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                {displayCast.length} oyuncu
              </span>
            </div>

            <div className="detail-cast-track">
              {displayCast.map((actor, idx) => {
                const initials = (actor.name || '?')
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                const photoKey = `${actor.name}-${idx}`;
                const showPhoto = Boolean(actor.photoUrl) && !failedCastPhotos.has(photoKey);
                return (
                  <div key={photoKey} className="cast-member-card">
                    <div className="cast-avatar-frame">
                      {showPhoto ? (
                        <img
                          src={actor.photoUrl}
                          alt={actor.name}
                          loading="lazy"
                          className="cast-avatar-img"
                          onError={() =>
                            setFailedCastPhotos((prev) => new Set([...prev, photoKey]))
                          }
                        />
                      ) : (
                        <span className="cast-avatar-initials mono">{initials}</span>
                      )}
                    </div>
                    <div className="cast-member-info">
                      <strong className="cast-actor-name">{actor.name}</strong>
                      {actor.character && (
                        <span className="cast-char-name">{actor.character}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* SERIES-DEDICATED EPISODE TRACKER SECTION */}
        {isSeries && (
          <section className="detail-card series-tracker-card">
            <div className="series-tracker-top">
              <div>
                <div className="detail-card-title-wrap">
                  <Tv size={17} strokeWidth={1.6} className="text-amber-400" />
                  <h2>Sezon & Bölüm Takibi</h2>
                </div>
                <p className="series-progress-label mono">
                  <strong>{totalEpisodesCount}</strong> bölümden{' '}
                  <strong>{totalWatchedEpisodes}</strong>&apos;ü izlendi (%{seriesProgressPct})
                </p>
              </div>

              <button
                type="button"
                className="cine-btn cine-btn-ghost series-sync-btn"
                onClick={handleSyncEpisodesFromTVMaze}
                disabled={syncingEpisodes}
              >
                <RefreshCw size={14} className={syncingEpisodes ? 'wtw-spin' : ''} />
                <span>{syncingEpisodes ? 'Çekiliyor...' : 'Bölüm İsimlerini Getir'}</span>
              </button>
            </div>

            {/* Overall Progress Bar */}
            <div className="series-overall-bar">
              <div
                className="series-overall-fill"
                style={{ width: `${seriesProgressPct}%` }}
              />
            </div>

            {/* Season Tabs */}
            <div className="series-season-tabs" role="tablist">
              {seasonNumbers.map((sNum) => {
                const watchedInSeason = Object.entries(episodeTrack).filter(([k, v]) => {
                  const m = k.match(/S(\d+):E(\d+)/i);
                  return m && parseInt(m[1], 10) === sNum && v && v.watched;
                }).length;

                return (
                  <button
                    key={sNum}
                    type="button"
                    role="tab"
                    aria-selected={activeSeason === sNum}
                    className={`series-season-tab ${activeSeason === sNum ? 'active' : ''}`}
                    onClick={() => setActiveSeason(sNum)}
                  >
                    <span>Sezon {sNum}</span>
                    {watchedInSeason > 0 && (
                      <span className="season-watched-cnt mono">{watchedInSeason}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Episode Rows for Active Season */}
            <div className="series-episodes-list">
              {activeSeasonEpisodeNumbers.map((epNum) => {
                const epKey = `S${activeSeason}:E${epNum}`;
                const epData = episodeTrack[epKey] || {};
                const isEpWatched = !!epData.watched;
                const isNoteOpen = openEpNoteKey === epKey;
                const isBusy = busyEpKey === epKey;
                const draftVal = epNoteDrafts[epKey] !== undefined ? epNoteDrafts[epKey] : epData.note || '';

                return (
                  <div key={epKey} className={`series-ep-row-wrap ${isEpWatched ? 'is-watched' : ''}`}>
                    <div className="series-ep-row">
                      <button
                        type="button"
                        className={`ep-check-circle ${isEpWatched ? 'checked' : ''}`}
                        onClick={() => handleToggleEpisodeWatched(activeSeason, epNum)}
                        disabled={isBusy}
                        title={isEpWatched ? 'İzlendi işaretini kaldır' : 'İzlendi olarak işaretle'}
                      >
                        <Check size={13} strokeWidth={2.5} />
                      </button>

                      <span className="ep-code-pill mono">
                        S{activeSeason} B{epNum}
                      </span>

                      <div className="ep-title-col">
                        <span className="ep-name">
                          {epData.name || fetchedEpNames[epKey] || `${epNum}. Bölüm`}
                        </span>
                        {epData.note && !isNoteOpen && (
                          <span className="ep-saved-note-preview">“{epData.note}”</span>
                        )}
                      </div>

                      <div className="ep-row-actions">
                        <button
                          type="button"
                          className={`ep-note-toggle-btn ${epData.note || isNoteOpen ? 'has-note' : ''}`}
                          onClick={() => {
                            if (isNoteOpen) {
                              setOpenEpNoteKey(null);
                            } else {
                              setEpNoteDrafts((prev) => ({
                                ...prev,
                                [epKey]: prev[epKey] !== undefined ? prev[epKey] : epData.note || '',
                              }));
                              setOpenEpNoteKey(epKey);
                            }
                          }}
                          title="Bölüm hakkında not / yorum bırak"
                        >
                          <MessageSquare size={13} strokeWidth={1.6} />
                          <span>{epData.note ? 'Notu Düzenle' : 'Not Ekle'}</span>
                        </button>
                      </div>
                    </div>

                    {isNoteOpen && (
                      <div className="ep-inline-note-box">
                        <input
                          type="text"
                          className="discussion-input"
                          placeholder={`S${activeSeason} B${epNum} hakkında kısa yorum veya notun...`}
                          value={draftVal}
                          onChange={(e) =>
                            setEpNoteDrafts((prev) => ({ ...prev, [epKey]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveEpisodeNote(activeSeason, epNum);
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="cine-btn cine-btn-primary"
                          onClick={() => handleSaveEpisodeNote(activeSeason, epNum)}
                          disabled={isBusy}
                        >
                          <Save size={13} /> Kaydet
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 2-Column Middle Area: Private Note + Community Reviews */}
        <div className="detail-content-split">
          {/* LEFT: KİŞİSEL NOTUM (Sadece Sana Özel) */}
          <section className="detail-card private-note-card">
            <div className="detail-card-head">
              <div className="detail-card-title-wrap">
                <Lock size={16} strokeWidth={1.6} className="text-amber-400" />
                <h2>Kişisel Notum</h2>
              </div>
              <span className="private-badge mono">SADECE SANA ÖZEL</span>
            </div>
            <p className="detail-card-sub">
              Bu alan toplulukta görünmez. Yapımla ilgili kendi hatırlatmalarını, sahne notlarını veya izleme anılarını güvenle sakla.
            </p>
            <form onSubmit={handleSavePrivateNote} className="private-note-form">
              <textarea
                className="detail-textarea"
                rows={5}
                placeholder="Örn: 42. dakikadaki diyalog harikaydı, sonbaharda tekrar izlenecek..."
                value={privateNote}
                onChange={(e) => setPrivateNote(e.target.value)}
              />
              <div className="private-note-footer">
                <span className="mono" style={{ fontSize: '0.72rem', color: '#71717A' }}>
                  {archiveMatch ? 'Arşivinle senkronize' : 'Kaydettiğinde arşivine eklenir'}
                </span>
                <button
                  type="submit"
                  className="cine-btn cine-btn-primary"
                  disabled={savingNote}
                >
                  <Save size={14} strokeWidth={1.75} />
                  <span>{savingNote ? 'Kaydediliyor...' : 'Notu Kaydet'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* RIGHT: TOPLULUK İNCELEMELERİ */}
          <section className="detail-card community-reviews-card">
            <div className="detail-card-head">
              <div className="detail-card-title-wrap">
                <MessageSquare size={16} strokeWidth={1.6} className="text-amber-400" />
                <h2>Topluluk İncelemeleri</h2>
              </div>
              <span className="reviews-count-pill mono">{titleReviews.length} inceleme</span>
            </div>

            {/* Direct Write Review Form */}
            <form onSubmit={handleSubmitReview} className="detail-review-form">
              <textarea
                className="detail-textarea"
                rows={3}
                placeholder={`${media.title} hakkında ne düşünüyorsun? Toplulukla paylaş...`}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
              />
              <div className="detail-review-form-bar">
                <div className="review-inline-rating">
                  <span className="mono">Puanın:</span>
                  <select
                    value={reviewRating || currentRating || 0}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="mono"
                  >
                    <option value={0}>Seç</option>
                    {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n}/10
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="cine-btn cine-btn-primary"
                  disabled={submittingReview || !reviewText.trim()}
                >
                  <Send size={14} strokeWidth={1.75} />
                  <span>
                    {submittingReview
                      ? 'Yayınlanıyor...'
                      : archiveMatch?.personalNotes
                      ? 'İncelemeyi Güncelle'
                      : 'İnceleme Yayınla'}
                  </span>
                </button>
              </div>
            </form>

            {/* Existing Reviews List */}
            <div className="detail-reviews-list">
              {loadingReviews ? (
                <div className="comm-skeleton-card cine-shimmer" style={{ height: 100 }} />
              ) : titleReviews.length === 0 ? (
                <p className="detail-reviews-empty">
                  Bu yapım için henüz topluluk incelemesi yazılmamış. İlk incelemeyi yukarıdan sen paylaş!
                </p>
              ) : (
                titleReviews.map((rev) => {
                  const isMine = user && rev.user && rev.user._id === user._id;
                  return (
                    <article key={rev.reviewKey} className="detail-review-item">
                      <div className="detail-review-head">
                        <div className="detail-review-author">
                          <UserAvatar user={rev.user} size="sm" />
                          <div>
                            <span className="detail-rev-name">
                              {rev.user?.username || 'Üye'}
                              {isMine && <em className="discussion-you"> (Sen)</em>}
                            </span>
                            <span className="detail-rev-date mono">{formatDate(rev.date)}</span>
                          </div>
                        </div>
                        {rev.personalRating > 0 && (
                          <span className="comm-rating-pill mono">
                            <Star size={11} fill="currentColor" strokeWidth={0} />
                            {Number(rev.personalRating).toFixed(1)}
                          </span>
                        )}
                      </div>
                      <blockquote className="cine-review-quote detail-rev-quote">
                        “{rev.text}”
                      </blockquote>
                      <div className="detail-rev-footer">
                        <button
                          type="button"
                          className={`comm-like-btn ${rev.likedByMe ? 'is-liked' : ''}`}
                          onClick={() => handleToggleLike(rev)}
                        >
                          <Heart
                            size={13}
                            strokeWidth={1.75}
                            fill={rev.likedByMe ? 'currentColor' : 'none'}
                          />
                          <span className="mono">{rev.likesCount || 0}</span>
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* BENZER YAPIMLAR (4-5 Poster Recommendation Strip) */}
        {similarItems.length > 0 && (
          <section className="detail-similar-section">
            <div className="home-section-head">
              <div>
                <span className="home-eyebrow mono">AYNI EVRENDEN ÖNERİLER</span>
                <h2 className="home-section-title">Benzer Yapımlar</h2>
              </div>
            </div>

            <div className="detail-similar-grid">
              {similarItems.map((sim, idx) => {
                const simKey = `${sim.imdbId || sim._id || sim.title}-${idx}`;
                const isBroken = !sim.posterUrl || failedSimilarImgs.has(simKey);
                return (
                  <article
                    key={simKey}
                    className="detail-similar-card"
                    onClick={() => onOpenDetail(sim)}
                  >
                    <div className="detail-similar-poster-wrap">
                      {!isBroken ? (
                        <img
                          src={hiResPoster(sim.posterUrl, 'w500')}
                          alt={sim.title}
                          loading="lazy"
                          className="detail-similar-poster"
                          onError={() =>
                            setFailedSimilarImgs((prev) => {
                              const next = new Set(prev);
                              next.add(simKey);
                              return next;
                            })
                          }
                        />
                      ) : (
                        <div className="poster-safe-fallback">
                          {sim.type === 'series' ? <Tv size={22} strokeWidth={1.4} /> : <Film size={22} strokeWidth={1.4} />}
                          <span>{sim.title}</span>
                        </div>
                      )}
                    </div>
                    <div className="detail-similar-meta">
                      <h4>{sim.title}</h4>
                      <div className="mono">
                        <span>{sim.year || '—'}</span>
                        {formatRating(sim.imdbRating) && (
                          <span className="similar-rating">
                            <Star size={11} fill="currentColor" strokeWidth={0} />{' '}
                            {formatRating(sim.imdbRating)}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default MediaDetailPage;
