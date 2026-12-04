import React from 'react';
import {
  Star,
  Lock,
  Quote,
  MapPin,
  RotateCcw,
  Pencil,
  Film,
  Tv,
  Sparkles,
} from 'lucide-react';
import MediaCard from './MediaCard';
import { hiResPoster, formatRating } from '../utils/poster';

const MediaGrid = ({
  items,
  sectionTitle,
  loading = false,
  viewMode = 'grid',
  hideSectionHead = false,
  onOpenDetail,
  onOpenEdit,
  onDelete,
  onToggleFavorite,
  onOpenEpisodeTracker,
  onOpenAddModal,
  onSeedData,
  onRecommend,
  onQuickStatusUpdate,
}) => {
  return (
    <section className="cine-grid-section">
      {!hideSectionHead && (
        <div className="cine-section-head">
          <h2 className="cine-section-title">{sectionTitle}</h2>
          <span className="cine-section-count mono">
            {loading ? 'Yükleniyor...' : `${String(items.length).padStart(2, '0')} yapım`}
          </span>
        </div>
      )}

      {loading ? (
        /* Shimmer Skeleton Grid */
        <div className="poster-grid">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div key={idx} className="poster-skeleton">
              <div className="skeleton-media cine-shimmer"></div>
              <div className="skeleton-meta">
                <div className="skeleton-line title cine-shimmer"></div>
                <div className="skeleton-line sub cine-shimmer"></div>
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="cine-empty">
          <i className="fa-solid fa-film"></i>
          <h3>Burada henüz bir şey yok</h3>
          <p>Filtrelere uyan yapım bulunamadı ya da arşivin boş.</p>
          <div className="cine-empty-actions">
            <button className="cine-btn cine-btn-primary" onClick={onOpenAddModal}>
              <i className="fa-solid fa-plus"></i> Yeni Ekle
            </button>
            <button className="cine-btn cine-btn-ghost" onClick={onSeedData}>
              <i className="fa-solid fa-database"></i> Örnek Veri Yükle
            </button>
          </div>
        </div>
      ) : viewMode === 'notebook' ? (
        /* ANİ DEFTERİ (PERSONAL CINEMA NOTEBOOK) HORIZONTAL VIEW */
        <div className="notebook-list">
          {items.map((item) => {
            const rating = formatRating(item.personalRating);
            const moods = Array.isArray(item.moodTags) ? item.moodTags : [];
            const hasQuote = Boolean(item.favoriteQuote && item.favoriteQuote.trim());
            const hasPrivate = Boolean(item.privateNote && item.privateNote.trim());
            const rewatchCount = Number(item.rewatchCount) || 1;

            return (
              <article
                key={item._id}
                className="notebook-card"
                onClick={() => onOpenDetail(item)}
              >
                {/* Left: Crisp 2:3 Poster */}
                <div className="notebook-poster-wrap">
                  {item.posterUrl ? (
                    <img
                      src={hiResPoster(item.posterUrl, 'w342')}
                      alt={item.title}
                      loading="lazy"
                      className="notebook-poster"
                    />
                  ) : (
                    <div className="notebook-poster-fallback">
                      {item.type === 'series' ? <Tv size={22} /> : <Film size={22} />}
                    </div>
                  )}
                </div>

                {/* Right: Personal Cinema Memory Body */}
                <div className="notebook-body">
                  <div className="notebook-head-row">
                    <div className="notebook-title-group">
                      <h3 className="notebook-title">{item.title}</h3>
                      <div className="notebook-meta mono">
                        {item.year && <span>{item.year}</span>}
                        {item.director && <span>{item.director}</span>}
                        <span>{item.type === 'series' ? 'DİZİ' : 'FİLM'}</span>
                        {rewatchCount > 1 && (
                          <span className="notebook-rewatch-pill">
                            <RotateCcw size={11} strokeWidth={1.75} /> {rewatchCount}× izlendi
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="notebook-head-right">
                      {rating && (
                        <span className="notebook-score mono">
                          <Star size={12} fill="currentColor" strokeWidth={0} /> {rating}
                          <small>/10</small>
                        </span>
                      )}
                      <button
                        type="button"
                        className="notebook-edit-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenEdit(item);
                        }}
                        title="Kişisel defteri & incelemeyi düzenle"
                      >
                        <Pencil size={14} strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>

                  {/* Mood Tags + Watch Context Row */}
                  {(moods.length > 0 || item.watchContext) && (
                    <div className="notebook-tags-row">
                      {moods.map((tag) => (
                        <span key={tag} className="notebook-mood-tag">
                          {tag}
                        </span>
                      ))}
                      {item.watchContext && (
                        <span className="notebook-context-tag mono">
                          <MapPin size={11} strokeWidth={1.6} /> {item.watchContext}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Favorite Quote */}
                  {hasQuote && (
                    <blockquote className="notebook-quote">
                      <Quote size={13} className="notebook-quote-icon" />
                      <span>“{item.favoriteQuote}”</span>
                    </blockquote>
                  )}

                  {/* Private Personal Note */}
                  {hasPrivate && (
                    <div className="notebook-private-note">
                      <Lock size={12} strokeWidth={1.6} className="notebook-lock-icon" />
                      <p>{item.privateNote}</p>
                    </div>
                  )}

                  {/* Gentle prompt if no personal memory added yet */}
                  {!hasQuote && !hasPrivate && moods.length === 0 && !item.watchContext && (
                    <p className="notebook-empty-hint">
                      <Sparkles size={12} strokeWidth={1.5} /> Henüz kişisel anı, favori replik veya ruh hali etiketi eklemedin — sağ üstteki kalem ikonuyla defterine ekleyebilirsin.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="poster-grid">
          {items.map((item) => (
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
    </section>
  );
};

export default MediaGrid;
