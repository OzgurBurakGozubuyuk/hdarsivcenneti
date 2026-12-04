import React, { useState } from 'react';
import {
  Film,
  Tv,
  Heart,
  Search,
  X,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';

const ControlsSection = ({
  activeTab,
  setActiveTab,
  genre,
  setGenre,
  status,
  setStatus,
  sortBy,
  setSortBy,
  searchQuery = '',
  setSearchQuery,
  availableGenres = [],
  availableYears = [],
  yearFrom,
  setYearFrom,
  yearTo,
  setYearTo,
  counts = {},
}) => {
  const [showFilters, setShowFilters] = useState(false);

  // "Klasikler" is a virtual genre: anything before 1980
  const genreChips = ['all', 'Klasikler', ...availableGenres];

  // Generate complete cinematic year range (1950 - currentYear) merged with archive years
  const currentYear = new Date().getFullYear();
  const baseYears = [];
  for (let y = currentYear; y >= 1950; y--) {
    baseYears.push(y);
  }
  const mergedYears = Array.from(new Set([...baseYears, ...availableYears.map(Number).filter(Boolean)]));
  const yearsAsc = [...mergedYears].sort((a, b) => a - b);
  const yearsDesc = [...mergedYears].sort((a, b) => b - a);

  const hasYearFilter = yearFrom !== '' || yearTo !== '';
  const activeFilterCount =
    (genre !== 'all' ? 1 : 0) +
    (status !== 'all' ? 1 : 0) +
    (hasYearFilter ? 1 : 0);

  const resetAdvancedFilters = () => {
    setGenre('all');
    setStatus('all');
    setYearFrom('');
    setYearTo('');
  };

  return (
    <section className="archive-controls-clean">
      {/* SINGLE CLEAN HORIZONTAL TOOLBAR (Identical to WatchlistPage) */}
      <div className="watchlist-toolbar archive-toolbar-row">
        {/* Left: Compact Type Tabs */}
        <div className="watchlist-type-pills" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            className={`watchlist-pill ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            Tümü <span className="pill-count mono">{counts.all ?? 0}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'movie'}
            className={`watchlist-pill ${activeTab === 'movie' ? 'active' : ''}`}
            onClick={() => setActiveTab('movie')}
          >
            <Film size={14} strokeWidth={1.6} /> Filmler{' '}
            <span className="pill-count mono">{counts.movie ?? 0}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'series'}
            className={`watchlist-pill ${activeTab === 'series' ? 'active' : ''}`}
            onClick={() => setActiveTab('series')}
          >
            <Tv size={14} strokeWidth={1.6} /> Diziler{' '}
            <span className="pill-count mono">{counts.series ?? 0}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'favorites'}
            className={`watchlist-pill ${activeTab === 'favorites' ? 'active' : ''}`}
            onClick={() => setActiveTab('favorites')}
          >
            <Heart size={13} strokeWidth={1.6} /> Favoriler{' '}
            <span className="pill-count mono">{counts.favorites ?? 0}</span>
          </button>
        </div>

        {/* Right: Search + Sort + Collapsible Filter Trigger */}
        <div className="watchlist-controls-right archive-controls-right">
          {setSearchQuery && (
            <div className="watchlist-search-box">
              <Search size={14} className="search-icon" />
              <input
                type="text"
                placeholder="Arşivde ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="watchlist-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchQuery('')}
                  title="Aramayı temizle"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}

          <div className="cine-select watchlist-sort-select">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sıralama">
              <option value="date_desc">Son Eklenen</option>
              <option value="rating_desc">En Yüksek Puan</option>
              <option value="imdb_desc">En Yüksek IMDb</option>
              <option value="year_desc">En Yeni (Yıl)</option>
              <option value="year_asc">Klasikler (Eski)</option>
              <option value="title_asc">Alfabetik (A–Z)</option>
            </select>
          </div>

          <button
            type="button"
            className={`archive-filter-toggle-btn ${showFilters || activeFilterCount > 0 ? 'is-active' : ''}`}
            onClick={() => setShowFilters((prev) => !prev)}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal size={14} strokeWidth={1.6} />
            <span>Filtrele</span>
            {activeFilterCount > 0 && (
              <span className="filter-active-badge mono">{activeFilterCount}</span>
            )}
          </button>
        </div>
      </div>

      {/* COLLAPSIBLE FILTER PANEL (Hidden by default; toggles on "Filtrele" click) */}
      {showFilters && (
        <div className="archive-collapsible-filters">
          <div className="archive-adv-top">
            <div className="archive-adv-group">
              <span className="archive-adv-label mono">DURUM</span>
              <div className="cine-select">
                <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Durum">
                  <option value="all">Tüm Durumlar</option>
                  <option value="watched">İzlendi</option>
                  <option value="watching">İzleniyor</option>
                  <option value="plan_to_watch">İzlenecek</option>
                  <option value="dropped">Bırakıldı</option>
                </select>
              </div>
            </div>

            <div className="archive-adv-group">
              <span className="archive-adv-label mono">YIL ARALIĞI</span>
              <div className={`cine-year-range ${hasYearFilter ? 'is-active' : ''}`}>
                <select
                  value={yearFrom}
                  onChange={(e) => setYearFrom(e.target.value)}
                  aria-label="Başlangıç yılı"
                  className="mono"
                >
                  <option value="">Min</option>
                  {yearsAsc.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <span className="cine-range-dash">–</span>
                <select
                  value={yearTo}
                  onChange={(e) => setYearTo(e.target.value)}
                  aria-label="Bitiş yılı"
                  className="mono"
                >
                  <option value="">Maks</option>
                  {yearsDesc.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                className="archive-reset-filters-btn"
                onClick={resetAdvancedFilters}
              >
                <RotateCcw size={13} strokeWidth={1.6} /> Filtreleri Sıfırla
              </button>
            )}
          </div>

          <div className="archive-adv-genres">
            <span className="archive-adv-label mono">TÜRLER</span>
            <div className="archive-genre-pills-wrap">
              {genreChips.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`cine-chip ${genre === g ? 'active' : ''}`}
                  onClick={() => setGenre(g)}
                >
                  {g === 'all' ? 'Tüm Türler' : g}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ControlsSection;
