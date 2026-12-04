import React, { useState } from 'react';
import { episodeAPI } from '../services/api';

const EpisodeTrackerModal = ({
  item,
  isOpen,
  onClose,
  onUpdateMedia,
  showToast,
}) => {
  const [activeSeason, setActiveSeason] = useState(1);
  const [openComments, setOpenComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [isSyncing, setIsSyncing] = useState(false);

  // ESC key listener to close softly
  React.useEffect(() => {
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

  if (!isOpen || !item) return null;

  // Group episodes by season from item.episodeTrack or generate standard list
  const totalSeasons = Math.max(item.seasons || item.totalSeasons || 1, 1);
  const seasonNumbers = Array.from({ length: totalSeasons }, (_, i) => i + 1);

  // Calculate episodes for activeSeason
  const episodeTrack = item.episodeTrack || {};

  // Find all keys for current season (e.g. S1:E1)
  const currentSeasonKeys = Object.keys(episodeTrack).filter((k) => {
    const match = k.match(/S(\d+):E(\d+)/i);
    return match && parseInt(match[1], 10) === activeSeason;
  });

  // Determine number of episodes for this season
  let seasonEpisodesCount = 10; // default
  if (currentSeasonKeys.length > 0) {
    const maxEp = Math.max(
      ...currentSeasonKeys.map((k) => {
        const m = k.match(/S\d+:E(\d+)/i);
        return m ? parseInt(m[1], 10) : 0;
      })
    );
    seasonEpisodesCount = Math.max(maxEp, 1);
  } else if ((item.episodes || item.totalEpisodes) && totalSeasons > 0) {
    seasonEpisodesCount = Math.max(Math.ceil((item.episodes || item.totalEpisodes) / totalSeasons), 1);
  }

  const episodeNumbers = Array.from({ length: seasonEpisodesCount }, (_, i) => i + 1);

  // Handle Mark Current Position
  const handleSetCurrentPosition = async (seasonNum, epNum) => {
    try {
      const res = await episodeAPI.setCurrentPosition(item._id, seasonNum, epNum);
      if (res.success && res.media) {
        onUpdateMedia(res.media);
        showToast(`Kaldığın yer güncellendi: S${seasonNum}:B${epNum}`, 'success');
      }
    } catch (err) {
      showToast('Kaldığın yer güncellenirken hata oluştu.', 'error');
    }
  };

  // Handle Toggle Episode Watched
  const handleToggleWatched = async (seasonNum, epNum, currentWatched) => {
    const epKey = `S${seasonNum}:E${epNum}`;
    const epData = episodeTrack[epKey] || {};
    const newWatched = !currentWatched;

    try {
      const res = await episodeAPI.updateEpisode(item._id, seasonNum, epNum, {
        watched: newWatched,
        rating: epData.rating,
        note: epData.note,
      });
      if (res.success && res.media) {
        onUpdateMedia(res.media);
        showToast(
          newWatched ? `Bölüm ${epNum} izlendi olarak işaretlendi.` : `Bölüm ${epNum} işareti kaldırıldı.`,
          'info'
        );
      }
    } catch (err) {
      showToast('Bölüm güncellenirken hata oluştu.', 'error');
    }
  };

  // Handle Save Comment & Rating
  const handleSaveComment = async (seasonNum, epNum) => {
    const epKey = `S${seasonNum}:E${epNum}`;
    const epData = episodeTrack[epKey] || {};
    const noteText = commentInputs[epKey] !== undefined ? commentInputs[epKey] : (epData.note || '');

    try {
      const res = await episodeAPI.updateEpisode(item._id, seasonNum, epNum, {
        watched: epData.watched !== undefined ? epData.watched : true,
        rating: epData.rating,
        note: noteText,
      });
      if (res.success && res.media) {
        onUpdateMedia(res.media);
        showToast(`S${seasonNum}:B${epNum} yorumu kaydedildi!`, 'success');
        setOpenComments((prev) => ({ ...prev, [epKey]: false }));
      }
    } catch (err) {
      showToast('Yorum kaydedilirken hata oluştu.', 'error');
    }
  };

  // Handle Rate Episode
  const handleRateEpisode = async (seasonNum, epNum, ratingVal) => {
    const epKey = `S${seasonNum}:E${epNum}`;
    const epData = episodeTrack[epKey] || {};

    try {
      const res = await episodeAPI.updateEpisode(item._id, seasonNum, epNum, {
        watched: true, // auto-mark watched on rate
        rating: ratingVal,
        note: epData.note,
      });
      if (res.success && res.media) {
        onUpdateMedia(res.media);
        showToast(`Bölüm puanlandı: ${ratingVal} Yıldız`, 'success');
      }
    } catch (err) {
      showToast('Puan verilirken hata oluştu.', 'error');
    }
  };

  // Auto-fetch TVMaze episodes
  const handleSyncTvMaze = async () => {
    setIsSyncing(true);
    try {
      const res = await episodeAPI.fetchEpisodes(item._id);
      if (res.success && res.media) {
        onUpdateMedia(res.media);
        showToast('Bölümler başarıyla güncellendi!', 'success');
      } else {
        showToast(res.message || 'Bölüm bilgisi bulunamadı.', 'info');
      }
    } catch (err) {
      showToast('Bölümler çekilirken hata oluştu.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="modal-overlay active" onClick={onClose}>
      <div className="modal-container episode-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <h3>{item.title} - Bölüm & Sezon Takibi</h3>
            <p className="ep-tracker-sub">
              Kaldığın yer: S{item.currentSeason || 1}:B{item.currentEpisode || 1} • Sezon {activeSeason}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              className="btn btn-secondary"
              onClick={handleSyncTvMaze}
              disabled={isSyncing}
              style={{ fontSize: '0.78rem', padding: '6px 12px' }}
              title="TVMaze veri tabanından bölüm isimlerini otomatik çek"
            >
              <i className={`fa-solid ${isSyncing ? 'fa-spinner fa-spin' : 'fa-arrows-rotate'}`}></i>{' '}
              {isSyncing ? 'Çekiliyor...' : 'Bölümleri Çek'}
            </button>
            <button className="modal-close-btn" onClick={onClose} title="Kapat">
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <div className="ep-tracker-body">
          {/* Season Tabs */}
          <div className="season-tabs-bar">
            {seasonNumbers.map((sNum) => (
              <button
                key={sNum}
                className={`season-tab-btn ${activeSeason === sNum ? 'active' : ''}`}
                onClick={() => setActiveSeason(sNum)}
              >
                Sezon {sNum}
              </button>
            ))}
          </div>

          {/* Episodes List */}
          <div className="episodes-list">
            {episodeNumbers.map((epNum) => {
              const epKey = `S${activeSeason}:E${epNum}`;
              const epData = episodeTrack[epKey] || {};
              const isWatched = !!epData.watched;
              const isCurrent =
                (item.currentSeason || 1) === activeSeason &&
                (item.currentEpisode || 1) === epNum;
              const hasComment = epData.note && epData.note.trim();
              const isCommentOpen = !!openComments[epKey];

              return (
                <div
                  key={epNum}
                  className={`ep-card ${isCurrent ? 'is-current' : ''} ${isWatched ? 'is-watched' : ''}`}
                >
                  <div className="ep-card-top">
                    <div className="ep-card-title-wrap">
                      <span className="ep-badge-num">B{epNum}</span>
                      <span className="ep-card-title">
                        {epData.name || `Bölüm ${epNum}`}
                      </span>
                    </div>

                    <div className="ep-card-actions">
                      <button
                        className={`btn-current-bookmark ${isCurrent ? 'active' : ''}`}
                        onClick={() => handleSetCurrentPosition(activeSeason, epNum)}
                        title="Bu bölümü izliyorum olarak kaydet"
                      >
                        <i className="fa-solid fa-bookmark"></i>
                        <span>{isCurrent ? 'Buradasın' : 'Kaldığım Yer'}</span>
                      </button>

                      <button
                        className={`btn-watched-toggle ${isWatched ? 'active' : ''}`}
                        onClick={() => handleToggleWatched(activeSeason, epNum, isWatched)}
                        title={isWatched ? 'İzlendi işaretini kaldır' : 'İzlendi olarak işaretle'}
                      >
                        <i className="fa-solid fa-check"></i>
                      </button>

                      <button
                        className="btn-ep-comment-toggle"
                        onClick={() =>
                          setOpenComments((prev) => ({
                            ...prev,
                            [epKey]: !prev[epKey],
                          }))
                        }
                        title="Bölüm Notu / Yorumu Ekle"
                        style={hasComment ? { borderColor: 'var(--accent-color)', color: '#cdb88f' } : {}}
                      >
                        <i className="fa-solid fa-comment"></i>
                        <span>{hasComment ? 'Not Var' : 'Not Ekle'}</span>
                      </button>

                      {/* Star Rating */}
                      <div className="star-rating-group">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            className="star-btn"
                            onClick={() => handleRateEpisode(activeSeason, epNum, star)}
                            style={{
                              color: (epData.rating || 0) >= star ? 'var(--gold-color)' : 'var(--text-tertiary)',
                            }}
                            title={`${star} Yıldız`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Comment Box */}
                  {(isCommentOpen || hasComment) && (
                    <div className="ep-comment-box">
                      {hasComment && !isCommentOpen && (
                        <div className="ep-comment-display">
                          "{epData.note}"
                        </div>
                      )}

                      {isCommentOpen && (
                        <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Bu bölüm için notun veya yorumun..."
                            value={
                              commentInputs[epKey] !== undefined
                                ? commentInputs[epKey]
                                : epData.note || ''
                            }
                            onChange={(e) =>
                              setCommentInputs((prev) => ({
                                ...prev,
                                [epKey]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveComment(activeSeason, epNum);
                              }
                            }}
                          />
                          <button
                            className="btn btn-primary"
                            onClick={() => handleSaveComment(activeSeason, epNum)}
                            style={{ padding: '6px 14px', fontSize: '0.75rem' }}
                          >
                            Kaydet
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EpisodeTrackerModal;
