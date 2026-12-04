import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { hiResPoster, formatRating } from '../utils/poster';

const STATUS_LABEL = {
  watched: 'İzlendi',
  watching: 'İzleniyor',
  plan_to_watch: 'İzlenecek',
  dropped: 'Bırakıldı',
};

const MediaCard = ({
  item,
  onOpenDetail,
  onOpenEdit,
  onDelete,
  onToggleFavorite,
  onOpenEpisodeTracker,
  onRecommend,
  onQuickStatusUpdate,
}) => {
  const [imageError, setImageError] = useState(false);
  const isSeries = item.type === 'series';
  const rating = formatRating(item.personalRating) || formatRating(item.imdbRating);
  const ratingIsPersonal = !!formatRating(item.personalRating);

  const isWatchlist = item.status === 'plan_to_watch';
  const isWatched = item.status === 'watched';
  const isFavorite = !!item.favorite;
  const hasMemoryEntry = Boolean(
    (item.privateNote && item.privateNote.trim()) ||
      (item.favoriteQuote && item.favoriteQuote.trim()) ||
      (Array.isArray(item.moodTags) && item.moodTags.length > 0)
  );

  const stop = (fn) => (e) => {
    e.stopPropagation();
    if (fn) fn();
  };

  const handleToggleWatchlist = (e) => {
    e.stopPropagation();
    if (onQuickStatusUpdate) {
      onQuickStatusUpdate(item, isWatchlist ? 'dropped' : 'plan_to_watch');
    }
  };

  const handleToggleWatchedOrFavorite = (e) => {
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(item._id);
    }
  };

  return (
    <article
      className="poster-card"
      onClick={() => onOpenDetail(item)}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpenDetail(item)}
      aria-label={`${item.title} ${item.year || ''}`}
    >
      <div className="poster-frame">
        {item.posterUrl && !imageError ? (
          <img
            src={hiResPoster(item.posterUrl, 'w500')}
            alt={item.title}
            className="poster-img"
            loading="lazy"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="poster-fallback">
            <i className="fa-solid fa-film"></i>
            <span>{item.title}</span>
          </div>
        )}

        {/* Top-left format badges */}
        <div className="poster-badges">
          {isSeries && <span className="poster-badge mono">DİZİ</span>}
          {item.status === 'watching' && isSeries && (
            <span className="poster-badge mono accent">
              S{item.currentSeason || 1}·B{item.currentEpisode || 1}
            </span>
          )}
          {hasMemoryEntry && (
            <span
              className="poster-memory-badge"
              title="Anı Defterinde not / replik var"
              aria-label="Kişisel anı notu mevcut"
            >
              <BookOpen size={11} strokeWidth={2.2} />
            </span>
          )}
        </div>

        {/* Top-Right Quick Action Icons (Hover reveal + active states) */}
        <div className="poster-top-actions" onClick={(e) => e.stopPropagation()}>
          {/* Bookmark: Watchlist */}
          <button
            type="button"
            className={`poster-top-btn ${isWatchlist ? 'active-bookmark' : ''}`}
            onClick={handleToggleWatchlist}
            title={isWatchlist ? 'İzleme listesinden çıkar' : 'İzleme listesine ekle'}
            aria-label="İzleme Listesi"
          >
            <i className={`fa-${isWatchlist ? 'solid' : 'regular'} fa-bookmark`}></i>
          </button>

          {/* If item is in watchlist, show a quick 'İzlendi' checkmark button */}
          {isWatchlist ? (
            <button
              type="button"
              className="poster-top-btn hover-watched"
              onClick={(e) => {
                e.stopPropagation();
                if (onQuickStatusUpdate) onQuickStatusUpdate(item, 'watched');
              }}
              title="İzlendi olarak işaretle"
              aria-label="İzlendi Olarak İşaretle"
            >
              <i className="fa-solid fa-check"></i>
            </button>
          ) : (
            <button
              type="button"
              className={`poster-top-btn ${isFavorite ? 'active-fav' : ''}`}
              onClick={handleToggleWatchedOrFavorite}
              title={isFavorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
              aria-label="Beğendim / Favori"
            >
              <i className={`fa-${isFavorite ? 'solid' : 'regular'} fa-heart`}></i>
            </button>
          )}
        </div>

        {/* Center Hover Action Buttons */}
        <div className="poster-actions">
          {isSeries && (
            <button
              className="poster-action"
              onClick={stop(() => onOpenEpisodeTracker(item))}
              title="Bölüm & Sezon takibi"
            >
              <i className="fa-solid fa-list-ol"></i>
            </button>
          )}
          {onRecommend && (
            <button
              className="poster-action"
              onClick={stop(() => onRecommend(item))}
              title="Arkadaşına öner"
            >
              <i className="fa-regular fa-paper-plane"></i>
            </button>
          )}
          <button
            className="poster-action"
            onClick={stop(() => onOpenEdit(item))}
            title="Düzenle"
          >
            <i className="fa-solid fa-pen"></i>
          </button>
          <button
            className="poster-action danger"
            onClick={stop(() => onDelete(item._id, item.title))}
            title="Sil"
          >
            <i className="fa-regular fa-trash-can"></i>
          </button>
        </div>

        {/* Bottom hover info overlay */}
        <div className="poster-info">
          <h3 className="poster-title">{item.title}</h3>
          {item.director && <p className="poster-director">{item.director}</p>}
          <div className="poster-meta mono">
            {item.year && <span>{item.year}</span>}
            {rating && (
              <span className="poster-rating" title={ratingIsPersonal ? 'Senin puanın' : 'IMDb puanı'}>
                <i className="fa-solid fa-star"></i> {rating}
              </span>
            )}
            <span className={`poster-status status-${item.status}`}>
              {STATUS_LABEL[item.status] || ''}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};

export default MediaCard;
