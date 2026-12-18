import React, { useState, useEffect, useMemo } from 'react';
import { Search, UserPlus, UserCheck, MessageSquare, X, Users } from 'lucide-react';
import { userAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';

const UserFinderPanel = ({
  onOpenChatWithUser,
  onFollowChanged,
  showToast,
  compact = false,
  title = 'Üye Bul / Kullanıcı Ekle',
  limit = 5,
  compatMap = {},
}) => {
  const { user, syncFollowing } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');

  const followingSet = useMemo(() => {
    return new Set((user?.following || []).map((id) => String(id)));
  }, [user?.following]);

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(() => {
      setLoading(true);
      userAPI
        .searchUsers(query.trim(), limit)
        .then((res) => {
          if (mounted && res?.success && Array.isArray(res.users)) {
            setResults(res.users);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (mounted) setLoading(false);
        });
    }, query.trim() ? 220 : 0);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [query, limit]);

  const handleToggleFollow = async (targetUser) => {
    if (!user) {
      if (showToast) showToast('Takip etmek için giriş yapmalısın.', 'info');
      return;
    }
    setBusyId(targetUser._id);
    try {
      const res = await userAPI.toggleFollow(targetUser._id);
      if (res?.success) {
        if (syncFollowing && Array.isArray(res.following)) {
          syncFollowing(res.following);
        }
        setResults((prev) =>
          prev.map((u) =>
            String(u._id) === String(targetUser._id)
              ? {
                  ...u,
                  isFollowing: res.isFollowing,
                  followersCount: res.followersCount ?? u.followersCount,
                }
              : u
          )
        );
        if (showToast) showToast(res.message, 'info');
        if (onFollowChanged) onFollowChanged(res);
      }
    } catch {
      if (showToast) showToast('Takip işlemi sırasında hata oluştu.', 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className={`user-finder-panel ${compact ? 'is-compact' : ''}`}>
      {title && (
        <div className="sidebar-card-head" style={{ marginBottom: 12 }}>
          <Users size={15} strokeWidth={1.7} style={{ color: '#F97316' }} />
          <h3>{title}</h3>
        </div>
      )}

      <div className="user-finder-input-wrap">
        <Search size={14} strokeWidth={1.75} className="uf-search-icon" />
        <input
          type="text"
          className="user-finder-input"
          placeholder="Kullanıcı adı ara..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="uf-clear-btn"
            onClick={() => setQuery('')}
            aria-label="Aramayı temizle"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <div className="user-finder-subhead mono">
        {query.trim() ? `ARAMA SONUÇLARI (${results.length})` : 'ÖNERİLEN ÜYELER'}
      </div>

      <div className="user-finder-list">
        {loading ? (
          <p className="user-finder-empty">Üyeler aranıyor...</p>
        ) : results.length === 0 ? (
          <p className="user-finder-empty">
            {query.trim() ? `"${query}" ile eşleşen üye bulunamadı.` : 'Henüz önerilecek başka üye yok.'}
          </p>
        ) : (
          results.map((u) => {
            const isFol = followingSet.has(String(u._id)) || u.isFollowing;
            const compatScore = compatMap?.[u._id]?.matchScore || 0;
            return (
              <div key={u._id} className="user-finder-row">
                <div className="uf-avatar-slot">
                  <UserAvatar user={u} size="md" />
                </div>
                <div className="user-finder-info">
                  <strong title={u.username}>{u.username}</strong>
                  <span className="mono">
                    {u.mediaCount || 0} yapım
                    {compatScore > 0
                      ? ` · %${compatScore} uyum`
                      : ` · ${u.reviewCount || 0} inceleme`}
                  </span>
                </div>
                <div className="user-finder-actions">
                  <button
                    type="button"
                    className={`uf-follow-btn ${isFol ? 'is-following' : ''}`}
                    disabled={busyId === u._id}
                    onClick={() => handleToggleFollow(u)}
                    title={isFol ? 'Takipten çık' : 'Takip et'}
                  >
                    {isFol ? <UserCheck size={12} /> : <UserPlus size={12} />}
                    <span>{isFol ? 'Takipte' : 'Takip Et'}</span>
                  </button>
                  {onOpenChatWithUser && (
                    <button
                      type="button"
                      className="uf-msg-btn"
                      onClick={() => onOpenChatWithUser(u)}
                      title={`${u.username} adlı kullanıcıya mesaj gönder`}
                      aria-label={`${u.username} mesaj gönder`}
                    >
                      <MessageSquare size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default UserFinderPanel;
