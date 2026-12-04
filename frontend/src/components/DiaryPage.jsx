import React, { useState, useMemo } from 'react';
import {
  CalendarDays,
  Star,
  Heart,
  MessageSquare,
  Film,
  Tv,
  Search,
  X,
} from 'lucide-react';
import { hiResPoster, formatRating } from '../utils/poster';

const TR_MONTHS = [
  'OCAK',
  'ŞUBAT',
  'MART',
  'NİSAN',
  'MAYIS',
  'HAZİRAN',
  'TEMMUZ',
  'AĞUSTOS',
  'EYLÜL',
  'EKİM',
  'KASIM',
  'ARALIK',
];

const TR_MONTHS_SHORT = [
  'OCA',
  'ŞUB',
  'MAR',
  'NİS',
  'MAY',
  'HAZ',
  'TEM',
  'AĞU',
  'EYL',
  'EKİ',
  'KAS',
  'ARA',
];

const DiaryPage = ({ items = [], onOpenDetail, onNavigate }) => {
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'movie' | 'series'
  const [yearFilter, setYearFilter] = useState('all');
  const [query, setQuery] = useState('');

  // Only items marked as "watched", enriched with effective diary date (watchedAt || updatedAt || createdAt)
  const watchedEntries = useMemo(() => {
    return items
      .filter((item) => item.status === 'watched')
      .map((item) => {
        const rawDate = item.watchedAt || item.updatedAt || item.createdAt || Date.now();
        const dateObj = new Date(rawDate);
        return {
          item,
          dateObj: isNaN(dateObj.getTime()) ? new Date() : dateObj,
        };
      })
      .sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());
  }, [items]);

  // Distinct diary years for quick filter
  const diaryYears = useMemo(() => {
    const years = new Set(watchedEntries.map((e) => e.dateObj.getFullYear()));
    return Array.from(years).sort((a, b) => b - a);
  }, [watchedEntries]);

  // Apply filters
  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return watchedEntries.filter(({ item, dateObj }) => {
      if (typeFilter === 'movie' && item.type !== 'movie') return false;
      if (typeFilter === 'series' && item.type !== 'series') return false;
      if (yearFilter !== 'all' && dateObj.getFullYear() !== Number(yearFilter)) return false;
      if (q) {
        const matchTitle = item.title?.toLowerCase().includes(q);
        const matchDir = item.director?.toLowerCase().includes(q);
        if (!matchTitle && !matchDir) return false;
      }
      return true;
    });
  }, [watchedEntries, typeFilter, yearFilter, query]);

  // Group chronologically by Month & Year
  const groupedByMonth = useMemo(() => {
    const groups = [];
    const map = new Map();

    filteredEntries.forEach((entry) => {
      const y = entry.dateObj.getFullYear();
      const m = entry.dateObj.getMonth();
      const key = `${y}-${String(m).padStart(2, '0')}`;
      if (!map.has(key)) {
        const groupObj = {
          key,
          monthLabel: TR_MONTHS[m],
          year: y,
          entries: [],
        };
        map.set(key, groupObj);
        groups.push(groupObj);
      }
      map.get(key).entries.push(entry);
    });

    return groups;
  }, [filteredEntries]);

  // Summary metrics
  const currentYear = new Date().getFullYear();
  const thisYearCount = useMemo(
    () => watchedEntries.filter((e) => e.dateObj.getFullYear() === currentYear).length,
    [watchedEntries, currentYear]
  );

  const avgRating = useMemo(() => {
    const rated = watchedEntries.filter((e) => Number(e.item.personalRating) > 0);
    if (rated.length === 0) return '—';
    const sum = rated.reduce((acc, e) => acc + Number(e.item.personalRating), 0);
    return (sum / rated.length).toFixed(1);
  }, [watchedEntries]);

  return (
    <div className="view-shell diary-page">
      {/* Header */}
      <div className="watchlist-clean-header">
        <div className="watchlist-header-left">
          <div className="watchlist-icon-mark">
            <CalendarDays size={22} className="text-amber-400" />
          </div>
          <div>
            <h1 className="watchlist-main-title">İzleme Günlüğü</h1>
            <p className="watchlist-main-sub">
              İzlediğin film ve dizilerin ay ve yıl sırasıyla kronolojik sinema günlüğü.
            </p>
          </div>
        </div>

        <div className="diary-summary-pills mono">
          <div className="diary-stat-chip">
            <strong>{watchedEntries.length}</strong>
            <span>TOPLAM</span>
          </div>
          <div className="diary-stat-chip">
            <strong>{thisYearCount}</strong>
            <span>{currentYear} YILI</span>
          </div>
          <div className="diary-stat-chip accent">
            <strong>{avgRating}</strong>
            <span>ORT. PUAN</span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="watchlist-toolbar">
        <div className="watchlist-type-pills">
          <button
            type="button"
            className={`watchlist-pill ${typeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setTypeFilter('all')}
          >
            Tümü
          </button>
          <button
            type="button"
            className={`watchlist-pill ${typeFilter === 'movie' ? 'active' : ''}`}
            onClick={() => setTypeFilter('movie')}
          >
            <Film size={14} /> Filmler
          </button>
          <button
            type="button"
            className={`watchlist-pill ${typeFilter === 'series' ? 'active' : ''}`}
            onClick={() => setTypeFilter('series')}
          >
            <Tv size={14} /> Diziler
          </button>
        </div>

        <div className="watchlist-controls-right">
          <div className="watchlist-search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Günlükte ara..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="watchlist-search-input"
            />
            {query && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setQuery('')}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {diaryYears.length > 0 && (
            <div className="cine-select">
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                aria-label="Günlük Yılı"
                className="mono"
              >
                <option value="all">Tüm Yıllar</option>
                {diaryYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Chronological Diary Groups */}
      {groupedByMonth.length === 0 ? (
        <div className="watchlist-empty-state">
          <div className="empty-icon-wrap">
            <CalendarDays size={34} className="text-amber-400/80" />
          </div>
          <h3 className="empty-title">
            {watchedEntries.length === 0
              ? 'İzleme günlüğün henüz boş'
              : 'Bu filtreye uyan günlük kaydı yok'}
          </h3>
          <p className="empty-desc">
            {watchedEntries.length === 0
              ? 'Bir filmi veya diziyi "İzledim" olarak işaretlediğinde tarih damgasıyla birlikte otomatik olarak günlüğüne eklenir.'
              : 'Farklı bir yıl veya arama terimi deneyebilirsin.'}
          </p>
          {watchedEntries.length === 0 && onNavigate && (
            <button
              type="button"
              className="cine-btn cine-btn-primary"
              onClick={() => onNavigate('archive', 'all')}
            >
              Arşivime Göz At
            </button>
          )}
        </div>
      ) : (
        <div className="diary-groups-stack">
          {groupedByMonth.map((group) => (
            <section key={group.key} className="diary-month-group">
              <div className="diary-month-header">
                <div className="diary-month-title">
                  <span className="diary-month-name">{group.monthLabel}</span>
                  <span className="diary-month-year mono">{group.year}</span>
                </div>
                <span className="diary-month-count mono">
                  {group.entries.length} yapım
                </span>
              </div>

              <div className="diary-rows-list">
                {group.entries.map(({ item, dateObj }) => {
                  const day = String(dateObj.getDate()).padStart(2, '0');
                  const monthShort = TR_MONTHS_SHORT[dateObj.getMonth()];
                  const rating = formatRating(item.personalRating);
                  const hasReview = Boolean(item.personalNotes && item.personalNotes.trim());

                  return (
                    <article
                      key={item._id}
                      className="diary-row"
                      onClick={() => onOpenDetail(item)}
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && onOpenDetail(item)}
                    >
                      {/* Date Badge (Day / Month) */}
                      <div className="diary-date-cell mono">
                        <span className="diary-day">{day}</span>
                        <span className="diary-mon">{monthShort}</span>
                      </div>

                      {/* Small Poster */}
                      <div className="diary-poster-cell">
                        {item.posterUrl ? (
                          <img
                            src={hiResPoster(item.posterUrl, 'w342')}
                            alt={item.title}
                            loading="lazy"
                            className="diary-poster-thumb"
                          />
                        ) : (
                          <div className="diary-poster-fallback">
                            <Film size={14} />
                          </div>
                        )}
                      </div>

                      {/* Title & Meta */}
                      <div className="diary-info-cell">
                        <div className="diary-title-line">
                          <h3 className="diary-item-title">{item.title}</h3>
                          {item.year && (
                            <span className="diary-release-year mono">{item.year}</span>
                          )}
                          <span className="diary-type-tag mono">
                            {item.type === 'series' ? 'DİZİ' : 'FİLM'}
                          </span>
                        </div>
                        {item.director && (
                          <span className="diary-director">{item.director}</span>
                        )}
                      </div>

                      {/* Rating */}
                      <div className="diary-rating-cell mono">
                        {rating ? (
                          <span className="diary-score-badge">
                            <Star size={12} fill="currentColor" strokeWidth={0} />
                            {rating}
                            <small>/10</small>
                          </span>
                        ) : (
                          <span className="diary-no-score">—</span>
                        )}
                      </div>

                      {/* Favorite & Review Icons */}
                      <div className="diary-icons-cell">
                        {item.favorite && (
                          <span className="diary-fav-icon" title="Favori">
                            <Heart size={14} fill="currentColor" strokeWidth={0} />
                          </span>
                        )}
                        {hasReview && (
                          <span
                            className="diary-review-icon"
                            title={`İnceleme: "${item.personalNotes.slice(0, 120)}${
                              item.personalNotes.length > 120 ? '…' : ''
                            }"`}
                          >
                            <MessageSquare size={14} strokeWidth={1.6} />
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export default DiaryPage;
