import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  FolderPlus,
  Globe,
  Lock,
  Film,
  Plus,
  Trash2,
  Pencil,
  ArrowLeft,
  Search,
  X,
  Check,
  Layers,
  Star,
} from 'lucide-react';
import { collectionAPI } from '../services/api';
import { hiResPoster, formatRating } from '../utils/poster';

const CollectionsPage = ({
  archiveItems = [],
  onOpenDetail,
  showToast,
}) => {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  // Create / Edit Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);

  // Add item picker modal state
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const fetchCollections = useCallback(async () => {
    setLoading(true);
    try {
      const res = await collectionAPI.getAll();
      if (res.success && Array.isArray(res.collections)) {
        setCollections(res.collections);
      }
    } catch (err) {
      console.error('Error fetching collections:', err);
      showToast('Koleksiyonlar yüklenirken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  // ESC closes open modals
  useEffect(() => {
    if (!isFormOpen && !isPickerOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setIsFormOpen(false);
        setIsPickerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFormOpen, isPickerOpen]);

  const selectedCollection = useMemo(
    () => collections.find((c) => c._id === selectedId) || null,
    [collections, selectedId]
  );

  const openCreateModal = () => {
    setEditingCollection(null);
    setTitle('');
    setDescription('');
    setIsPublic(true);
    setIsFormOpen(true);
  };

  const openEditModal = (col, e) => {
    if (e) e.stopPropagation();
    setEditingCollection(col);
    setTitle(col.title || '');
    setDescription(col.description || '');
    setIsPublic(col.isPublic !== false);
    setIsFormOpen(true);
  };

  const handleSaveCollection = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Lütfen bir koleksiyon başlığı girin.', 'info');
      return;
    }
    setSaving(true);
    try {
      if (editingCollection) {
        const res = await collectionAPI.update(editingCollection._id, {
          title: title.trim(),
          description: description.trim(),
          isPublic,
        });
        if (res.success && res.collection) {
          setCollections((prev) =>
            prev.map((c) => (c._id === editingCollection._id ? res.collection : c))
          );
          showToast('Koleksiyon güncellendi!', 'success');
          setIsFormOpen(false);
        }
      } else {
        const res = await collectionAPI.create({
          title: title.trim(),
          description: description.trim(),
          isPublic,
        });
        if (res.success && res.collection) {
          setCollections((prev) => [res.collection, ...prev]);
          showToast(`"${res.collection.title}" koleksiyonu oluşturuldu!`, 'success');
          setIsFormOpen(false);
          setSelectedId(res.collection._id);
        }
      }
    } catch (err) {
      showToast('Koleksiyon kaydedilirken hata oluştu.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCollection = async (col, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`"${col.title}" koleksiyonunu silmek istediğinize emin misiniz?`)) {
      return;
    }
    try {
      const res = await collectionAPI.delete(col._id);
      if (res.success) {
        setCollections((prev) => prev.filter((c) => c._id !== col._id));
        if (selectedId === col._id) setSelectedId(null);
        showToast('Koleksiyon silindi.', 'info');
      }
    } catch {
      showToast('Silme işlemi başarısız.', 'error');
    }
  };

  const handleToggleItemInCollection = async (mediaItem) => {
    if (!selectedCollection) return;
    const exists = (selectedCollection.items || []).some((m) => m._id === mediaItem._id);
    try {
      const res = exists
        ? await collectionAPI.removeItem(selectedCollection._id, mediaItem._id)
        : await collectionAPI.addItem(selectedCollection._id, mediaItem._id);

      if (res.success && res.collection) {
        setCollections((prev) =>
          prev.map((c) => (c._id === selectedCollection._id ? res.collection : c))
        );
        showToast(
          exists
            ? `"${mediaItem.title}" koleksiyondan çıkarıldı.`
            : `"${mediaItem.title}" koleksiyona eklendi!`,
          'info'
        );
      }
    } catch {
      showToast('İşlem sırasında hata oluştu.', 'error');
    }
  };

  const filteredArchiveForPicker = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return archiveItems;
    return archiveItems.filter(
      (m) =>
        m.title?.toLowerCase().includes(q) ||
        m.director?.toLowerCase().includes(q) ||
        String(m.year || '').includes(q)
    );
  }, [archiveItems, pickerSearch]);

  const selectedItemIds = useMemo(() => {
    return new Set((selectedCollection?.items || []).map((m) => m._id));
  }, [selectedCollection]);

  return (
    <div className="view-shell collections-page">
      {/* =================================================
          VIEW A: SELECTED COLLECTION DETAIL
         ================================================= */}
      {selectedCollection ? (
        <div className="collection-detail-view">
          <div className="collection-detail-top">
            <button
              type="button"
              className="detail-back-pill"
              onClick={() => setSelectedId(null)}
            >
              <ArrowLeft size={15} strokeWidth={1.75} />
              <span>Tüm Koleksiyonlar</span>
            </button>

            <div className="collection-detail-actions">
              <button
                type="button"
                className="cine-btn cine-btn-primary"
                onClick={() => {
                  setPickerSearch('');
                  setIsPickerOpen(true);
                }}
              >
                <Plus size={15} strokeWidth={2} /> Arşivden Yapım Ekle
              </button>
              <button
                type="button"
                className="cine-btn cine-btn-ghost"
                onClick={(e) => openEditModal(selectedCollection, e)}
              >
                <Pencil size={14} strokeWidth={1.6} /> Düzenle
              </button>
              <button
                type="button"
                className="cine-btn cine-btn-ghost danger-ghost"
                onClick={(e) => handleDeleteCollection(selectedCollection, e)}
              >
                <Trash2 size={14} strokeWidth={1.6} /> Sil
              </button>
            </div>
          </div>

          <div className="collection-detail-header">
            <div className="collection-vis-row mono">
              <span className={`coll-vis-badge ${selectedCollection.isPublic ? 'is-public' : 'is-private'}`}>
                {selectedCollection.isPublic ? (
                  <>
                    <Globe size={12} strokeWidth={1.6} /> HERKESE AÇIK
                  </>
                ) : (
                  <>
                    <Lock size={12} strokeWidth={1.6} /> GİZLİ LİSTE
                  </>
                )}
              </span>
              <span className="coll-count-text">
                {(selectedCollection.items || []).length} YAPIM
              </span>
            </div>
            <h1 className="collections-main-title">{selectedCollection.title}</h1>
            {selectedCollection.description && (
              <p className="collections-main-sub">{selectedCollection.description}</p>
            )}
          </div>

          {(selectedCollection.items || []).length === 0 ? (
            <div className="watchlist-empty-state">
              <div className="empty-icon-wrap">
                <Film size={32} className="text-amber-400/80" />
              </div>
              <h3 className="empty-title">Bu koleksiyonda henüz yapım yok</h3>
              <p className="empty-desc">
                Arşivindeki film ve dizileri tek tıkla bu koleksiyona ekleyerek kendi kürasyonunu oluştur.
              </p>
              <button
                type="button"
                className="cine-btn cine-btn-primary"
                onClick={() => {
                  setPickerSearch('');
                  setIsPickerOpen(true);
                }}
              >
                <Plus size={15} /> Arşivden Yapım Ekle
              </button>
            </div>
          ) : (
            <div className="collection-items-grid">
              {selectedCollection.items.map((item, idx) => (
                <article
                  key={item._id}
                  className="collection-media-card"
                  onClick={() => onOpenDetail(item)}
                >
                  <div className="collection-media-poster-wrap">
                    <span className="home-rank-badge mono">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {item.posterUrl ? (
                      <img
                        src={hiResPoster(item.posterUrl, 'w500')}
                        alt={item.title}
                        className="collection-media-poster"
                        loading="lazy"
                      />
                    ) : (
                      <div className="collection-media-fallback">
                        <Film size={24} />
                      </div>
                    )}
                    <button
                      type="button"
                      className="collection-remove-item-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleItemInCollection(item);
                      }}
                      title="Koleksiyondan çıkar"
                    >
                      <X size={14} strokeWidth={2} />
                    </button>
                  </div>
                  <div className="collection-media-meta">
                    <h4>{item.title}</h4>
                    <div className="mono">
                      <span>{item.year || '—'}</span>
                      {formatRating(item.personalRating || item.imdbRating) && (
                        <span className="similar-rating">
                          <Star size={11} fill="currentColor" strokeWidth={0} />{' '}
                          {formatRating(item.personalRating || item.imdbRating)}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* =================================================
           VIEW B: ALL COLLECTIONS GRID (/koleksiyonlar)
           ================================================= */
        <>
          <div className="watchlist-clean-header">
            <div className="watchlist-header-left">
              <div className="watchlist-icon-mark">
                <Layers size={22} className="text-amber-400" />
              </div>
              <div>
                <h1 className="watchlist-main-title">Özel Koleksiyonlarım</h1>
                <p className="watchlist-main-sub">
                  "En İyi 10 Bilim Kurgu", "Yağmurlu Gün Filmleri" gibi kendi tematik listelerini oluştur ve yönet.
                </p>
              </div>
            </div>

            <div className="watchlist-header-right">
              <button
                type="button"
                className="cine-btn cine-btn-primary"
                onClick={openCreateModal}
              >
                <FolderPlus size={16} strokeWidth={1.75} /> Yeni Koleksiyon
              </button>
            </div>
          </div>

          {loading ? (
            <div className="collections-grid">
              {[0, 1, 2].map((i) => (
                <div key={i} className="collection-card cine-shimmer" style={{ minHeight: 240 }} />
              ))}
            </div>
          ) : collections.length === 0 ? (
            <div className="watchlist-empty-state">
              <div className="empty-icon-wrap">
                <Layers size={34} className="text-amber-400/80" />
              </div>
              <h3 className="empty-title">Henüz özel bir koleksiyon oluşturmadın</h3>
              <p className="empty-desc">
                Sevdiğin türlere, yönetmenlere veya ruh haline göre kendi film/dizi listelerini oluşturup arşivinden yapımlar ekleyebilirsin.
              </p>
              <button
                type="button"
                className="cine-btn cine-btn-primary"
                onClick={openCreateModal}
              >
                <FolderPlus size={16} /> İlk Koleksiyonunu Oluştur
              </button>
            </div>
          ) : (
            <div className="collections-grid">
              {collections.map((col) => {
                const previewItems = (col.items || []).slice(0, 4);
                return (
                  <article
                    key={col._id}
                    className="collection-card"
                    onClick={() => setSelectedId(col._id)}
                  >
                    {/* 4-Poster Strip Preview */}
                    <div className="coll-poster-strip">
                      {[0, 1, 2, 3].map((slotIdx) => {
                        const m = previewItems[slotIdx];
                        return (
                          <div key={slotIdx} className="coll-strip-slot">
                            {m && m.posterUrl ? (
                              <img
                                src={hiResPoster(m.posterUrl, 'w342')}
                                alt={m.title}
                                loading="lazy"
                              />
                            ) : (
                              <div className="coll-strip-empty">
                                <Film size={16} strokeWidth={1.3} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="collection-card-body">
                      <div className="collection-card-top-row">
                        <span
                          className={`coll-vis-badge mono ${
                            col.isPublic ? 'is-public' : 'is-private'
                          }`}
                        >
                          {col.isPublic ? (
                            <>
                              <Globe size={11} /> Herkese Açık
                            </>
                          ) : (
                            <>
                              <Lock size={11} /> Gizli
                            </>
                          )}
                        </span>

                        <div className="collection-card-mini-btns">
                          <button
                            type="button"
                            onClick={(e) => openEditModal(col, e)}
                            title="Düzenle"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            className="danger"
                            onClick={(e) => handleDeleteCollection(col, e)}
                            title="Sil"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <h3 className="collection-card-title">{col.title}</h3>
                      {col.description && (
                        <p className="collection-card-desc">{col.description}</p>
                      )}

                      <div className="collection-card-footer mono">
                        <span>{(col.items || []).length} yapım</span>
                        <span className="coll-open-link">Listeyi Aç →</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* =================================================
          MODAL 1: CREATE / EDIT COLLECTION
         ================================================= */}
      {isFormOpen && (
        <div
          className="modal-overlay active"
          onClick={() => setIsFormOpen(false)}
          style={{ zIndex: 1100 }}
        >
          <div
            className="modal-container collection-form-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title-wrap">
                <h3>{editingCollection ? 'Koleksiyonu Düzenle' : 'Yeni Koleksiyon Oluştur'}</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsFormOpen(false)}
                title="Kapat"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveCollection} className="collection-modal-form">
              <div className="form-group">
                <label className="form-label">Koleksiyon Başlığı *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Örn: En İyi 10 Bilim Kurgu, Yağmurlu Gün Filmleri..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Açıklama</label>
                <textarea
                  className="detail-textarea"
                  rows={3}
                  placeholder="Bu listenin konseptini veya hikayesini kısaca anlat..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={400}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Görünürlük</label>
                <div className="coll-visibility-toggle">
                  <button
                    type="button"
                    className={`coll-vis-opt ${isPublic ? 'active' : ''}`}
                    onClick={() => setIsPublic(true)}
                  >
                    <Globe size={15} strokeWidth={1.6} />
                    <div>
                      <strong>Herkese Açık</strong>
                      <span>Topluluk profilinde görüntülenebilir</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className={`coll-vis-opt ${!isPublic ? 'active' : ''}`}
                    onClick={() => setIsPublic(false)}
                  >
                    <Lock size={15} strokeWidth={1.6} />
                    <div>
                      <strong>Gizli</strong>
                      <span>Sadece sen görebilirsin</span>
                    </div>
                  </button>
                </div>
              </div>

              <div className="collection-modal-footer">
                <button
                  type="button"
                  className="cine-btn cine-btn-ghost"
                  onClick={() => setIsFormOpen(false)}
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="cine-btn cine-btn-primary"
                  disabled={saving || !title.trim()}
                >
                  {saving
                    ? 'Kaydediliyor...'
                    : editingCollection
                    ? 'Değişiklikleri Kaydet'
                    : 'Koleksiyonu Oluştur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================
          MODAL 2: ADD ARCHIVE ITEMS TO COLLECTION
         ================================================= */}
      {isPickerOpen && selectedCollection && (
        <div
          className="modal-overlay active"
          onClick={() => setIsPickerOpen(false)}
          style={{ zIndex: 1100 }}
        >
          <div
            className="modal-container collection-picker-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title-wrap">
                <h3>"{selectedCollection.title}" — Yapım Ekle</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsPickerOpen(false)}
                title="Kapat"
              >
                <X size={16} />
              </button>
            </div>

            <div className="picker-body">
              <div className="picker-search-wrap">
                <Search size={15} className="picker-search-icon" />
                <input
                  type="text"
                  className="form-input picker-search-input"
                  placeholder="Arşivinde film veya dizi ara..."
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="picker-list">
                {filteredArchiveForPicker.length === 0 ? (
                  <p className="picker-empty">Eşleşen yapım bulunamadı.</p>
                ) : (
                  filteredArchiveForPicker.map((m) => {
                    const added = selectedItemIds.has(m._id);
                    return (
                      <div
                        key={m._id}
                        className={`picker-row ${added ? 'is-added' : ''}`}
                        onClick={() => handleToggleItemInCollection(m)}
                      >
                        {m.posterUrl ? (
                          <img
                            src={hiResPoster(m.posterUrl, 'w342')}
                            alt={m.title}
                            className="picker-thumb"
                          />
                        ) : (
                          <div className="picker-thumb-fallback">
                            <Film size={15} />
                          </div>
                        )}
                        <div className="picker-info">
                          <strong>{m.title}</strong>
                          <span className="mono">
                            {m.year || '—'} · {m.type === 'series' ? 'Dizi' : 'Film'}
                            {m.director ? ` · ${m.director}` : ''}
                          </span>
                        </div>
                        <span className={`picker-status-btn ${added ? 'added' : ''}`}>
                          {added ? (
                            <>
                              <Check size={14} strokeWidth={2} /> Eklendi
                            </>
                          ) : (
                            <>
                              <Plus size={14} strokeWidth={2} /> Ekle
                            </>
                          )}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollectionsPage;
