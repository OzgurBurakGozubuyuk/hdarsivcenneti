import React, { useState, useEffect, useRef, useMemo } from 'react';
import { hiResPoster, formatRating } from '../utils/poster';

const STATUS_LABELS = {
  watched: 'İzlendi',
  watching: 'İzleniyor',
  plan_to_watch: 'İzlenecek',
  dropped: 'Bırakıldı',
};

const CommandPalette = ({ isOpen, onClose, items = [], onOpenDetail }) => {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // all, movie, series, plan_to_watch, favorites
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Focus input whenever opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setFilterType('all');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Filter items matching query and type
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      // Type filter
      if (filterType === 'movie' && item.type !== 'movie') return false;
      if (filterType === 'series' && item.type !== 'series') return false;
      if (filterType === 'plan_to_watch' && item.status !== 'plan_to_watch') return false;
      if (filterType === 'favorites' && !item.favorite) return false;

      // Query filter: title, originalTitle, director, cast, year
      if (!q) return true;
      const titleMatch = item.title?.toLowerCase().includes(q);
      const origMatch = item.originalTitle?.toLowerCase().includes(q);
      const dirMatch = item.director?.toLowerCase().includes(q);
      const yearMatch = String(item.year || '').includes(q);
      const genreMatch = item.genre?.some((g) => g.toLowerCase().includes(q));
      const castMatch = item.cast?.some((c) => c.toLowerCase().includes(q));

      return titleMatch || origMatch || dirMatch || yearMatch || genreMatch || castMatch;
    });
  }, [items, query, filterType]);

  // Reset selected index if results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [query, filterType]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector('.cmd-item.is-selected');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) {
        setSelectedIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        onOpenDetail(filtered[selectedIndex]);
        onClose();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="cmd-backdrop" onClick={onClose}>
      <div
        className="cmd-palette"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        role="dialog"
        aria-modal="true"
        aria-label="Hızlı Film Arama"
      >
        {/* Input Bar */}
        <div className="cmd-input-wrap">
          <button
            type="button"
            className="cmd-back-btn"
            onClick={onClose}
            title="Aramayı Kapat / Geri Dön"
          >
            <i className="fa-solid fa-arrow-left"></i>
            <span>Geri</span>
          </button>
          <i className="fa-solid fa-magnifying-glass cmd-search-icon" aria-hidden="true"></i>
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Film, yönetmen, oyuncu veya yıl ara..."
            autoComplete="off"
            spellCheck="false"
          />
          {query && (
            <button
              type="button"
              className="cmd-clear-btn"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              title="Aramayı Temizle"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          )}
          <button
            type="button"
            className="cmd-close-kbd"
            onClick={onClose}
            title="Kapat (ESC)"
          >
            ESC
          </button>
        </div>

        {/* Quick Filter Chips */}
        <div className="cmd-filters">
          <button
            type="button"
            className={`cmd-filter-pill ${filterType === 'all' ? 'active' : ''}`}
            onClick={() => setFilterType('all')}
          >
            Tümü ({items.length})
          </button>
          <button
            type="button"
            className={`cmd-filter-pill ${filterType === 'movie' ? 'active' : ''}`}
            onClick={() => setFilterType('movie')}
          >
            Filmler
          </button>
          <button
            type="button"
            className={`cmd-filter-pill ${filterType === 'series' ? 'active' : ''}`}
            onClick={() => setFilterType('series')}
          >
            Diziler
          </button>
          <button
            type="button"
            className={`cmd-filter-pill ${filterType === 'plan_to_watch' ? 'active' : ''}`}
            onClick={() => setFilterType('plan_to_watch')}
          >
            <i className="fa-regular fa-bookmark"></i> İzleme Listesi
          </button>
          <button
            type="button"
            className={`cmd-filter-pill ${filterType === 'favorites' ? 'active' : ''}`}
            onClick={() => setFilterType('favorites')}
          >
            <i className="fa-solid fa-heart" style={{ color: '#E11D48' }}></i> Favoriler
          </button>
        </div>

        {/* Results List */}
        <div className="cmd-results" ref={listRef}>
          {filtered.length === 0 ? (
            <div className="cmd-empty">
              <i className="fa-solid fa-film"></i>
              <p>"{query}" ile eşleşen yapım bulunamadı.</p>
              <span className="cmd-empty-hint">Farklı bir arama terimi veya filtre deneyin.</span>
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const rating = formatRating(item.personalRating) || formatRating(item.imdbRating);
              return (
                <div
                  key={item._id || idx}
                  className={`cmd-item ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => {
                    onOpenDetail(item);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                >
                  {/* Poster Thumbnail */}
                  <div className="cmd-thumb">
                    {item.posterUrl ? (
                      <img src={hiResPoster(item.posterUrl, 'w92')} alt={item.title} loading="lazy" />
                    ) : (
                      <div className="cmd-thumb-fallback">
                        <i className="fa-solid fa-film"></i>
                      </div>
                    )}
                  </div>

                  {/* Main Info */}
                  <div className="cmd-info">
                    <div className="cmd-title-row">
                      <h4 className="cmd-title">{item.title}</h4>
                      {item.type === 'series' && <span className="cmd-badge mono">DİZİ</span>}
                      {item.favorite && (
                        <i className="fa-solid fa-heart" style={{ color: '#E11D48', fontSize: '0.75rem' }} title="Favori"></i>
                      )}
                    </div>
                    <div className="cmd-sub-row">
                      {item.director && <span className="cmd-director">{item.director}</span>}
                      {item.genre && item.genre.length > 0 && (
                        <span className="cmd-genre">{item.genre.slice(0, 2).join(' · ')}</span>
                      )}
                    </div>
                  </div>

                  {/* Right Metadata */}
                  <div className="cmd-meta mono">
                    {item.year && <span className="cmd-year">{item.year}</span>}
                    {rating && (
                      <span className="cmd-rating">
                        <i className="fa-solid fa-star"></i> {rating}
                      </span>
                    )}
                    <span className={`cmd-status status-${item.status}`}>
                      {STATUS_LABELS[item.status] || ''}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="cmd-footer">
          <div className="cmd-shortcuts">
            <span>
              <kbd className="cmd-key">↑</kbd>
              <kbd className="cmd-key">↓</kbd> Gezin
            </span>
            <span>
              <kbd className="cmd-key">↵</kbd> Detayı Aç
            </span>
            <span>
              <kbd className="cmd-key">ESC</kbd> Kapat
            </span>
          </div>
          <span className="cmd-count mono">{filtered.length} sonuç</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
