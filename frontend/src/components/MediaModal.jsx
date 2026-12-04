import React, { useState, useEffect } from 'react';
import { mediaAPI } from '../services/api';

const MOOD_TAG_PRESETS = [
  'Kafamı Yaktı',
  'Duygusal',
  'Başyapıt',
  'Tekrar İzlenir',
  'Sürükleyici',
  'Rahatlatıcı',
  'Karanlık',
  'İlham Verici',
];

const WATCH_CONTEXT_PRESETS = [
  'Tek Başıma',
  'Arkadaşlarla',
  'Sinemada',
  'Gece Yarısı',
  'Aileyle',
  'Yağmurlu Günde',
];

const MediaModal = ({
  isOpen,
  onClose,
  onSave,
  editItem,
  onOpenEpisodeTracker,
  showToast,
}) => {
  const isEdit = !!editItem;
  const [editModalTab, setEditModalTab] = useState('community'); // 'community' | 'notebook'

  const [formData, setFormData] = useState({
    type: 'movie',
    title: '',
    originalTitle: '',
    year: '',
    imdbRating: '',
    genre: '',
    director: '',
    cast: '',
    posterUrl: '',
    trailerUrl: '',
    summary: '',
    totalSeasons: 1,
    totalEpisodes: 1,
    currentSeason: '',
    currentEpisode: '',
    status: 'plan_to_watch',
    personalRating: 0,
    personalNotes: '',
    privateNote: '',
    favoriteQuote: '',
    moodTags: [],
    watchContext: '',
    rewatchCount: 1,
    isPinnedFavorite: false,
    favorite: false,
    imdbId: '',
  });

  // External search state
  const [omdbQuery, setOmdbQuery] = useState('');
  const [omdbResults, setOmdbResults] = useState([]);
  const [isSearchingOmdb, setIsSearchingOmdb] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');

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

  useEffect(() => {
    if (editItem) {
      setFormData({
        type: editItem.type || 'movie',
        title: editItem.title || '',
        originalTitle: editItem.originalTitle || '',
        year: editItem.year || '',
        imdbRating: editItem.imdbRating || '',
        genre: Array.isArray(editItem.genre) ? editItem.genre.join(', ') : (editItem.genre || ''),
        director: editItem.director || '',
        cast: Array.isArray(editItem.cast) ? editItem.cast.join(', ') : (editItem.cast || ''),
        posterUrl: editItem.posterUrl || '',
        trailerUrl: editItem.trailerUrl || '',
        summary: editItem.summary || '',
        totalSeasons: editItem.seasons || editItem.totalSeasons || 1,
        totalEpisodes: editItem.episodes || editItem.totalEpisodes || 1,
        currentSeason: editItem.currentSeason || '',
        currentEpisode: editItem.currentEpisode || '',
        status: editItem.status || 'plan_to_watch',
        personalRating: editItem.personalRating || 0,
        personalNotes: editItem.personalNotes || '',
        privateNote: editItem.privateNote || '',
        favoriteQuote: editItem.favoriteQuote || '',
        moodTags: Array.isArray(editItem.moodTags) ? editItem.moodTags : [],
        watchContext: editItem.watchContext || '',
        rewatchCount: Number(editItem.rewatchCount) || 1,
        isPinnedFavorite: !!editItem.isPinnedFavorite,
        favorite: !!editItem.favorite,
        imdbId: editItem.imdbId || '',
      });
    } else {
      setFormData({
        type: 'movie',
        title: '',
        originalTitle: '',
        year: '',
        imdbRating: '',
        genre: '',
        director: '',
        cast: '',
        posterUrl: '',
        trailerUrl: '',
        summary: '',
        totalSeasons: 1,
        totalEpisodes: 1,
        currentSeason: '',
        currentEpisode: '',
        status: 'plan_to_watch',
        personalRating: 0,
        personalNotes: '',
        privateNote: '',
        favoriteQuote: '',
        moodTags: [],
        watchContext: '',
        rewatchCount: 1,
        isPinnedFavorite: false,
        favorite: false,
        imdbId: '',
      });
    }
    setOmdbQuery('');
    setOmdbResults([]);
    setSearchMessage('');
    setEditModalTab('community');
  }, [editItem, isOpen]);

  const toggleMoodTag = (tag) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.moodTags) ? prev.moodTags : [];
      const exists = current.includes(tag);
      return {
        ...prev,
        moodTags: exists ? current.filter((t) => t !== tag) : [...current, tag],
      };
    });
  };

  if (!isOpen) return null;

  const handleSearchOmdb = async () => {
    const q = omdbQuery.trim();
    if (!q) {
      showToast('Lütfen aranacak film veya dizi adını girin.', 'info');
      return;
    }
    setIsSearchingOmdb(true);
    setSearchMessage('');
    try {
      const data = await mediaAPI.searchExternal(q);
      const list = data.results || data.data || [];
      if (data.success && list.length > 0) {
        setOmdbResults(list);
      } else {
        setOmdbResults([]);
        // Don't block the user: pre-fill the title so they can continue manually
        setFormData((prev) => ({ ...prev, title: prev.title || q }));
        setSearchMessage(
          `"${q}" için otomatik sonuç bulunamadı. Başlık forma yazıldı; diğer bilgileri elle doldurup kaydedebilirsiniz.`
        );
      }
    } catch (err) {
      setOmdbResults([]);
      setFormData((prev) => ({ ...prev, title: prev.title || q }));
      setSearchMessage('Harici veri servisine ulaşılamadı. Bilgileri elle girerek kaydedebilirsiniz.');
    } finally {
      setIsSearchingOmdb(false);
    }
  };

  const handleSelectOmdbResult = async (resItem) => {
    try {
      const detail = await mediaAPI.getExternalDetail(resItem.imdbId);
      const m = detail.media || detail.data;
      if (detail.success && m) {
        setFormData((prev) => ({
          ...prev,
          type: m.type || prev.type,
          title: m.title || prev.title,
          originalTitle: m.originalTitle || prev.originalTitle,
          year: m.year || prev.year,
          imdbRating: m.imdbRating || prev.imdbRating,
          genre: Array.isArray(m.genre) ? m.genre.join(', ') : (m.genre || prev.genre),
          director: m.director || prev.director,
          cast: Array.isArray(m.cast) ? m.cast.join(', ') : (m.cast || prev.cast),
          posterUrl: m.posterUrl || resItem.posterUrl || prev.posterUrl,
          trailerUrl: m.trailerUrl || prev.trailerUrl,
          summary: m.summary || prev.summary,
          totalSeasons: m.seasons || m.totalSeasons || prev.totalSeasons,
          totalEpisodes: m.episodes || m.totalEpisodes || prev.totalEpisodes,
          imdbId: m.imdbId || resItem.imdbId,
        }));
        setOmdbResults([]);
        setOmdbQuery('');
        setSearchMessage('');
        showToast('Bilgiler otomatik dolduruldu!', 'success');
      } else {
        // Fall back to the basic search result info
        setFormData((prev) => ({
          ...prev,
          type: resItem.type || prev.type,
          title: resItem.title || prev.title,
          year: parseInt(resItem.year, 10) || prev.year,
          posterUrl: resItem.posterUrl || prev.posterUrl,
          imdbId: resItem.imdbId || prev.imdbId,
        }));
        setOmdbResults([]);
        showToast('Detay bulunamadı, temel bilgiler dolduruldu.', 'info');
      }
    } catch (err) {
      showToast('Detaylar çekilirken hata oluştu.', 'error');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast('Başlık alanı zorunludur.', 'error');
      return;
    }

    const isWatchingSeries = formData.type === 'series' && formData.status === 'watching';
    const parsedCurSeason = parseInt(formData.currentSeason, 10);
    const parsedCurEpisode = parseInt(formData.currentEpisode, 10);

    if (isWatchingSeries && (!parsedCurSeason || parsedCurSeason < 1 || !parsedCurEpisode || parsedCurEpisode < 1)) {
      showToast('İzleniyor durumundaki diziler için kaldığın sezon ve bölümü seçmelisin.', 'error');
      return;
    }

    const payload = {
      ...formData,
      year: formData.year ? parseInt(formData.year, 10) : undefined,
      imdbRating: formData.imdbRating ? parseFloat(formData.imdbRating) : undefined,
      personalRating: parseFloat(formData.personalRating) || 0,
      totalSeasons: formData.type === 'series' ? parseInt(formData.totalSeasons, 10) || 1 : undefined,
      totalEpisodes: formData.type === 'series' ? parseInt(formData.totalEpisodes, 10) || 1 : undefined,
      seasons: formData.type === 'series' ? parseInt(formData.totalSeasons, 10) || 1 : undefined,
      episodes: formData.type === 'series' ? parseInt(formData.totalEpisodes, 10) || 1 : undefined,
      currentSeason: formData.type === 'series' ? (parsedCurSeason || 1) : undefined,
      currentEpisode: formData.type === 'series' ? (parsedCurEpisode || 1) : undefined,
      genre: formData.genre
        ? formData.genre.split(',').map((g) => g.trim()).filter(Boolean)
        : [],
      cast: formData.cast
        ? formData.cast.split(',').map((c) => c.trim()).filter(Boolean)
        : [],
    };

    onSave(payload, editItem?._id);
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleString('tr-TR', {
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

  const editRatingHistory = Array.isArray(editItem?.ratingHistory) ? editItem.ratingHistory : [];
  const notesTimestamp = editItem?.notesUpdatedAt || (editItem?.personalNotes ? editItem?.updatedAt : null);

  return (
    <div className="modal-overlay active" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <h3>{isEdit ? `Değerlendirme & Notlar: ${editItem.title}` : 'Yeni İçerik Ekle'}</h3>
          </div>
          <button className="modal-close-btn" onClick={onClose} title="Kapat">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {isEdit ? (
            /* FOCUSED EDIT SUMMARY STRIP (No bloated locked metadata form!) */
            <div className="edit-media-summary-strip">
              {editItem.posterUrl ? (
                <img src={editItem.posterUrl} alt={editItem.title} className="edit-summary-poster" />
              ) : (
                <div className="edit-summary-poster-fallback">
                  <i className="fa-solid fa-film"></i>
                </div>
              )}
              <div className="edit-summary-info">
                <span className="edit-summary-type mono">
                  {editItem.type === 'series' ? 'DİZİ' : 'FİLM'}
                  {editItem.year ? ` · ${editItem.year}` : ''}
                  {editItem.imdbRating > 0 ? ` · IMDb ${Number(editItem.imdbRating).toFixed(1)}` : ''}
                </span>
                <h4>{editItem.title}</h4>
                {editItem.director && <p>{editItem.director}</p>}
              </div>
            </div>
          ) : (
            <>
              {/* Harici Arama Bölümü - Sadece ekleme modunda gösterilir */}
              <div className="autofill-section">
              <label className="form-label">Otomatik Veri Çek (IMDb / OMDB)</label>
              <div className="autofill-input-group">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Film veya Dizi adını girin (Örn: Inception)"
                  value={omdbQuery}
                  onChange={(e) => setOmdbQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchOmdb();
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleSearchOmdb}
                  disabled={isSearchingOmdb}
                >
                  <i className={`fa-solid ${isSearchingOmdb ? 'fa-spinner fa-spin' : 'fa-magnifying-glass'}`}></i> Ara
                </button>
              </div>

              {omdbResults.length > 0 && (
                <div className="autofill-results">
                  {omdbResults.map((r, i) => (
                    <div
                      key={i}
                      className="autofill-result-item"
                      onClick={() => handleSelectOmdbResult(r)}
                      title="Seç ve formu doldur"
                    >
                      {r.posterUrl ? (
                        <img src={r.posterUrl} alt={r.title} className="autofill-result-poster" />
                      ) : (
                        <div className="autofill-result-poster" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <i className="fa-solid fa-film"></i>
                        </div>
                      )}
                      <div className="autofill-result-info">
                        <span className="autofill-result-title">{r.title}</span>
                        <span className="autofill-result-meta">
                          {r.year} • {r.type === 'series' ? 'Dizi' : 'Film'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {searchMessage && (
                <div className="autofill-notice">
                  <i className="fa-solid fa-circle-info"></i>
                  <span>{searchMessage}</span>
                </div>
              )}
              <p className="autofill-help">
                Arama isteğe bağlıdır — bulunamazsa aşağıdaki formu elle doldurup kaydedebilirsiniz.
              </p>
            </div>

          <div className="form-section-divider">
            Resmi İçerik Bilgileri
          </div>

          <div className="form-group">
            <label className="form-label">Tür</label>
            <div className="type-toggle-group">
              <button
                type="button"
                className={`type-radio-btn ${formData.type === 'movie' ? 'active' : ''}`}
                onClick={() => !isEdit && setFormData({ ...formData, type: 'movie' })}
                disabled={isEdit}
              >
                <i className="fa-solid fa-film"></i> Film
              </button>
              <button
                type="button"
                className={`type-radio-btn ${formData.type === 'series' ? 'active' : ''}`}
                onClick={() => !isEdit && setFormData({ ...formData, type: 'series' })}
                disabled={isEdit}
              >
                <i className="fa-solid fa-tv"></i> Dizi
              </button>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Başlık <span className="req">*</span></label>
              <input
                type="text"
                className={`form-input ${isEdit ? 'locked-field' : ''}`}
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                readOnly={isEdit}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Orijinal Başlık</label>
              <input
                type="text"
                className={`form-input ${isEdit ? 'locked-field' : ''}`}
                value={formData.originalTitle}
                onChange={(e) => setFormData({ ...formData, originalTitle: e.target.value })}
                readOnly={isEdit}
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">Yıl</label>
              <input
                type="number"
                className={`form-input ${isEdit ? 'locked-field' : ''}`}
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                readOnly={isEdit}
              />
            </div>
            <div className="form-group">
              <label className="form-label">IMDb Puanı</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                className={`form-input ${isEdit ? 'locked-field' : ''}`}
                value={formData.imdbRating}
                onChange={(e) => setFormData({ ...formData, imdbRating: e.target.value })}
                readOnly={isEdit}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Türler (Virgülle)</label>
              <input
                type="text"
                className={`form-input ${isEdit ? 'locked-field' : ''}`}
                value={formData.genre}
                onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                readOnly={isEdit}
              />
            </div>
          </div>

          {formData.type === 'series' && (
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Sezon Sayısı</label>
                <input
                  type="number"
                  min="1"
                  className={`form-input ${isEdit ? 'locked-field' : ''}`}
                  value={formData.totalSeasons}
                  onChange={(e) => setFormData({ ...formData, totalSeasons: e.target.value })}
                  readOnly={isEdit}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Toplam Bölüm</label>
                <input
                  type="number"
                  min="1"
                  className={`form-input ${isEdit ? 'locked-field' : ''}`}
                  value={formData.totalEpisodes}
                  onChange={(e) => setFormData({ ...formData, totalEpisodes: e.target.value })}
                  readOnly={isEdit}
                />
              </div>
            </div>
          )}

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Yönetmen</label>
              <input
                type="text"
                className={`form-input ${isEdit ? 'locked-field' : ''}`}
                value={formData.director}
                onChange={(e) => setFormData({ ...formData, director: e.target.value })}
                readOnly={isEdit}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Oyuncular (Virgülle)</label>
              <input
                type="text"
                className={`form-input ${isEdit ? 'locked-field' : ''}`}
                value={formData.cast}
                onChange={(e) => setFormData({ ...formData, cast: e.target.value })}
                readOnly={isEdit}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Afiş URL</label>
              <input
                type="text"
                className={`form-input ${isEdit ? 'locked-field' : ''}`}
                value={formData.posterUrl}
                onChange={(e) => setFormData({ ...formData, posterUrl: e.target.value })}
                readOnly={isEdit}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Fragman URL (YouTube)</label>
              <input
                type="text"
                className={`form-input ${isEdit ? 'locked-field' : ''}`}
                value={formData.trailerUrl}
                onChange={(e) => setFormData({ ...formData, trailerUrl: e.target.value })}
                readOnly={isEdit}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Özet</label>
            <textarea
              className="form-input form-textarea"
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
            ></textarea>
          </div>
            </>
          )}

          {/* Kişisel İzleme Alanı - Düzenlenebilir */}
          {isEdit ? (
            <div className="edit-modal-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={editModalTab === 'community'}
                className={`edit-modal-tab-btn ${editModalTab === 'community' ? 'active' : ''}`}
                onClick={() => setEditModalTab('community')}
              >
                <i className="fa-solid fa-earth-americas"></i> Topluluk İncelemesi
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={editModalTab === 'notebook'}
                className={`edit-modal-tab-btn ${editModalTab === 'notebook' ? 'active' : ''}`}
                onClick={() => setEditModalTab('notebook')}
              >
                <i className="fa-solid fa-lock"></i> Kişisel Defterim (Sadece Ben)
              </button>
            </div>
          ) : (
            <div className="form-section-divider personal-divider">
              <i className="fa-solid fa-user-pen"></i> Kişisel İzleme & Puanlama Alanı
            </div>
          )}

          {(!isEdit || editModalTab === 'community') && (
          <div className="personal-tracking-box">
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Durum</label>
                <select
                  className="form-input"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="plan_to_watch">İzlenecek</option>
                  <option value="watching">İzleniyor</option>
                  <option value="watched">İzlendi</option>
                  <option value="dropped">Bırakıldı</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Senin Puanın (1 - 10)</label>
                <select
                  className="form-input"
                  value={formData.personalRating}
                  onChange={(e) => setFormData({ ...formData, personalRating: e.target.value })}
                >
                  <option value="0">Puan Verilmedi (0)</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <option key={num} value={num}>
                      ★ {num} Puan
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dizi + İzleniyor seçiliyse kaldığın sezon & bölüm zorunlu */}
            {formData.type === 'series' && formData.status === 'watching' && (
              <div className="watching-progress-required-box">
                <div className="watching-req-title mono">
                  KALDIĞIN YER * (ZORUNLU)
                </div>
                <div className="form-grid-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Kaldığın Sezon *</label>
                    <input
                      type="number"
                      min="1"
                      max={Math.max(parseInt(formData.totalSeasons, 10) || 50, 50)}
                      className="form-input"
                      placeholder="Örn: 1"
                      value={formData.currentSeason}
                      onChange={(e) => setFormData({ ...formData, currentSeason: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Kaldığın Bölüm *</label>
                    <input
                      type="number"
                      min="1"
                      max="999"
                      className="form-input"
                      placeholder="Örn: 4"
                      value={formData.currentEpisode}
                      onChange={(e) => setFormData({ ...formData, currentEpisode: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Puan Geçmişi (Tarih & Saatli) */}
            {isEdit && editRatingHistory.length > 0 && (
              <div className="rating-history-box" style={{ marginBottom: '14px' }}>
                <span className="rating-history-label mono">PUAN GÜNCELLEME GEÇMİŞİ</span>
                <div className="rating-history-list">
                  {[...editRatingHistory].reverse().map((h, idx) => (
                    <div key={idx} className="rating-history-row mono">
                      <span className="rh-date">{formatDateTime(h.ratedAt)}</span>
                      <span className="rh-score">★ {h.rating}/10</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="form-group">
              <div className="edit-field-label-row">
                <label className="form-label" style={{ marginBottom: 0 }}>Yorumun / Topluluk İncelemen</label>
                {isEdit && notesTimestamp && (
                  <span className="edit-timestamp-badge mono">
                    Son kayıt: {formatDateTime(notesTimestamp)}
                  </span>
                )}
              </div>
              <textarea
                className="form-input form-textarea"
                placeholder="Bu film/dizi hakkında toplulukla paylaşmak istediğin yorumun..."
                value={formData.personalNotes}
                onChange={(e) => setFormData({ ...formData, personalNotes: e.target.value })}
                style={{ minHeight: '84px', marginTop: '6px' }}
              ></textarea>
            </div>

            <div className="edit-checkboxes-row">
              <label className="checkbox-custom">
                <input
                  type="checkbox"
                  checked={formData.favorite}
                  onChange={(e) => setFormData({ ...formData, favorite: e.target.checked })}
                />
                <span className="checkmark">
                  <i className="fa-solid fa-check"></i>
                </span>
                <span className="checkbox-label">Favorilere Ekle (Kalp)</span>
              </label>

              {isEdit && (
                <label className="checkbox-custom">
                  <input
                    type="checkbox"
                    checked={formData.isPinnedFavorite}
                    onChange={(e) => setFormData({ ...formData, isPinnedFavorite: e.target.checked })}
                  />
                  <span className="checkmark">
                    <i className="fa-solid fa-check"></i>
                  </span>
                  <span className="checkbox-label">Profildeki &quot;Favori 4&apos;lüm&quot;e Sabitle</span>
                </label>
              )}
            </div>
          </div>
          )}

          {/* TAB 2: KİŞİSEL DEFTERİM (SADECE BEN) */}
          {isEdit && editModalTab === 'notebook' && (
            <div className="personal-tracking-box notebook-edit-box">
              <div className="form-group">
                <label className="form-label">
                  <i className="fa-solid fa-lock" style={{ color: '#F97316', marginRight: 6 }}></i>
                  Özel Anı / Notun (Sadece Sen Görebilirsin)
                </label>
                <textarea
                  className="form-input form-textarea"
                  placeholder="Bu yapımla ilgili kendine özel anın, hissettiklerin veya hatırlamak istediğin detaylar..."
                  value={formData.privateNote}
                  onChange={(e) => setFormData({ ...formData, privateNote: e.target.value })}
                  style={{ minHeight: '86px' }}
                ></textarea>
              </div>

              <div className="form-group">
                <label className="form-label">
                  <i className="fa-solid fa-quote-left" style={{ color: '#F97316', marginRight: 6 }}></i>
                  Favori Replik veya Sahne Notu
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder='Örn: "After all this time? Always." veya 58. dakikadaki koridor sahnesi'
                  value={formData.favoriteQuote}
                  onChange={(e) => setFormData({ ...formData, favoriteQuote: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Ruh Hali Etiketleri</label>
                <div className="mood-chips-selector">
                  {MOOD_TAG_PRESETS.map((tag) => {
                    const active = (formData.moodTags || []).includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        className={`mood-select-chip ${active ? 'active' : ''}`}
                        onClick={() => toggleMoodTag(tag)}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">İzleme Ortamı (Kiminle / Nerede?)</label>
                <div className="mood-chips-selector" style={{ marginBottom: '8px' }}>
                  {WATCH_CONTEXT_PRESETS.map((ctx) => {
                    const active = formData.watchContext === ctx;
                    return (
                      <button
                        key={ctx}
                        type="button"
                        className={`mood-select-chip ${active ? 'active' : ''}`}
                        onClick={() =>
                          setFormData({ ...formData, watchContext: active ? '' : ctx })
                        }
                      >
                        {ctx}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Veya kendi ortamını yaz (örn: Yazlıkta gece 02:00)"
                  value={formData.watchContext}
                  onChange={(e) => setFormData({ ...formData, watchContext: e.target.value })}
                />
              </div>

              <div className="rewatch-counter-bar">
                <div>
                  <span className="rewatch-label">Tekrar İzleme Sayacı</span>
                  <span className="rewatch-val mono">{formData.rewatchCount || 1}. İzleyişim</span>
                </div>
                <div className="rewatch-btn-group">
                  <button
                    type="button"
                    className="cine-btn cine-btn-ghost rewatch-step-btn"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        rewatchCount: Math.max((Number(prev.rewatchCount) || 1) - 1, 1),
                      }))
                    }
                    disabled={(Number(formData.rewatchCount) || 1) <= 1}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="cine-btn cine-btn-primary rewatch-plus-btn"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        rewatchCount: (Number(prev.rewatchCount) || 1) + 1,
                      }))
                    }
                  >
                    +1 Tekrar İzledim
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              İptal
            </button>
            {isEdit && editItem.type === 'series' && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  onClose();
                  onOpenEpisodeTracker(editItem);
                }}
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-focus)',
                  color: 'var(--text-primary)',
                }}
              >
                <i className="fa-solid fa-list-check"></i> Bölüm & Sezonları Aç
              </button>
            )}
            <button type="submit" className="btn btn-primary">
              <i className="fa-solid fa-floppy-disk"></i> Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MediaModal;
