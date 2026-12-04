import React, { useState, useEffect } from 'react';
import { hiResPoster, formatRating } from '../utils/poster';

const STATUS_LABELS = {
  watched: 'İzlendi',
  watching: 'İzleniyor',
  plan_to_watch: 'İzlenecek',
  dropped: 'Bırakıldı',
};

const DetailModal = ({
  item,
  isOpen,
  onClose,
  onOpenEpisodeTracker,
  onRecommend,
  onSavePersonalData,
}) => {
  if (!isOpen || !item) return null;

  const [personalRating, setPersonalRating] = useState(item.personalRating || 0);
  const [personalNotes, setPersonalNotes] = useState(item.personalNotes || '');
  const [status, setStatus] = useState(item.status || 'plan_to_watch');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (item) {
      setPersonalRating(item.personalRating || 0);
      setPersonalNotes(item.personalNotes || '');
      setStatus(item.status || 'plan_to_watch');
      setSaveSuccess(false);
    }
  }, [item]);

  // ESC key listener to close softly
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const getYoutubeEmbedUrl = (url) => {
    if (!url) return null;
    const match = url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
    );
    return match ? `https://www.youtube.com/embed/${match[1]}?rel=0&modestbranding=1` : null;
  };

  const trailerEmbed = getYoutubeEmbedUrl(item.trailerUrl);

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!onSavePersonalData) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await onSavePersonalData(item._id, {
        personalRating: Number(personalRating) || 0,
        personalNotes,
        status,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Error saving personal rating/note:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const isSeries = item.type === 'series';
  const posterSrc = hiResPoster(item.posterUrl, 'w780');

  return (
    <div className="modal-overlay active cine-modal-overlay" onClick={onClose}>
      <div
        className="modal-container detail-container cine-detail-dialog"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
      >
        {/* Backdrop Banner Header */}
        <div className="cine-detail-hero">
          <div
            className="cine-detail-backdrop"
            style={{ backgroundImage: `url(${posterSrc || ''})` }}
          />
          <div className="cine-detail-hero-gradient" />

          {/* Close button */}
          <button
            type="button"
            className="cine-detail-close"
            onClick={onClose}
            title="Kapat (ESC)"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>

          {/* Hero Content Overlay */}
          <div className="cine-detail-hero-content">
            <div className="cine-detail-poster-wrap">
              {item.posterUrl ? (
                <img src={posterSrc} alt={item.title} className="cine-detail-poster" />
              ) : (
                <div className="cine-detail-poster-fallback">
                  <i className="fa-solid fa-film"></i>
                </div>
              )}
            </div>

            <div className="cine-detail-headline">
              <div className="cine-detail-tags">
                <span className="cine-tag type mono">
                  {isSeries ? 'DİZİ' : 'FİLM'}
                </span>
                {item.favorite && (
                  <span className="cine-tag fav">
                    <i className="fa-solid fa-heart"></i> FAVORİ
                  </span>
                )}
                {item.year && <span className="cine-tag mono">{item.year}</span>}
              </div>

              <h1 className="cine-detail-title">{item.title}</h1>

              {item.originalTitle && item.originalTitle !== item.title && (
                <p className="cine-detail-original-title">
                  <em>{item.originalTitle}</em>
                </p>
              )}

              {/* Quick Action Buttons */}
              <div className="cine-detail-actions">
                {onRecommend && (
                  <button
                    type="button"
                    className="cine-btn cine-btn-ghost"
                    onClick={() => {
                      onClose();
                      onRecommend(item);
                    }}
                  >
                    <i className="fa-regular fa-paper-plane"></i> Arkadaşına Öner
                  </button>
                )}

                {isSeries && onOpenEpisodeTracker && (
                  <button
                    type="button"
                    className="cine-btn cine-btn-primary"
                    onClick={() => {
                      onClose();
                      onOpenEpisodeTracker(item);
                    }}
                  >
                    <i className="fa-solid fa-list-ol"></i> Bölüm & Sezon Takibi
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="cine-detail-body">
          {/* Technical Info Strip (Monospace font) */}
          <section className="cine-tech-strip mono">
            <div className="tech-item">
              <span className="tech-label">IMDb</span>
              <span className="tech-value highlight">
                <i className="fa-solid fa-star" style={{ color: '#F59E0B' }}></i>{' '}
                {item.imdbRating ? item.imdbRating.toFixed(1) : '–'}
              </span>
            </div>

            <div className="tech-item">
              <span className="tech-label">SÜRE</span>
              <span className="tech-value">
                {item.runtime || (isSeries ? `${item.seasons || 1} Sezon` : '–')}
              </span>
            </div>

            <div className="tech-item">
              <span className="tech-label">ÜLKE</span>
              <span className="tech-value">{item.country || '–'}</span>
            </div>

            <div className="tech-item">
              <span className="tech-label">YIL</span>
              <span className="tech-value">{item.year || '–'}</span>
            </div>

            <div className="tech-item">
              <span className="tech-label">DURUM</span>
              <span className={`tech-value status-${status}`}>
                {STATUS_LABELS[status] || 'İzlendi'}
              </span>
            </div>
          </section>

          {/* Two-Column Grid: Left Details & Synopsis, Right User Rating/Notes */}
          <div className="cine-detail-columns">
            {/* Left Column: Summary, Genres, Director, Cast */}
            <div className="cine-detail-col-main">
              {/* Summary */}
              {item.summary && (
                <div className="cine-detail-block">
                  <h3 className="cine-block-heading">Özet</h3>
                  <p className="cine-summary-text">{item.summary}</p>
                </div>
              )}

              {/* Genres */}
              {item.genre && item.genre.length > 0 && (
                <div className="cine-detail-block">
                  <h3 className="cine-block-heading">Türler</h3>
                  <div className="cine-chip-group">
                    {item.genre.map((g, idx) => (
                      <span key={idx} className="cine-chip">
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Director & Cast Tags */}
              {(item.director || (item.cast && item.cast.length > 0)) && (
                <div className="cine-detail-block">
                  {item.director && (
                    <div className="cine-credit-row">
                      <span className="credit-label">Yönetmen</span>
                      <span className="credit-val highlight">{item.director}</span>
                    </div>
                  )}

                  {item.cast && item.cast.length > 0 && (
                    <div className="cine-credit-row" style={{ marginTop: '12px' }}>
                      <span className="credit-label">Oyuncular</span>
                      <div className="cine-chip-group" style={{ marginTop: '6px' }}>
                        {(Array.isArray(item.cast) ? item.cast : [item.cast]).map((actor, idx) => (
                          <span key={idx} className="cine-chip cast">
                            {actor}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Trailer Preview Section */}
              <div className="cine-detail-block">
                <h3 className="cine-block-heading">
                  <i className="fa-solid fa-play" style={{ color: '#E11D48', marginRight: '6px' }}></i>
                  Fragman
                </h3>
                {trailerEmbed ? (
                  <div className="cine-trailer-player">
                    <iframe
                      src={trailerEmbed}
                      title={`${item.title} Fragman`}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  </div>
                ) : (
                  <div className="cine-trailer-empty">
                    <p>Bu yapım için kayıtlı bir fragman bulunamadı.</p>
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                        `${item.title} ${item.year || ''} fragman trailer`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cine-btn cine-btn-ghost"
                      style={{ fontSize: '0.85rem' }}
                    >
                      <i className="fa-brands fa-youtube" style={{ color: '#E11D48' }}></i> YouTube'da Ara
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: User's Rating, Status & Personal Notes */}
            <div className="cine-detail-col-side">
              <div className="cine-personal-card">
                <div className="personal-card-header">
                  <h3>Senin Değerlendirmen</h3>
                  <span className="personal-badge mono">KİŞİSEL ARŞİV</span>
                </div>

                <form onSubmit={handleSave} className="personal-card-form">
                  {/* Status Dropdown */}
                  <div className="form-group">
                    <label className="form-label">İzleme Durumu</label>
                    <select
                      className="form-select cine-select"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      <option value="watched">İzlendi</option>
                      <option value="watching">İzleniyor</option>
                      <option value="plan_to_watch">İzleme Listesi (İzlenecek)</option>
                      <option value="dropped">Bırakıldı</option>
                    </select>
                  </div>

                  {/* Personal Rating (1 - 10) */}
                  <div className="form-group">
                    <div className="rating-label-row">
                      <label className="form-label">Puanın (1 - 10)</label>
                      <span className="rating-display mono">
                        {personalRating > 0 ? (
                          <>
                            <i className="fa-solid fa-star" style={{ color: '#F59E0B' }}></i>{' '}
                            {Number(personalRating).toFixed(1)} / 10
                          </>
                        ) : (
                          'Puanlanmadı'
                        )}
                      </span>
                    </div>

                    {/* Star scale buttons */}
                    <div className="star-scale-selector">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
                        <button
                          key={val}
                          type="button"
                          className={`scale-btn mono ${val <= Math.round(personalRating) ? 'filled' : ''}`}
                          onClick={() => setPersonalRating(val)}
                          title={`${val}/10 puan`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Personal Notes */}
                  <div className="form-group">
                    <label className="form-label">Kişisel Notların & İncelemen</label>
                    <textarea
                      className="form-textarea cine-textarea"
                      rows={5}
                      value={personalNotes}
                      onChange={(e) => setPersonalNotes(e.target.value)}
                      placeholder="Bu film veya dizi hakkındaki düşüncelerin, seni etkileyen sahneler..."
                    />
                  </div>

                  {/* Save button & success message */}
                  <div className="personal-actions">
                    <button
                      type="submit"
                      className="cine-btn cine-btn-primary"
                      disabled={isSaving}
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      {isSaving ? (
                        <>
                          <i className="fa-solid fa-circle-notch fa-spin"></i> Kaydediliyor...
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-check"></i> Not & Puanı Kaydet
                        </>
                      )}
                    </button>

                    {saveSuccess && (
                      <div className="save-toast-inline">
                        <i className="fa-solid fa-circle-check"></i> Değerlendirmeniz kaydedildi!
                      </div>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailModal;
