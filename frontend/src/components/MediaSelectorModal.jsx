import React, { useState, useMemo } from 'react';

const MediaSelectorModal = ({
  isOpen,
  onClose,
  userItems = [],
  onSelectRecommendation,
}) => {
  const [activeTab, setActiveTab] = useState('watched'); // 'watched', 'watching', 'favorites', 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [customNote, setCustomNote] = useState('');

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

  // Filter items based on active tab & search query
  const filteredItems = useMemo(() => {
    return userItems.filter((item) => {
      // Tab filter
      if (activeTab === 'watched' && item.status !== 'watched') return false;
      if (activeTab === 'watching' && item.status !== 'watching') return false;
      if (activeTab === 'favorites' && !item.favorite) return false;

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.title?.toLowerCase().includes(q);
        const matchOrig = item.originalTitle?.toLowerCase().includes(q);
        const matchDirector = item.director?.toLowerCase().includes(q);
        const matchGenre = item.genre?.some((g) => g.toLowerCase().includes(q));
        if (!matchTitle && !matchOrig && !matchDirector && !matchGenre) {
          return false;
        }
      }

      return true;
    });
  }, [userItems, activeTab, searchQuery]);

  const handleItemClick = (item) => {
    if (selectedMedia && selectedMedia._id === item._id) {
      setSelectedMedia(null);
      setCustomNote('');
    } else {
      setSelectedMedia(item);
      // Pre-fill with user's personal notes if available
      setCustomNote(item.personalNotes || '');
    }
  };

  const handleConfirm = () => {
    if (!selectedMedia) return;
    onSelectRecommendation({
      media: selectedMedia,
      note: customNote.trim(),
    });
    setSelectedMedia(null);
    setCustomNote('');
    onClose();
  };

  const quickNotes = [
    'Mutlaka izle, kesinlikle bayılacaksın.',
    'Sinema tarihinin en güçlü başyapıtlarından biri.',
    'Son dakikasına kadar merakla ve soluksuz izletiyor.',
    'Hafta sonu sinema gecesi için kusursuz bir seçim.',
    'Yönetmenliği, müzikleri ve atmosferi büyüleyici.',
  ];

  if (!isOpen) return null;

  return (
    <div className="modal-overlay active" onClick={onClose} style={{ zIndex: 1200 }}>
      <div
        className="modal-container media-selector-container"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '820px', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <div className="modal-header">
          <div className="modal-title-wrap">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fa-solid fa-clapperboard" style={{ color: 'var(--accent-color)' }}></i>
              Arşivinden Film veya Dizi Öner
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
              Kendi izlediğin veya beğendiğin yapımlardan seçip arkadaşına kişisel tavsiye notunla gönder
            </p>
          </div>
          <button className="modal-close-btn" onClick={onClose} title="Kapat">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {/* Filters & Search */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <button
              className={`profile-tab-btn ${activeTab === 'watched' ? 'active' : ''}`}
              onClick={() => setActiveTab('watched')}
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
            >
              <i className="fa-solid fa-circle-check"></i> İzlediklerim (
              {userItems.filter((i) => i.status === 'watched').length})
            </button>
            <button
              className={`profile-tab-btn ${activeTab === 'watching' ? 'active' : ''}`}
              onClick={() => setActiveTab('watching')}
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
            >
              <i className="fa-solid fa-play"></i> İzleniyor (
              {userItems.filter((i) => i.status === 'watching').length})
            </button>
            <button
              className={`profile-tab-btn ${activeTab === 'favorites' ? 'active' : ''}`}
              onClick={() => setActiveTab('favorites')}
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
            >
              <i className="fa-solid fa-heart"></i> Favorilerim (
              {userItems.filter((i) => i.favorite).length})
            </button>
            <button
              className={`profile-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
            >
              <i className="fa-solid fa-film"></i> Tüm Arşivim ({userItems.length})
            </button>
          </div>

          <div style={{ position: 'relative' }}>
            <i
              className="fa-solid fa-magnifying-glass"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-tertiary)',
                fontSize: '0.85rem',
              }}
            ></i>
            <input
              type="text"
              placeholder="Arşivindeki içeriklerde ara (başlık, tür, yönetmen)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '36px', fontSize: '0.88rem' }}
            />
          </div>
        </div>

        {/* Media Selection Grid */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1, minHeight: '260px' }}>
          {filteredItems.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px 16px' }}>
              <i className="fa-solid fa-film empty-icon" style={{ fontSize: '2.5rem' }}></i>
              <h4 style={{ color: 'var(--text-secondary)', margin: '8px 0 4px' }}>
                Bu kategoride içerik bulunamadı
              </h4>
              <p style={{ color: 'var(--text-tertiary)', fontSize: '0.82rem' }}>
                Arşivinize henüz içerik eklemediyseniz ana sayfadan "Örnek Veri" yükleyebilir veya "Yeni Ekle" ile içerik ekleyebilirsiniz.
              </p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
                gap: '14px',
              }}
            >
              {filteredItems.map((item) => {
                const isSelected = selectedMedia && selectedMedia._id === item._id;
                return (
                  <div
                    key={item._id}
                    onClick={() => handleItemClick(item)}
                    style={{
                      background: isSelected ? 'rgba(184, 160, 122, 0.12)' : 'var(--bg-surface)',
                      border: isSelected
                        ? '2px solid var(--accent-color)'
                        : '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      overflow: 'hidden',
                      transition: 'all 0.15s ease',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                    title={`${item.title} (${item.year || ''})`}
                  >
                    {/* Selected check badge */}
                    {isSelected && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '6px',
                          right: '6px',
                          background: 'var(--accent-color)',
                          color: '#fff',
                          width: '24px',
                          height: '24px',
                          borderRadius: '2px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.8rem',
                          zIndex: 3,
                          boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
                        }}
                      >
                        <i className="fa-solid fa-check"></i>
                      </div>
                    )}

                    <div style={{ position: 'relative', aspectRatio: '2/3', background: '#151820' }}>
                      {item.posterUrl ? (
                        <img
                          src={item.posterUrl}
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--text-tertiary)',
                          }}
                        >
                          <i className="fa-solid fa-film" style={{ fontSize: '1.8rem' }}></i>
                        </div>
                      )}

                      <div
                        style={{
                          position: 'absolute',
                          top: '6px',
                          left: '6px',
                          background: 'rgba(10,11,14,0.85)',
                          padding: '2px 6px',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          borderRadius: '2px',
                          border: '1px solid rgba(255,255,255,0.15)',
                          textTransform: 'uppercase',
                        }}
                      >
                        {item.type === 'series' ? 'Dizi' : 'Film'}
                      </div>

                      {item.personalRating > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            bottom: '6px',
                            right: '6px',
                            background: 'rgba(10,11,14,0.92)',
                            color: 'var(--gold-color)',
                            padding: '2px 6px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            borderRadius: '2px',
                            border: '1px solid rgba(201, 173, 99, 0.4)',
                          }}
                        >
                          <i className="fa-solid fa-star"></i> {item.personalRating.toFixed(1)}
                        </div>
                      )}
                    </div>

                    <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.title}
                      </span>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.72rem',
                          color: 'var(--text-tertiary)',
                        }}
                      >
                        <span>{item.year || ''}</span>
                        <span
                          style={{
                            color:
                              item.status === 'watched'
                                ? 'var(--success-color)'
                                : item.status === 'watching'
                                ? 'var(--info-color)'
                                : 'var(--text-secondary)',
                          }}
                        >
                          {item.status === 'watched'
                            ? 'İzlendi'
                            : item.status === 'watching'
                            ? 'İzleniyor'
                            : 'İzlenecek'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Media Details & Note Composer */}
        {selectedMedia && (
          <div
            style={{
              padding: '16px 24px',
              borderTop: '1px solid var(--border-color)',
              background: 'var(--bg-surface)',
              animation: 'fadeIn 0.2s ease-in-out',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
              {selectedMedia.posterUrl && (
                <img
                  src={selectedMedia.posterUrl}
                  alt={selectedMedia.title}
                  style={{
                    width: '42px',
                    height: '60px',
                    borderRadius: '2px',
                    objectFit: 'cover',
                    border: '1px solid var(--border-color)',
                  }}
                />
              )}
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-color)', fontWeight: 700 }}>
                  SEÇİLEN ÖNERİ
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {selectedMedia.title} ({selectedMedia.year || ''})
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {selectedMedia.type === 'series' ? 'Dizi' : 'Film'} • {selectedMedia.genre?.slice(0, 3).join(', ')}
                  {selectedMedia.personalRating > 0 && ` • Puanın: ★ ${selectedMedia.personalRating}`}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: '6px',
                }}
              >
                Arkadaşına Özel Tavsiye Notun:
              </label>
              <textarea
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Bu filmi/diziyi neden önerdiğini, en çok neyini beğendiğini yaz..."
                className="form-input"
                style={{ minHeight: '64px', resize: 'vertical', fontSize: '0.86rem' }}
              />
            </div>

            {/* Quick Note Chips */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
              {quickNotes.map((note, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCustomNote(note)}
                  className="profile-chip-btn"
                  style={{ fontSize: '0.72rem', padding: '3px 8px' }}
                >
                  {note}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="modal-footer" style={{ padding: '14px 24px', background: 'var(--bg-main)' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            İptal
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!selectedMedia}
            onClick={handleConfirm}
            style={{ opacity: selectedMedia ? 1 : 0.5, cursor: selectedMedia ? 'pointer' : 'not-allowed' }}
          >
            <i className="fa-solid fa-paper-plane"></i> Bu İçeriği Sohbete Ekle
          </button>
        </div>
      </div>
    </div>
  );
};

export default MediaSelectorModal;

