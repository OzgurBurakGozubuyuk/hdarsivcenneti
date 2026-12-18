import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Film,
  Tv,
  Tags,
  Calendar,
  Star,
  Globe,
  ArrowUpDown,
  ChevronDown,
  Sparkles,
  RotateCcw,
  Plus,
  Check,
  Bookmark,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import { mediaAPI } from '../services/api';
import { hiResPoster, formatRating } from '../utils/poster';

const TYPE_OPTIONS = [
  { value: 'movie', label: 'Film' },
  { value: 'series', label: 'Dizi' },
];

const GENRE_OPTIONS = [
  'Aksiyon',
  'Bilim Kurgu',
  'Dram',
  'Gerilim',
  'Komedi',
  'Korku',
  'Suç',
  'Animasyon',
  'Gizem',
  'Macera',
  'Romantik',
  'Fantastik',
  'Tarih',
  'Biyografi',
];

const YEAR_OPTIONS = [
  { value: 'all', label: 'Hepsi' },
  { value: '2020+', label: '2020 ve sonrası' },
  { value: '2010-2019', label: '2010–2019' },
  { value: '2000-2009', label: '2000–2009' },
  { value: '1990-1999', label: '1990–1999' },
  { value: 'pre-1990', label: '1990 öncesi' },
];

const RATING_OPTIONS = [
  { value: '0', label: 'Hepsi' },
  { value: '8.5', label: '8.5+' },
  { value: '8.0', label: '8.0+' },
  { value: '7.5', label: '7.5+' },
  { value: '7.0', label: '7.0+' },
  { value: '6.0', label: '6.0+' },
];

const LANGUAGE_OPTIONS = [
  { value: 'all', label: 'Hepsi' },
  { value: 'en', label: 'İngilizce (EN)' },
  { value: 'tr', label: 'Türkçe (TR)' },
  { value: 'ko', label: 'Korece (KO)' },
  { value: 'ja', label: 'Japonca (JA)' },
  { value: 'fr', label: 'Fransızca (FR)' },
  { value: 'es', label: 'İspanyolca (ES)' },
  { value: 'de', label: 'Almanca (DE)' },
];

const SORT_OPTIONS = [
  { value: 'rating_desc', label: 'Puana Göre (Yüksekten Düşüğe)' },
  { value: 'popularity_desc', label: 'Popülerliğe Göre' },
  { value: 'year_desc', label: 'En Yeniler' },
  { value: 'votes_desc', label: 'En Çok Oy Alanlar' },
];

const DEFAULT_FILTERS = {
  type: 'movie',
  genres: [],
  yearRange: 'all',
  minRating: '0',
  language: 'all',
  sortBy: 'rating_desc',
};

