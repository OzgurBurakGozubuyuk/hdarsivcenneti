import React, { useState, useMemo } from 'react';
import { Bookmark, Check, Trash2, SlidersHorizontal, Film, Tv, Sparkles, Search, X } from 'lucide-react';
import MediaCard from './MediaCard';

const WatchlistPage = ({
  items = [],
  loading = false,
  onOpenDetail,
  onOpenEdit,
  onDelete,
  onToggleFavorite,
  onOpenEpisodeTracker,
  onRecommend,
  onQuickStatusUpdate,
  onNavigate,
  onOpenAddModal,
}) => {
  // Only items where status === 'plan_to_watch'
  const watchlistItems = useMemo(() => {
    return items.filter((item) => item.status === 'plan_to_watch');
  }, [items]);

  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'movie' | 'series'
  const [sortBy, setSortBy] = useState('date_desc');
  const [query, setQuery] = useState('');

  const isSeriesItem = (item) => {
    const t = String(item?.type || '').toLowerCase().trim();
    return t === 'series' || t === 'dizi' || t === 'tv';
  };

  // Counts for pills
  const movieCount = useMemo(
    () => watchlistItems.filter((i) => !isSeriesItem(i)).length,
    [watchlistItems]
  );
  const seriesCount = useMemo(
    () => watchlistItems.filter((i) => isSeriesItem(i)).length,
    [watchlistItems]
  );

  // Filtered & Sorted items
  const filteredItems = useMemo(() => {
    return watchlistItems
      .filter((item) => {
        if (typeFilter === 'movie' && isSeriesItem(item)) return false;
        if (typeFilter === 'series' && !isSeriesItem(item)) return false;

        if (query.trim()) {
          const q = query.toLowerCase().trim();
          const matchTitle = item.title?.toLowerCase().includes(q);
          const matchOrig = item.originalTitle?.toLowerCase().includes(q);
          const matchDirector = item.director?.toLowerCase().includes(q);
          const matchGenre = item.genre?.some((g) => g.toLowerCase().includes(q));
          const matchCast = item.cast?.some((c) => c.toLowerCase().includes(q));
          if (!matchTitle && !matchOrig && !matchDirector && !matchGenre && !matchCast) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'imdb_desc':
            return (b.imdbRating || 0) - (a.imdbRating || 0);
          case 'year_desc':
            return (b.year || 0) - (a.year || 0);
          case 'year_asc':
            return (a.year || 0) - (b.year || 0);
          case 'title_asc':
            return (a.title || '').localeCompare(b.title || '', 'tr');
          case 'date_desc':
          default:
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        }
      });
  }, [watchlistItems, typeFilter, query, sortBy]);

  return (
    <div className="view-shell watchlist-page-shell">
      {/* 1. Single Clean, Focused Header */}
      <div className="watchlist-clean-header">
        <div className="watchlist-header-left">
          <div className="watchlist-icon-mark">
            <Bookmark size={22} className="text-amber-400" />
          </div>
          <div>
            <h1 className="watchlist-main-title">İzleme Listem</h1>
            <p className="watchlist-main-sub">
              İzlemek üzere kaydettiğiniz yapımlar — tek tıkla izlendi olarak işaretleyebilir veya detaylarını inceleyebilirsiniz.
            </p>
          </div>
        </div>

        <div className="watchlist-header-right">
          <span className="watchlist-count-badge mono">
            <strong>{watchlistItems.length}</strong> YAPIM
          </span>
        </div>
      </div>

      {/* 2. Focused Single-Row Minimalist Toolbar */}
      <div className="watchlist-toolbar">
        {/* Left: Type pills */}
        <div className="watchlist-type-pills">
          <button
            type="button"
            className={`watchlist-pill ${typeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setTypeFilter('all')}
          >
            Tümü <span className="pill-count mono">{watchlistItems.length}</span>
          </button>
          <button
            type="button"
            className={`watchlist-pill ${typeFilter === 'movie' ? 'active' : ''}`}
            onClick={() => setTypeFilter('movie')}
          >
            <Film size={14} /> Filmler <span className="pill-count mono">{movieCount}</span>
          </button>
          <button
            type="button"
            className={`watchlist-pill ${typeFilter === 'series' ? 'active' : ''}`}
            onClick={() => setTypeFilter('series')}
          >
            <Tv size={14} /> Diziler <span className="pill-count mono">{seriesCount}</span>
          </button>
        </div>

        {/* Right: Search & Sort */}
        <div className="watchlist-controls-right">
          {/* Quick search input */}
          <div className="watchlist-search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Listede ara..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="watchlist-search-input"
            />
            {query && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setQuery('')}
                title="Aramayı temizle"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Sort dropdown */}
          <div className="cine-select watchlist-sort-select">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sıralama"
            >
              <option value="date_desc">Son Eklenen</option>
              <option value="imdb_desc">En Yüksek IMDb</option>
              <option value="year_desc">En Yeni (Yıl)</option>
              <option value="year_asc">Klasikler (Eski)</option>
              <option value="title_asc">Alfabetik (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Media Grid or Empty State */}
      {loading ? (
        <div className="poster-grid">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="poster-skeleton">
              <div className="skeleton-media cine-shimmer"></div>
              <div className="skeleton-meta">
                <div className="skeleton-line title cine-shimmer"></div>
                <div className="skeleton-line sub cine-shimmer"></div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="watchlist-empty-state">
          <div className="empty-icon-wrap">
            <Bookmark size={36} className="text-amber-400/80" />
          </div>
          <h3 className="empty-title">
            {query
              ? 'Aramanla eşleşen yapım bulunamadı'
              : typeFilter === 'movie'
              ? 'İzleme listende henüz film yok'
              : typeFilter === 'series'
              ? 'İzleme listende henüz dizi yok'
              : 'İzleme listeniz şu anda boş'}
          </h3>
          <p className="empty-desc">
            {query
              ? 'Farklı bir arama terimi deneyebilir veya aramayı temizleyebilirsin.'
              : typeFilter === 'movie'
              ? 'Şu an izleme listende yalnızca diziler var. Yeni filmler ekleyebilir veya Tümünü görüntüleyebilirsin.'
              : typeFilter === 'series'
              ? 'Şu an izleme listende yalnızca filmler var. Yeni diziler ekleyebilir veya Tümünü görüntüleyebilirsin.'
              : 'Henüz izlemek üzere bir yapım kaydetmediniz. Arşivinizdeki veya Keşfet bölümündeki yapımların üzerindeki yer imi (bookmark) simgesine basarak buraya ekleyebilirsiniz.'}
          </p>

          <div className="empty-actions">
            {query || typeFilter !== 'all' ? (
              <button
                type="button"
                className="cine-btn cine-btn-primary"
                onClick={() => {
                  setQuery('');
                  setTypeFilter('all');
                }}
              >
                Filtreleri Temizle
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="cine-btn cine-btn-primary"
                  onClick={() => onNavigate('community')}
                >
                  <Sparkles size={16} /> Keşfet'e Göz At
                </button>
                <button
                  type="button"
                  className="cine-btn cine-btn-ghost"
                  onClick={() => onNavigate('archive', 'all')}
                >
                  <Film size={16} /> Tüm Arşivime Dön
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="poster-grid">
          {filteredItems.map((item) => (
            <MediaCard
              key={item._id}
              item={item}
              onOpenDetail={onOpenDetail}
              onOpenEdit={onOpenEdit}
              onDelete={onDelete}
              onToggleFavorite={onToggleFavorite}
              onOpenEpisodeTracker={onOpenEpisodeTracker}
              onRecommend={onRecommend}
              onQuickStatusUpdate={onQuickStatusUpdate}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default WatchlistPage;
