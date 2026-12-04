import React, { useState, useEffect, useMemo } from 'react';
import { Send, Search, X, Check, Film, UserCheck } from 'lucide-react';
import { messageAPI, userAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import { hiResPoster } from '../utils/poster';

const RecommendModal = ({ isOpen, media, onClose, showToast }) => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  const followingSet = useMemo(() => {
    return new Set((user?.following || []).map((id) => String(id)));
  }, [user?.following]);

  useEffect(() => {
    if (!isOpen) return;
    setSearch('');
    setNote('Bunu kesin izlemelisin!');
    setSelectedUserId(null);
    setLoading(true);
    messageAPI
      .getUsers('')
      .then((res) => {
        if (res.success && Array.isArray(res.users)) {
          // Sort followed users first
          const sorted = [...res.users].sort((a, b) => {
            const aFol = followingSet.has(String(a._id)) ? 1 : 0;
            const bFol = followingSet.has(String(b._id)) ? 1 : 0;
            return bFol - aFol;
          });
          setUsers(sorted);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isOpen, followingSet]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => u.username?.toLowerCase().includes(q));
  }, [users, search]);

  if (!isOpen || !media) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUserId) {
      showToast('Lütfen öneri göndereceğin bir kullanıcı seç.', 'info');
      return;
    }
    setSending(true);
    try {
      const res = await userAPI.recommendMedia({
        recipientId: selectedUserId,
        media,
        note: note.trim(),
      });
      if (res.success) {
        showToast(res.message || 'Öneri başarıyla gönderildi!', 'success');
        onClose();
      } else {
        showToast(res.message || 'Öneri gönderilemedi.', 'error');
      }
    } catch {
      showToast('Öneri gönderilirken hata oluştu.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="modal-overlay active" onClick={onClose} style={{ zIndex: 1200 }}>
      <div
        className="modal-container recommend-modal-box"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Arkadaşına Öner"
      >
        <div className="modal-header">
          <div className="modal-title-wrap">
            <h3>Arkadaşına Öner</h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} title="Kapat">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="recommend-modal-body">
          {/* Media Mini Preview */}
          <div className="edit-media-summary-strip" style={{ marginBottom: 0 }}>
            {media.posterUrl ? (
              <img
                src={hiResPoster(media.posterUrl, 'w342')}
                alt={media.title}
                className="edit-summary-poster"
              />
            ) : (
              <div className="edit-summary-poster-fallback">
                <Film size={18} />
              </div>
            )}
            <div className="edit-summary-info">
              <span className="edit-summary-type mono">
                {media.type === 'series' ? 'DİZİ' : 'FİLM'}
                {media.year ? ` · ${media.year}` : ''}
              </span>
              <h4>{media.title}</h4>
              {media.director && <p>{media.director}</p>}
            </div>
          </div>

          {/* User Search & Select */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Kime Önermek İstiyorsun?</label>
            <div className="picker-search-wrap" style={{ marginBottom: 8 }}>
              <Search size={14} className="picker-search-icon" />
              <input
                type="text"
                className="form-input picker-search-input"
                placeholder="Kullanıcı ara..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="recommend-users-list">
              {loading ? (
                <p className="picker-empty">Kullanıcılar yükleniyor...</p>
              ) : filteredUsers.length === 0 ? (
                <p className="picker-empty">Kullanıcı bulunamadı.</p>
              ) : (
                filteredUsers.map((u) => {
                  const isSel = selectedUserId === u._id;
                  const isFol = followingSet.has(String(u._id));
                  return (
                    <div
                      key={u._id}
                      className={`recommend-user-row ${isSel ? 'is-selected' : ''}`}
                      onClick={() => setSelectedUserId(u._id)}
                    >
                      <UserAvatar user={u} size="sm" />
                      <div className="recommend-user-info">
                        <strong>{u.username}</strong>
                        {isFol && (
                          <span className="recommend-following-tag mono">
                            <UserCheck size={10} /> Takip Ediliyor
                          </span>
                        )}
                      </div>
                      <span className={`recommend-radio ${isSel ? 'checked' : ''}`}>
                        {isSel && <Check size={12} strokeWidth={2.5} />}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Short Note */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Kısa Notun</label>
            <input
              type="text"
              className="form-input"
              placeholder="Örn: Bunu kesin izle, finali inanılmaz!"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
            />
          </div>

          <div className="collection-modal-footer">
            <button type="button" className="cine-btn cine-btn-ghost" onClick={onClose}>
              İptal
            </button>
            <button
              type="submit"
              className="cine-btn cine-btn-primary"
              disabled={sending || !selectedUserId}
            >
              <Send size={14} strokeWidth={1.75} />
              <span>{sending ? 'Gönderiliyor...' : 'Öneriyi Gönder'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RecommendModal;