const FilmRobotPanel = ({
  isInArchive,
  onQuickAdd,
  onOpenDetail,
  onCloseModal,
  initialPreset = null,
}) => {
  const [filters, setFilters] = useState(() =>
    initialPreset ? { ...DEFAULT_FILTERS, ...initialPreset } : DEFAULT_FILTERS
  );
  const [openMenu, setOpenMenu] = useState(null);
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyKey, setBusyKey] = useState('');
  const [failedImgs, setFailedImgs] = useState(() => new Set());
  const barRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleOutside = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const fetchDiscover = useCallback(async (activeFilters, targetPage = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setOpenMenu(null);

    try {
      const res = await mediaAPI.discover({
        mode: 'robot',
        type: activeFilters.type,
        genres: activeFilters.genres.length > 0 ? activeFilters.genres.join(',') : 'all',
        yearRange: activeFilters.yearRange,
        minRating: activeFilters.minRating,
        language: activeFilters.language,
        sortBy: activeFilters.sortBy,
        page: targetPage,
        limit: 20,
      });

      if (res?.success) {
        const incoming = Array.isArray(res.items) ? res.items : [];
        setResults((prev) => {
          if (!append) return incoming;
          const seen = new Set(
            prev.map((x) =>
              x.imdbId || String(x.title || '').toLowerCase().replace(/\([^)]*\)/g, '').trim()
            )
          );
          const uniqueIncoming = incoming.filter((x) => {
            const k = x.imdbId || String(x.title || '').toLowerCase().replace(/\([^)]*\)/g, '').trim();
            if (!k || seen.has(k)) return false;
            seen.add(k);
            return true;
          });
          return [...prev, ...uniqueIncoming];
        });
        setPage(res.page || targetPage);
        setTotalResults(res.totalResults ?? incoming.length);
        setHasMore(Boolean(res.hasMore));
      } else if (!append) {
        setResults([]);
        setTotalResults(0);
        setHasMore(false);
      }
    } catch {
      if (!append) {
        setResults([]);
        setTotalResults(0);
        setHasMore(false);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // Initial load when Film Robotu opens (respects optional initialPreset)
  useEffect(() => {
    const startFilters = initialPreset ? { ...DEFAULT_FILTERS, ...initialPreset } : DEFAULT_FILTERS;
    setFilters(startFilters);
    fetchDiscover(startFilters, 1, false);
  }, [fetchDiscover, initialPreset]);

  const toggleGenre = (genre) => {
    setFilters((prev) => {
      const exists = prev.genres.includes(genre);
      return {
        ...prev,
        genres: exists ? prev.genres.filter((g) => g !== genre) : [...prev.genres, genre],
      };
    });
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    fetchDiscover(DEFAULT_FILTERS, 1, false);
  };

  const handleQuickAddAction = async (item, status, e) => {
    e.stopPropagation();
    if (!onQuickAdd) return;
    const key = `${item.imdbId || item.title}-${status}`;
    setBusyKey(key);
    try {
      await onQuickAdd({ ...item, status });
    } finally {
      setBusyKey('');
    }
  };

  const handleOpenItemDetail = (item) => {
    if (onCloseModal) onCloseModal();
    if (onOpenDetail) onOpenDetail(item);
  };

  // Current display labels for the 6 cards
  const typeLabel = TYPE_OPTIONS.find((o) => o.value === filters.type)?.label || 'Film';
  const genreLabel =
    filters.genres.length === 0
      ? 'Hepsi'
      : filters.genres.length <= 2
      ? filters.genres.join(', ')
      : `${filters.genres.slice(0, 2).join(', ')} +${filters.genres.length - 2}`;
  const yearLabel = YEAR_OPTIONS.find((o) => o.value === filters.yearRange)?.label || 'Hepsi';
  const ratingLabel = RATING_OPTIONS.find((o) => o.value === filters.minRating)?.label || 'Hepsi';
  const languageLabel = LANGUAGE_OPTIONS.find((o) => o.value === filters.language)?.label || 'Hepsi';
  const sortLabel = SORT_OPTIONS.find((o) => o.value === filters.sortBy)?.label || 'Puana Göre';

  return (
    <div className="film-robot-shell">
      {/* 6-Card Horizontal Filter Bar */}
      <div className="robot-filter-grid" ref={barRef}>
        {/* 1. İÇERİK */}
        <div className={`robot-filter-card ${openMenu === 'type' ? 'is-open' : ''}`}>
          <button
            type="button"
            className="robot-card-trigger"
            onClick={() => setOpenMenu(openMenu === 'type' ? null : 'type')}
          >
            <span className="robot-card-top">
              {filters.type === 'series' ? <Tv size={14} /> : <Film size={14} />}
              <strong>İçerik</strong>
            </span>
            <span className="robot-card-bottom">
              <span className="robot-card-val">{typeLabel}</span>
              <ChevronDown size={14} className="robot-chev" />
            </span>
          </button>
          {openMenu === 'type' && (
            <div className="robot-dropdown-menu">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`robot-dd-item ${filters.type === opt.value ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFilters((p) => ({ ...p, type: opt.value }));
                    setOpenMenu(null);
                  }}
                >
                  <span>{opt.label}</span>
                  {filters.type === opt.value && <Check size={13} />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2. TÜRLER (Multi-select) */}
        <div className={`robot-filter-card ${openMenu === 'genres' ? 'is-open' : ''}`}>
          <button
            type="button"
            className="robot-card-trigger"
            onClick={() => setOpenMenu(openMenu === 'genres' ? null : 'genres')}
          >
            <span className="robot-card-top">
              <Tags size={14} />
              <strong>Türler</strong>
            </span>
            <span className="robot-card-bottom">
              <span className="robot-card-val">{genreLabel}</span>
              <ChevronDown size={14} className="robot-chev" />
            </span>
          </button>
          {openMenu === 'genres' && (
            <div className="robot-dropdown-menu is-tall">
              <button
                type="button"
                className={`robot-dd-item ${filters.genres.length === 0 ? 'is-selected' : ''}`}
                onClick={() => setFilters((p) => ({ ...p, genres: [] }))}
              >
                <span>Hepsi</span>
                {filters.genres.length === 0 && <Check size={13} />}
              </button>
              {GENRE_OPTIONS.map((g) => {
                const selected = filters.genres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    className={`robot-dd-item ${selected ? 'is-selected' : ''}`}
                    onClick={() => toggleGenre(g)}
                  >
                    <span>{g}</span>
                    {selected && <Check size={13} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. YILLAR */}
        <div className={`robot-filter-card ${openMenu === 'year' ? 'is-open' : ''}`}>
          <button
            type="button"
            className="robot-card-trigger"
            onClick={() => setOpenMenu(openMenu === 'year' ? null : 'year')}
          >
            <span className="robot-card-top">
              <Calendar size={14} />
              <strong>Yıllar</strong>
            </span>
            <span className="robot-card-bottom">
              <span className="robot-card-val">{yearLabel}</span>
              <ChevronDown size={14} className="robot-chev" />
            </span>
          </button>
          {openMenu === 'year' && (
            <div className="robot-dropdown-menu">
              {YEAR_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`robot-dd-item ${filters.yearRange === opt.value ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFilters((p) => ({ ...p, yearRange: opt.value }));
                    setOpenMenu(null);
                  }}
                >
                  <span>{opt.label}</span>
                  {filters.yearRange === opt.value && <Check size={13} />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 4. IMDb / PUAN */}
        <div className={`robot-filter-card ${openMenu === 'rating' ? 'is-open' : ''}`}>
          <button
            type="button"
            className="robot-card-trigger"
            onClick={() => setOpenMenu(openMenu === 'rating' ? null : 'rating')}
          >
            <span className="robot-card-top">
              <Star size={14} />
              <strong>IMDb / Puan</strong>
            </span>
            <span className="robot-card-bottom">
              <span className="robot-card-val">{ratingLabel}</span>
              <ChevronDown size={14} className="robot-chev" />
            </span>
          </button>
          {openMenu === 'rating' && (
            <div className="robot-dropdown-menu">
              {RATING_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`robot-dd-item ${filters.minRating === opt.value ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFilters((p) => ({ ...p, minRating: opt.value }));
                    setOpenMenu(null);
                  }}
                >
                  <span>{opt.label}</span>
                  {filters.minRating === opt.value && <Check size={13} />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 5. ORİJİNAL DİL */}
        <div className={`robot-filter-card ${openMenu === 'language' ? 'is-open' : ''}`}>
          <button
            type="button"
            className="robot-card-trigger"
            onClick={() => setOpenMenu(openMenu === 'language' ? null : 'language')}
          >
            <span className="robot-card-top">
              <Globe size={14} />
              <strong>Orijinal Dil</strong>
            </span>
            <span className="robot-card-bottom">
              <span className="robot-card-val">{languageLabel}</span>
              <ChevronDown size={14} className="robot-chev" />
            </span>
          </button>
          {openMenu === 'language' && (
            <div className="robot-dropdown-menu is-tall">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`robot-dd-item ${filters.language === opt.value ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFilters((p) => ({ ...p, language: opt.value }));
                    setOpenMenu(null);
                  }}
                >
                  <span>{opt.label}</span>
                  {filters.language === opt.value && <Check size={13} />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 6. SIRALAMA */}
        <div className={`robot-filter-card ${openMenu === 'sort' ? 'is-open' : ''}`}>
          <button
            type="button"
            className="robot-card-trigger"
            onClick={() => setOpenMenu(openMenu === 'sort' ? null : 'sort')}
          >
            <span className="robot-card-top">
              <ArrowUpDown size={14} />
              <strong>Sıralama</strong>
            </span>
            <span className="robot-card-bottom">
              <span className="robot-card-val">{sortLabel}</span>
              <ChevronDown size={14} className="robot-chev" />
            </span>
          </button>
          {openMenu === 'sort' && (
            <div className="robot-dropdown-menu align-right">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`robot-dd-item ${filters.sortBy === opt.value ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFilters((p) => ({ ...p, sortBy: opt.value }));
                    setOpenMenu(null);
                  }}
                >
                  <span>{opt.label}</span>
                  {filters.sortBy === opt.value && <Check size={13} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Action Bar */}
      <div className="robot-action-bar">
        <div className="robot-action-left">
          <button
            type="button"
            className="robot-fetch-btn"
            disabled={loading}
            onClick={() => fetchDiscover(filters, 1, false)}
          >
            {loading ? <Loader2 size={15} className="trailer-spin-icon" /> : <Sparkles size={15} />}
            <span>{loading ? 'Yapımlar Aranıyor...' : 'Yapımları Getir'}</span>
          </button>
          <button
            type="button"
            className="robot-reset-btn"
            onClick={handleReset}
            disabled={loading}
          >
            <RotateCcw size={14} />
            <span>Sıfırla</span>
          </button>
        </div>

        {!loading && (
          <span className="robot-result-count mono">
            {Number(totalResults || 0).toLocaleString('tr-TR')} YAPIM BULUNDU
          </span>
        )}
      </div>

      {/* Results Poster Grid / Skeleton / Empty State */}
      {loading ? (
        <div className="robot-results-grid">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="robot-skeleton-card">
              <div className="robot-skeleton-poster" />
              <div className="robot-skeleton-line w-80" />
              <div className="robot-skeleton-line w-50" />
            </div>
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="robot-empty-state">
          <SlidersHorizontal size={28} strokeWidth={1.5} style={{ color: '#F97316' }} />
          <h4>Bu filtrelere uygun yapım bulunamadı — filtreleri gevşetmeyi dene</h4>
          <p>Farklı bir tür, yıl aralığı veya puan eşiği seçerek yeniden arayabilirsin.</p>
          <button type="button" className="robot-reset-btn" onClick={handleReset}>
            <RotateCcw size={14} /> Filtreleri Sıfırla
          </button>
        </div>
      ) : (
        <>
          <div className="robot-results-grid">
            {results.map((item, idx) => {
              const cardKey = `${item.imdbId || item.title}-${idx}`;
              const alreadySaved = isInArchive ? isInArchive(item) : false;
              const score = formatRating(item.imdbRating);
              const isBroken = !item.posterUrl || failedImgs.has(cardKey);
              const addingArchive = busyKey === `${item.imdbId || item.title}-watched`;
              const addingWatchlist = busyKey === `${item.imdbId || item.title}-plan_to_watch`;

              return (
                <article key={cardKey} className="robot-poster-card">
                  <div
                    className="robot-poster-wrap"
                    onClick={() => handleOpenItemDetail(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && handleOpenItemDetail(item)}
                  >
                    {!isBroken ? (
                      <img
                        src={hiResPoster(item.posterUrl, 'w500')}
                        alt={item.title}
                        loading="lazy"
                        className="robot-poster-img"
                        onError={() =>
                          setFailedImgs((prev) => {
                            const next = new Set(prev);
                            next.add(cardKey);
                            return next;
                          })
                        }
                      />
                    ) : (
                      <div className="poster-safe-fallback">
                        {item.type === 'series' ? <Tv size={22} /> : <Film size={22} />}
                        <span>{item.title}</span>
                      </div>
                    )}

                    {score && (
                      <span className="robot-score-badge mono">
                        <Star size={10} fill="currentColor" strokeWidth={0} /> {score}
                      </span>
                    )}
                  </div>

                  <div className="robot-card-info">
                    <h4
                      className="robot-card-title"
                      onClick={() => handleOpenItemDetail(item)}
                      title={item.title}
                    >
                      {item.title}
                    </h4>
                    <span className="robot-card-year mono">
                      {item.year || '—'} · {item.type === 'series' ? 'Dizi' : 'Film'}
                    </span>

                    <div className="robot-card-actions">
                      {alreadySaved ? (
                        <span className="robot-saved-badge">
                          <Check size={12} strokeWidth={2.2} /> Arşivde
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="robot-add-archive-btn"
                            disabled={addingArchive || addingWatchlist}
                            onClick={(e) => handleQuickAddAction(item, 'watched', e)}
                            title="Arşive (İzlendi) ekle"
                          >
                            <Plus size={12} strokeWidth={2.2} />
                            <span>{addingArchive ? '...' : 'Arşive Ekle'}</span>
                          </button>
                          <button
                            type="button"
                            className="robot-add-watchlist-btn"
                            disabled={addingArchive || addingWatchlist}
                            onClick={(e) => handleQuickAddAction(item, 'plan_to_watch', e)}
                            title="İzleme Listeme Ekle"
                            aria-label="İzleme Listeme Ekle"
                          >
                            <Bookmark size={12} strokeWidth={2} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore && (
            <div className="robot-load-more-wrap">
              <button
                type="button"
                className="robot-load-more-btn"
                disabled={loadingMore}
                onClick={() => fetchDiscover(filters, page + 1, true)}
              >
                {loadingMore ? (
                  <>
                    <Loader2 size={14} className="trailer-spin-icon" /> Yükleniyor...
                  </>
                ) : (
                  'Daha Fazla Göster'
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default FilmRobotPanel;
