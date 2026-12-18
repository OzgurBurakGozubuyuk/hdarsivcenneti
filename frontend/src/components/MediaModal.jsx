import React, { useState, useEffect } from 'react';
import {
  Search,
  SlidersHorizontal,
  Bookmark,
  Play,
  CheckCircle2,
  Heart,
  Star,
  Film,
  Tv,
  X,
  RotateCcw,
  Pin,
  Loader2,
  Check,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { mediaAPI } from '../services/api';
import FilmRobotPanel from './FilmRobotPanel';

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
  archiveItems = [],
  isInArchive,
  onOpenDetail,
  onQuickAdd,
  initialMode = 'search',
  initialRobotPreset = null,
}) => {
  const isEdit = !!editItem;
  const [editModalTab, setEditModalTab] = useState('community'); // 'community' | 'notebook'
  const [addModeTab, setAddModeTab] = useState('search'); // 'search' | 'robot'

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
  const [selectingResultId, setSelectingResultId] = useState('');
  const [searchMessage, setSearchMessage] = useState('');
  const [hoverRating, setHoverRating] = useState(0);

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
    setSelectingResultId('');
    setSearchMessage('');
    setHoverRating(0);
    setEditModalTab('community');
    setAddModeTab(!editItem && initialMode === 'robot' ? 'robot' : 'search');
  }, [editItem, isOpen, initialMode]);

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
        setSearchMessage(
          `"${q}" için sonuç bulunamadı. Farklı bir yazımla veya orijinal adıyla tekrar aramayı dene.`
        );
      }
    } catch (err) {
      setOmdbResults([]);
      setSearchMessage('Harici veri servisine ulaşılamadı. Lütfen biraz sonra tekrar dene.');
    } finally {
      setIsSearchingOmdb(false);
    }
  };

  const handleSelectOmdbResult = async (resItem) => {
    setSelectingResultId(resItem.imdbId || resItem.title);
    try {
      const detail = await mediaAPI.getExternalDetail(resItem.imdbId);
      const m = detail.media || detail.data;
      if (detail.success && m) {
        setFormData((prev) => ({
          ...prev,
          type: m.type || resItem.type || 'movie',
          title: m.title || resItem.title || '',
          originalTitle: m.originalTitle || m.title || resItem.title || '',
          year: m.year || parseInt(resItem.year, 10) || '',
          imdbRating: m.imdbRating || '',
          genre: Array.isArray(m.genre) ? m.genre.join(', ') : (m.genre || ''),
          director: m.director || '',
          cast: Array.isArray(m.cast) ? m.cast.join(', ') : (m.cast || ''),
          posterUrl: m.posterUrl || resItem.posterUrl || '',
          trailerUrl: m.trailerUrl || '',
          summary: m.summary || '',
          totalSeasons: m.seasons || m.totalSeasons || 1,
          totalEpisodes: m.episodes || m.totalEpisodes || 1,
          imdbId: m.imdbId || resItem.imdbId || '',
        }));
        setOmdbResults([]);
        setOmdbQuery('');
        setSearchMessage('');
      } else {
        setFormData((prev) => ({
          ...prev,
          type: resItem.type || 'movie',
          title: resItem.title || '',
          originalTitle: resItem.title || '',
          year: parseInt(resItem.year, 10) || '',
          posterUrl: resItem.posterUrl || '',
          imdbId: resItem.imdbId || '',
        }));
        setOmdbResults([]);
        setOmdbQuery('');
        setSearchMessage('');
      }
    } catch (err) {
      showToast('Detaylar çekilirken hata oluştu.', 'error');
    } finally {
      setSelectingResultId('');
    }
  };

  const handleClearSelection = () => {
    setFormData((prev) => ({
      ...prev,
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
      imdbId: '',
    }));
    setOmdbQuery('');
    setOmdbResults([]);
    setSearchMessage('');
  };

  const normalizeTitle = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/\([^)]*\)/g, '')
      .replace(/[^a-z0-9ğüşıöç]+/gi, ' ')
      .trim();

  const findArchiveMatch = (candidate) => {
    if (!candidate || !Array.isArray(archiveItems) || archiveItems.length === 0) return null;
    const cImdb = String(candidate.imdbId || '').trim();
    const cTitle = normalizeTitle(candidate.title);
    const cOrig = normalizeTitle(candidate.originalTitle);
    const cYear = candidate.year ? parseInt(String(candidate.year).slice(0, 4), 10) : null;

    return (
      archiveItems.find((m) => {
        if (cImdb && m.imdbId && m.imdbId === cImdb) return true;
        const mTitle = normalizeTitle(m.title);
        const mOrig = normalizeTitle(m.originalTitle);
        const titleMatched =
          (cTitle && (mTitle === cTitle || mOrig === cTitle)) ||
          (cOrig && (mTitle === cOrig || mOrig === cOrig));
        if (!titleMatched) return false;
        if (cYear && m.year) {
          return Math.abs(Number(m.year) - cYear) <= 1;
        }
        return true;
      }) || null
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast('Lütfen önce eklemek istediğin film veya diziyi ara ve seç.', 'error');
      return;
    }

    if (!isEdit) {
      const existingDup = findArchiveMatch(formData);
      if (existingDup) {
        showToast('Bu yapım zaten listenizde mevcut.', 'info');
        return;
      }
    }

    const isWatchingSeries = formData.type === 'series' && formData.status === 'watching';
    const parsedCurSeason = parseInt(formData.currentSeason, 10);
    const parsedCurEpisode = parseInt(formData.currentEpisode, 10);

    if (isWatchingSeries && (!parsedCurSeason || parsedCurSeason < 1 || !parsedCurEpisode || parsedCurEpisode < 1)) {
      showToast('İzleniyor durumundaki diziler için kaldığın sezon ve bölümü seçmelisin.', 'error');
      return;
    }

    const effectiveRating =
      formData.status === 'plan_to_watch' ? 0 : parseFloat(formData.personalRating) || 0;

    const payload = {
      ...formData,
      year: formData.year ? parseInt(formData.year, 10) : undefined,
      imdbRating: formData.imdbRating ? parseFloat(formData.imdbRating) : undefined,
      personalRating: effectiveRating,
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

  const isRobotActive = !isEdit && addModeTab === 'robot';
  const hasSelectedTitle = Boolean(formData.title && formData.title.trim());
  const selectedArchiveMatch = !isEdit && hasSelectedTitle ? findArchiveMatch(formData) : null;
  const selectedGenres = formData.genre
    ? String(formData.genre).split(',').map((g) => g.trim()).filter(Boolean).slice(0, 3)
    : [];
  const activeRatingVal = hoverRating || Number(formData.personalRating) || 0;

  return (
    <div className="modal-overlay active" onClick={onClose}>
      <div
        className={`modal-container ${isRobotActive ? 'is-robot-mode' : 'is-compact-cinema-modal'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-wrap">
            <h3>{isEdit ? `Değerlendirme & Notlar: ${editItem.title}` : 'Yeni İçerik Ekle'}</h3>
          </div>
          <button className="modal-close-btn" onClick={onClose} title="Kapat">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {/* 2-Tab Switcher in Add Mode: [ İsimle Ara / Ekle ] | [ Film Robotu ] */}
        {!isEdit && (
          <div className="add-modal-mode-tabs" role="tablist" aria-label="İçerik ekleme modu">
            <button
              type="button"
              role="tab"
              aria-selected={addModeTab === 'search'}
              className={`add-mode-tab-btn ${addModeTab === 'search' ? 'active' : ''}`}
              onClick={() => setAddModeTab('search')}
            >
              <Search size={14} strokeWidth={1.85} />
              <span>İsimle Ara / Ekle</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={addModeTab === 'robot'}
              className={`add-mode-tab-btn ${addModeTab === 'robot' ? 'active' : ''}`}
              onClick={() => setAddModeTab('robot')}
            >
              <SlidersHorizontal size={14} strokeWidth={1.85} />
              <span>Film Robotu</span>
            </button>
          </div>
        )}

        {isRobotActive ? (
          <div className="robot-modal-body">
            <FilmRobotPanel
              isInArchive={isInArchive}
              onQuickAdd={onQuickAdd}
              onOpenDetail={onOpenDetail}
              onCloseModal={onClose}
              initialPreset={initialRobotPreset}
            />
          </div>
        ) : (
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
            <div className="api-add-flow-section">
              {/* API Arama Çubuğu (Seçili yapım yokken veya yeni arama yaparken) */}
              {!hasSelectedTitle ? (
                <>
                  <div className="autofill-section is-modern">
                    <label className="form-label">Film veya Dizi Ara</label>
                    <div className="autofill-input-group">
                      <input
                        type="text"
                        className="form-input modern-search-input"
                        placeholder="Eklemek istediğin film veya dizinin adını yaz (Örn: Interstellar, Dark)..."
                        value={omdbQuery}
                        onChange={(e) => setOmdbQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSearchOmdb();
                          }
                        }}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="cinema-search-btn"
                        onClick={handleSearchOmdb}
                        disabled={isSearchingOmdb}
                      >
                        {isSearchingOmdb ? (
                          <Loader2 size={15} className="trailer-spin-icon" />
                        ) : (
                          <Search size={15} />
                        )}
                        <span>Ara</span>
                      </button>
                    </div>

                    {omdbResults.length > 0 && (
                      <div className="autofill-results">
                        {omdbResults.map((r, i) => {
                          const isSelecting = selectingResultId === (r.imdbId || r.title);
                          const existingMatch = findArchiveMatch(r);
                          const savedLabel =
                            existingMatch?.status === 'plan_to_watch' ? 'Listende' : 'Arşivde';
                          return (
                            <div
                              key={r.imdbId || i}
                              className={`autofill-result-item ${isSelecting ? 'is-loading' : ''} ${
                                existingMatch ? 'is-already-saved' : ''
                              }`}
                              onClick={() => {
                                if (existingMatch) {
                                  showToast(`"${existingMatch.title}" zaten ${savedLabel.toLowerCase()} bulunuyor.`, 'info');
                                  return;
                                }
                                if (!selectingResultId) handleSelectOmdbResult(r);
                              }}
                              title={existingMatch ? `Bu yapım zaten ${savedLabel.toLowerCase()}` : 'Bu yapımı seç'}
                            >
                              {r.posterUrl ? (
                                <img src={r.posterUrl} alt={r.title} className="autofill-result-poster" />
                              ) : (
                                <div className="autofill-result-poster is-fallback">
                                  {r.type === 'series' ? <Tv size={16} /> : <Film size={16} />}
                                </div>
                              )}
                              <div className="autofill-result-info">
                                <span className="autofill-result-title">{r.title}</span>
                                <span className="autofill-result-meta mono">
                                  {r.year || '—'} · {r.type === 'series' ? 'Dizi' : 'Film'}
                                </span>
                              </div>
                              {existingMatch ? (
                                <span className="autofill-saved-pill">
                                  <Check size={12} strokeWidth={2.4} /> {savedLabel}
                                </span>
                              ) : (
                                isSelecting && (
                                  <Loader2 size={15} className="trailer-spin-icon" style={{ color: '#F97316' }} />
                                )
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {searchMessage && (
                      <div className="autofill-notice">
                        <span>{searchMessage}</span>
                      </div>
                    )}
                  </div>

                  {omdbResults.length === 0 && (
                    <div className="add-empty-guidance">
                      <div className="add-guidance-icon">
                        <Film size={22} strokeWidth={1.6} />
                      </div>
                      <p>Önce yukarıdan eklemek istediğin film veya diziyi ara ve seç.</p>
                      <span>Afiş, yönetmen, tür ve IMDb bilgileri otomatik olarak eklenecek.</span>
                    </div>
                  )}
                </>
              ) : (
                <>
                {/* SEÇİLİ YAPIM KARTI (Kompakt & Şık Önizleme) */}
                <div className="selected-media-preview-card">
                  <div className="selected-preview-poster-wrap">
                    {formData.posterUrl ? (
                      <img
                        src={formData.posterUrl}
                        alt={formData.title}
                        className="selected-preview-poster"
                      />
                    ) : (
                      <div className="selected-preview-poster-fallback">
                        {formData.type === 'series' ? <Tv size={22} /> : <Film size={22} />}
                      </div>
                    )}
                  </div>

                  <div className="selected-preview-body">
                    <div className="selected-preview-top">
                      <div>
                        <div className="selected-preview-meta mono">
                          <span className="selected-type-chip">
                            {formData.type === 'series' ? 'DİZİ' : 'FİLM'}
                          </span>
                          {formData.year && <span>{formData.year}</span>}
                          {Number(formData.imdbRating) > 0 && (
                            <span className="selected-imdb-chip">
                              <Star size={11} fill="currentColor" strokeWidth={0} />
                              {Number(formData.imdbRating).toFixed(1)}
                            </span>
                          )}
                        </div>
                        <h4 className="selected-preview-title">{formData.title}</h4>
                      </div>

                      <button
                        type="button"
                        className="selected-change-btn"
                        onClick={handleClearSelection}
                        title="Başka bir yapım seç"
                      >
                        <RotateCcw size={13} />
                        <span>Değiştir</span>
                      </button>
                    </div>

                    {formData.director && (
                      <p className="selected-preview-director">{formData.director}</p>
                    )}

                    {selectedGenres.length > 0 && (
                      <div className="selected-preview-genres">
                        {selectedGenres.map((g) => (
                          <span key={g} className="selected-genre-pill">
                            {g}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {selectedArchiveMatch && (
                  <div className="selected-duplicate-warning">
                    <div className="selected-dup-left">
                      <AlertCircle size={16} strokeWidth={1.9} />
                      <span>Bu yapım zaten arşivinde/listende bulunuyor.</span>
                    </div>
                    {onOpenDetail && (
                      <button
                        type="button"
                        className="selected-dup-detail-btn"
                        onClick={() => {
                          onClose();
                          onOpenDetail(selectedArchiveMatch);
                        }}
                      >
                        <span>Detaya Git</span>
                        <ExternalLink size={12} />
                      </button>
                    )}
                  </div>
                )}
                </>
              )}
            </div>
          )}

          {/* Kişisel İzleme & Puanlama Alanı — Düzenleme modunda her zaman, Ekleme modunda yapım seçilince göster */}
          {(isEdit || hasSelectedTitle) && (
            <>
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
                <div className="cinema-personal-heading">
                  <span>Kişisel İzleme & Puanlama</span>
                </div>
              )}

              {(!isEdit || editModalTab === 'community') && (
                <div className="personal-tracking-box is-cinema-modern">
                  {/* 1. DURUM SEÇİCİ (3 Segmented Pill Butonu) */}
                  <div className="cinema-field-block">
                    <label className="cinema-field-label">İzleme Durumu</label>
                    <div className="cinema-status-pills" role="radiogroup" aria-label="İzleme durumu">
                      {[
                        { value: 'plan_to_watch', label: 'İzlenecek', Icon: Bookmark },
                        { value: 'watching', label: 'İzliyorum', Icon: Play },
                        { value: 'watched', label: 'İzledim', Icon: CheckCircle2 },
                      ].map(({ value, label, Icon }) => {
                        const active = formData.status === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            className={`cinema-status-pill ${active ? 'active' : ''}`}
                            onClick={() => {
                              if (value === 'plan_to_watch') {
                                setHoverRating(0);
                                setFormData({ ...formData, status: value, personalRating: 0 });
                              } else {
                                setFormData({ ...formData, status: value });
                              }
                            }}
                          >
                            <Icon size={15} strokeWidth={1.85} />
                            <span>{label}</span>
                          </button>
                        );
                      })}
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

                  {/* 2. ETKİLEŞİMLİ 1-10 SİNEMATİK PUAN BARI (Sadece İzliyorum / İzledim durumlarında görünür) */}
                  {formData.status !== 'plan_to_watch' && (
                  <div className="cinema-field-block">
                    <div className="cinema-rating-head">
                      <label className="cinema-field-label" style={{ marginBottom: 0 }}>
                        Senin Puanın
                      </label>
                      <div className="cinema-rating-display">
                        {activeRatingVal > 0 ? (
                          <span className="cinema-rating-value mono">
                            <Star size={14} fill="currentColor" strokeWidth={0} />
                            <strong>{activeRatingVal}</strong>
                            <small>/10</small>
                          </span>
                        ) : (
                          <span className="cinema-rating-none">Puan Verilmedi</span>
                        )}
                        {Number(formData.personalRating) > 0 && (
                          <button
                            type="button"
                            className="cinema-rating-clear"
                            onClick={() => {
                              setFormData({ ...formData, personalRating: 0 });
                              setHoverRating(0);
                            }}
                          >
                            Temizle
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      className="cinema-rating-bar"
                      onMouseLeave={() => setHoverRating(0)}
                      role="group"
                      aria-label="1 ile 10 arası puan seç"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                        const isLit = num <= activeRatingVal;
                        const isExact = Number(formData.personalRating) === num;
                        return (
                          <button
                            key={num}
                            type="button"
                            className={`cinema-rating-cell mono ${isLit ? 'is-lit' : ''} ${isExact ? 'is-exact' : ''}`}
                            onMouseEnter={() => setHoverRating(num)}
                            onClick={() =>
                              setFormData({
                                ...formData,
                                personalRating: Number(formData.personalRating) === num ? 0 : num,
                              })
                            }
                            title={isExact ? 'Puanı temizle' : `${num}/10 puan ver`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  )}

                  {/* Puan Geçmişi (Tarih & Saatli) */}
                  {isEdit && editRatingHistory.length > 0 && (
                    <div className="rating-history-box">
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

                  {/* 3. YORUM / İNCELEME KUTUSU */}
                  <div className="cinema-field-block">
                    <div className="edit-field-label-row">
                      <label className="cinema-field-label" style={{ marginBottom: 0 }}>
                        Yorumun / İncelemen
                      </label>
                      {isEdit && notesTimestamp && (
                        <span className="edit-timestamp-badge mono">
                          Son kayıt: {formatDateTime(notesTimestamp)}
                        </span>
                      )}
                    </div>
                    <textarea
                      className="cinema-review-textarea"
                      placeholder="Bu yapım hakkında düşüncelerini veya kısa incelemeni paylaş..."
                      value={formData.personalNotes}
                      onChange={(e) => setFormData({ ...formData, personalNotes: e.target.value })}
                      rows={3}
                    />
                  </div>

                  {/* 4. FAVORİ ANAHTARI (Modern Toggle Pill Butonları) */}
                  <div className="cinema-toggles-row">
                    <button
                      type="button"
                      className={`cinema-fav-toggle ${formData.favorite ? 'is-active' : ''}`}
                      onClick={() => setFormData({ ...formData, favorite: !formData.favorite })}
                      aria-pressed={formData.favorite}
                    >
                      <Heart
                        size={15}
                        strokeWidth={1.9}
                        fill={formData.favorite ? 'currentColor' : 'none'}
                      />
                      <span>{formData.favorite ? 'Favorilerimde' : 'Favorilerime Ekle'}</span>
                    </button>

                    {isEdit && (
                      <button
                        type="button"
                        className={`cinema-pin-toggle ${formData.isPinnedFavorite ? 'is-active' : ''}`}
                        onClick={() =>
                          setFormData({ ...formData, isPinnedFavorite: !formData.isPinnedFavorite })
                        }
                        aria-pressed={formData.isPinnedFavorite}
                      >
                        <Pin size={14} strokeWidth={1.9} />
                        <span>
                          {formData.isPinnedFavorite ? "Favori 4'lümde Sabit" : "Favori 4'lüme Sabitle"}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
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
            <button
              type="submit"
              className="btn btn-primary cinema-save-submit-btn"
              disabled={!isEdit && (!hasSelectedTitle || !!selectedArchiveMatch)}
            >
              <i className="fa-solid fa-floppy-disk"></i> Kaydet
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};

export default MediaModal;
