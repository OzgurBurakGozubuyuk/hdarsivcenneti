import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { messageAPI, authAPI } from '../services/api';
import MediaSelectorModal from './MediaSelectorModal';
import UserAvatar from './UserAvatar';

const ChatModal = ({
  isOpen,
  onClose,
  initialRecipient = null,
  initialRecommendation = null,
  userArchiveItems = [],
  onOpenDetail,
  showToast,
  onArchiveChanged,
}) => {
  const { user } = useAuth();

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(initialRecipient);
  const [userSearch, setUserSearch] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [stagedRecommendation, setStagedRecommendation] = useState(null);
  const [isMediaSelectorOpen, setIsMediaSelectorOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Set of media titles/imdbIds in current user's archive for fast lookup
  const myArchiveTitles = useRef(new Set());
  const myArchiveImdbIds = useRef(new Set());

  useEffect(() => {
    myArchiveTitles.current = new Set(
      userArchiveItems.map((m) => (m.title || '').toLowerCase().trim())
    );
    myArchiveImdbIds.current = new Set(
      userArchiveItems.map((m) => m.imdbId).filter(Boolean)
    );
  }, [userArchiveItems]);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // If initialRecipient was provided from props
  useEffect(() => {
    if (initialRecipient) {
      setSelectedUser(initialRecipient);
    }
  }, [initialRecipient]);

  // If initialRecommendation was provided from props (e.g. from a MediaCard)
  useEffect(() => {
    if (initialRecommendation) {
      setStagedRecommendation({
        media: initialRecommendation,
        note: initialRecommendation.personalNotes || 'Bunu mutlaka izlemelisin!',
      });
    }
  }, [initialRecommendation]);

  // Fetch users list
  const fetchUsers = useCallback(async () => {
    if (!user) return;
    setLoadingUsers(true);
    try {
      const res = await messageAPI.getUsers(userSearch);
      if (res.success && res.users) {
        setUsers(res.users);

        // If no user is selected yet, select the first user who has recent messages or simply first user
        if (res.users.length > 0) {
          setSelectedUser((prev) => prev || res.users[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching users for chat:', err);
    } finally {
      setLoadingUsers(false);
    }
  }, [user, userSearch]);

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

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen, fetchUsers]);

  // Fetch messages for selected user
  const fetchThread = useCallback(
    async (isPolling = false) => {
      if (!selectedUser || !selectedUser._id) return;
      if (!isPolling) setLoadingMessages(true);

      try {
        const res = await messageAPI.getThread(selectedUser._id);
        if (res.success && res.messages) {
          setMessages(res.messages);
          if (!isPolling) {
            setTimeout(scrollToBottom, 100);
          }
        }
      } catch (err) {
        console.error('Error fetching messages thread:', err);
      } finally {
        if (!isPolling) setLoadingMessages(false);
      }
    },
    [selectedUser]
  );

  useEffect(() => {
    if (isOpen && selectedUser) {
      fetchThread(false);

      // Polling for live updates every 3.5 seconds
      const interval = setInterval(() => {
        fetchThread(true);
      }, 3500);

      return () => clearInterval(interval);
    }
  }, [isOpen, selectedUser, fetchThread]);

  // Handle sending message
  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!selectedUser) {
      showToast('Lütfen mesaj göndermek için bir kullanıcı seçin.', 'info');
      return;
    }

    const content = messageText.trim();
    const hasMedia = !!stagedRecommendation;

    if (!content && !hasMedia) {
      return;
    }

    setIsSending(true);
    try {
      let mediaPayload = null;
      if (stagedRecommendation) {
        const item = stagedRecommendation.media;
        mediaPayload = {
          mediaId: item._id,
          title: item.title,
          originalTitle: item.originalTitle,
          type: item.type,
          year: item.year,
          genre: item.genre,
          director: item.director,
          cast: item.cast,
          imdbRating: item.imdbRating,
          personalRating: item.personalRating,
          posterUrl: item.posterUrl,
          trailerUrl: item.trailerUrl,
          summary: item.summary,
          status: item.status,
          seasons: item.seasons,
          episodes: item.episodes,
          imdbId: item.imdbId,
          note: stagedRecommendation.note,
        };
      }

      const res = await messageAPI.sendMessage({
        recipientId: selectedUser._id,
        content: content,
        mediaRecommendation: mediaPayload,
      });

      if (res.success && res.data) {
        setMessages((prev) => [...prev, res.data]);
        setMessageText('');
        setStagedRecommendation(null);
        setTimeout(scrollToBottom, 100);
        // Refresh users list so last message updates
        fetchUsers();
      } else {
        showToast(res.message || 'Mesaj gönderilemedi.', 'error');
      }
    } catch (err) {
      showToast('Mesaj gönderilirken hata oluştu.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  // Handle adding recommendation to personal archive
  const handleAddToArchive = async (recommendation) => {
    try {
      const res = await messageAPI.addToArchive(recommendation);
      if (res.success) {
        if (res.alreadyExists) {
          showToast(res.message, 'info');
        } else {
          showToast(res.message, 'success');
          if (onArchiveChanged) onArchiveChanged();
        }
        // Update local thread state so button immediately shows "Arşivinde Mevcut"
        setMessages((prev) =>
          prev.map((m) => {
            if (
              m.mediaRecommendation &&
              (m.mediaRecommendation.title === recommendation.title ||
                m.mediaRecommendation.imdbId === recommendation.imdbId)
            ) {
              return { ...m, isInMyArchive: true };
            }
            return m;
          })
        );
      }
    } catch (err) {
      showToast('Arşive eklenirken hata oluştu.', 'error');
    }
  };

  const handleSeedDemoUsers = async () => {
    try {
      const res = await authAPI.seedCommunity();
      if (res.success) {
        showToast('Topluluk kullanıcıları yüklendi!', 'success');
        fetchUsers();
      }
    } catch (err) {
      showToast('Kullanıcılar yüklenirken hata oluştu.', 'error');
    }
  };

  const formatMessageTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="modal-overlay active chat-modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
        <div
          className="modal-container chat-modal-container"
          onClick={(e) => e.stopPropagation()}
        >
          {/* LEFT PANEL: Users & Conversations */}
          <div className="chat-sidebar">
            <div className="chat-sidebar-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <i className="fa-solid fa-comments" style={{ color: 'var(--accent-color)', fontSize: '1.2rem' }}></i>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Mesajlar</h3>
              </div>
              <button
                className="modal-close-btn mobile-close-chat"
                onClick={onClose}
                title="Kapat"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="chat-search-wrap">
              <i className="fa-solid fa-magnifying-glass chat-search-icon"></i>
              <input
                type="text"
                placeholder="Kullanıcı ara..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="form-input chat-search-input"
              />
            </div>

            <div className="chat-users-list">
              {loadingUsers ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
                  <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '6px' }}></i> Yükleniyor...
                </div>
              ) : users.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--text-tertiary)', fontSize: '0.82rem' }}>
                  <i className="fa-solid fa-users" style={{ fontSize: '1.8rem', opacity: 0.4, marginBottom: '8px', display: 'block' }}></i>
                  Başka kullanıcı bulunamadı.
                  <button
                    onClick={handleSeedDemoUsers}
                    className="btn btn-secondary"
                    style={{ marginTop: '12px', fontSize: '0.75rem', width: '100%' }}
                  >
                    <i className="fa-solid fa-user-plus"></i> Örnek Topluluk Üyeleri Ekle
                  </button>
                </div>
              ) : (
                users.map((u) => {
                  const isSelected = selectedUser && selectedUser._id === u._id;
                  const hasUnread = u.unreadCount > 0;
                  let lastMsgText = '';
                  if (u.lastMessage) {
                    if (u.lastMessage.mediaRecommendation?.title) {
                      lastMsgText = `Tavsiye: ${u.lastMessage.mediaRecommendation.title}`;
                    } else {
                      lastMsgText = u.lastMessage.content;
                    }
                  }

                  return (
                    <div
                      key={u._id}
                      className={`chat-user-item ${isSelected ? 'active' : ''}`}
                      onClick={() => setSelectedUser(u)}
                    >
                      <div className="chat-user-avatar-wrap">
                        <UserAvatar user={u} size="md" />
                        <span className="online-indicator"></span>
                      </div>

                      <div className="chat-user-info">
                        <div className="chat-user-row">
                          <span className="chat-username">{u.username}</span>
                          {u.lastMessage?.createdAt && (
                            <span className="chat-last-time">
                              {formatMessageTime(u.lastMessage.createdAt)}
                            </span>
                          )}
                        </div>

                        <div className="chat-user-preview-row">
                          <span className="chat-last-snippet">
                            {lastMsgText || `${u.mediaCount || 0} yapım arşivde`}
                          </span>
                          {hasUnread && (
                            <span className="chat-unread-pill">{u.unreadCount}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border-color)', background: 'var(--bg-main)' }}>
              <button
                type="button"
                onClick={handleSeedDemoUsers}
                className="btn btn-secondary"
                style={{ width: '100%', fontSize: '0.74rem', padding: '6px' }}
                title="Sohbet edebileceğiniz yeni kullanıcıları yükler"
              >
                <i className="fa-solid fa-users"></i> Topluluk Üyelerini Yenile
              </button>
            </div>
          </div>

          {/* RIGHT PANEL: Active Chat Conversation */}
          <div className="chat-main">
            {selectedUser ? (
              <>
                {/* Chat Top Bar */}
                <div className="chat-main-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <UserAvatar user={selectedUser} size="md" />
                    <div>
                      <h4 className="chat-header-name">{selectedUser.username}</h4>
                      <span className="chat-header-status">
                        <i className="fa-solid fa-film" style={{ marginRight: '4px', color: 'var(--accent-color)' }}></i>
                        {selectedUser.mediaCount || 0} yapım arşivinde kayıtlı
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      className="btn btn-secondary chat-rec-header-btn"
                      onClick={() => setIsMediaSelectorOpen(true)}
                      title="Bu kullanıcıya arşivinden film veya dizi öner"
                    >
                      <i className="fa-solid fa-clapperboard" style={{ color: 'var(--accent-color)' }}></i>
                      <span>Film/Dizi Öner</span>
                    </button>
                    <button className="modal-close-btn" onClick={onClose} title="Kapat">
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                  </div>
                </div>

                {/* Messages Body */}
                <div className="chat-messages-container">
                  {loadingMessages ? (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-tertiary)' }}>
                      <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.5rem', marginBottom: '8px', display: 'block' }}></i>
                      Sohbet geçmişi yükleniyor...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="chat-empty-thread">
                      <i className="fa-solid fa-comments"></i>
                      <h4>{selectedUser.username} ile henüz mesajlaşmadınız.</h4>
                      <p>
                        Bir selam verin veya arşivinizden beğendiğiniz bir filmi/diziyi önererek sinema sohbetini başlatın!
                      </p>
                      <button
                        className="btn btn-primary"
                        style={{ marginTop: '14px', fontSize: '0.82rem' }}
                        onClick={() => setIsMediaSelectorOpen(true)}
                      >
                        <i className="fa-solid fa-clapperboard"></i> İlk Önerini Gönder
                      </button>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine =
                        msg.sender?._id === user._id || msg.sender === user._id;
                      const hasRec = msg.mediaRecommendation && msg.mediaRecommendation.title;

                      // Check if receiver already has this recommended media
                      const isAlreadyInMyArchive =
                        msg.isInMyArchive ||
                        (hasRec &&
                          (myArchiveImdbIds.current.has(msg.mediaRecommendation.imdbId) ||
                            myArchiveTitles.current.has(
                              (msg.mediaRecommendation.title || '').toLowerCase().trim()
                            )));

                      return (
                        <div
                          key={msg._id}
                          className={`chat-bubble-row ${isMine ? 'mine' : 'theirs'}`}
                        >
                          {!isMine && (
                            <div className="chat-bubble-avatar-wrap">
                              <UserAvatar user={msg.sender} size="sm" />
                            </div>
                          )}

                          <div className={`chat-bubble ${isMine ? 'bubble-mine' : 'bubble-theirs'}`}>
                            {/* Text message content */}
                            {msg.content && <div className="chat-text-content">{msg.content}</div>}

                            {/* Rich Media Recommendation Card */}
                            {hasRec && (
                              <div className="chat-recommendation-card">
                                <div className="rec-card-top-tag">
                                  <span>
                                    <i
                                      className={`fa-solid ${
                                        msg.mediaRecommendation.type === 'series'
                                          ? 'fa-tv'
                                          : 'fa-film'
                                      }`}
                                    ></i>{' '}
                                    {msg.mediaRecommendation.type === 'series'
                                      ? 'Dizi Önerisi'
                                      : 'Film Önerisi'}
                                  </span>
                                  {msg.mediaRecommendation.personalRating > 0 && (
                                    <span className="rec-score-badge">
                                      <i className="fa-solid fa-star"></i> Puanı:{' '}
                                      {msg.mediaRecommendation.personalRating.toFixed(1)}/10
                                    </span>
                                  )}
                                </div>

                                <div className="rec-card-body">
                                  {msg.mediaRecommendation.posterUrl ? (
                                    <img
                                      src={msg.mediaRecommendation.posterUrl}
                                      alt={msg.mediaRecommendation.title}
                                      className="rec-card-poster"
                                    />
                                  ) : (
                                    <div className="rec-card-poster-placeholder">
                                      <i className="fa-solid fa-film"></i>
                                    </div>
                                  )}

                                  <div className="rec-card-details">
                                    <h4 className="rec-card-title">
                                      {msg.mediaRecommendation.title}
                                    </h4>

                                    <div className="rec-card-meta">
                                      {msg.mediaRecommendation.year && (
                                        <span>{msg.mediaRecommendation.year}</span>
                                      )}
                                      {msg.mediaRecommendation.imdbRating > 0 && (
                                        <span style={{ color: 'var(--gold-color)' }}>
                                          IMDb {msg.mediaRecommendation.imdbRating.toFixed(1)}
                                        </span>
                                      )}
                                      {msg.mediaRecommendation.genre?.length > 0 && (
                                        <span>
                                          {msg.mediaRecommendation.genre.slice(0, 2).join(', ')}
                                        </span>
                                      )}
                                    </div>

                                    {/* Personal note / quote */}
                                    {msg.mediaRecommendation.note && (
                                      <div className="rec-card-note">
                                        <i className="fa-solid fa-quote-left"></i>
                                        <span>{msg.mediaRecommendation.note}</span>
                                      </div>
                                    )}

                                    {/* Summary preview */}
                                    {msg.mediaRecommendation.summary && (
                                      <p className="rec-card-summary">
                                        {msg.mediaRecommendation.summary}
                                      </p>
                                    )}

                                    {/* Actions */}
                                    <div className="rec-card-actions">
                                      <button
                                        type="button"
                                        className="btn btn-secondary rec-action-btn"
                                        onClick={() =>
                                          onOpenDetail({
                                            ...msg.mediaRecommendation,
                                            _id: msg.mediaRecommendation.mediaId || msg._id,
                                          })
                                        }
                                      >
                                        <i className="fa-solid fa-info-circle"></i> Detaylar
                                      </button>

                                      {!isMine && (
                                        <button
                                          type="button"
                                          disabled={isAlreadyInMyArchive}
                                          className={`btn ${
                                            isAlreadyInMyArchive
                                              ? 'btn-secondary is-saved'
                                              : 'btn-primary'
                                          } rec-action-btn`}
                                          onClick={() =>
                                            handleAddToArchive(msg.mediaRecommendation)
                                          }
                                        >
                                          {isAlreadyInMyArchive ? (
                                            <>
                                              <i className="fa-solid fa-check"></i> Arşivinde Mevcut
                                            </>
                                          ) : (
                                            <>
                                              <i className="fa-solid fa-plus"></i> + Arşivime Ekle
                                            </>
                                          )}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="chat-bubble-footer">
                              <span className="chat-bubble-time">
                                {formatMessageTime(msg.createdAt)}
                              </span>
                              {isMine && (
                                <span className="chat-read-status">
                                  {msg.read ? (
                                    <i className="fa-solid fa-check-double" style={{ color: 'var(--info-color)' }} title="Okundu"></i>
                                  ) : (
                                    <i className="fa-solid fa-check" title="İletildi"></i>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Staged Recommendation Preview */}
                {stagedRecommendation && (
                  <div className="chat-staged-rec-bar">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                      {stagedRecommendation.media.posterUrl ? (
                        <img
                          src={stagedRecommendation.media.posterUrl}
                          alt="Poster"
                          className="staged-rec-thumb"
                        />
                      ) : (
                        <div className="staged-rec-thumb-placeholder">
                          <i className="fa-solid fa-film"></i>
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div className="staged-rec-label">
                          <i className="fa-solid fa-paperclip"></i> Eklenen Tavsiye:
                        </div>
                        <div className="staged-rec-title">
                          {stagedRecommendation.media.title} ({stagedRecommendation.media.year || ''})
                        </div>
                        {stagedRecommendation.note && (
                          <div className="staged-rec-note">
                            "{stagedRecommendation.note}"
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="staged-rec-remove-btn"
                      onClick={() => setStagedRecommendation(null)}
                      title="Öneriyi Kaldır"
                    >
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                  </div>
                )}

                {/* Chat Input Bar */}
                <form className="chat-input-area" onSubmit={handleSendMessage}>
                  <button
                    type="button"
                    className={`btn btn-secondary chat-rec-picker-btn ${
                      stagedRecommendation ? 'has-rec' : ''
                    }`}
                    onClick={() => setIsMediaSelectorOpen(true)}
                    title="Kendi arşivinden film/dizi seçip öner"
                  >
                    <i className="fa-solid fa-clapperboard"></i>
                    <span className="chat-btn-label">Öneri Ekle</span>
                  </button>

                  <input
                    type="text"
                    className="form-input chat-input-text"
                    placeholder={
                      stagedRecommendation
                        ? 'Önerinizle birlikte göndermek istediğiniz mesajı yazın...'
                        : 'Mesajınızı yazın...'
                    }
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                  />

                  <button
                    type="submit"
                    className="btn btn-primary chat-send-btn"
                    disabled={isSending || (!messageText.trim() && !stagedRecommendation)}
                    title="Gönder"
                  >
                    <i className="fa-solid fa-paper-plane"></i>
                  </button>
                </form>
              </>
            ) : (
              <div className="chat-no-selection">
                <i className="fa-solid fa-envelope-open-text chat-no-sel-icon"></i>
                <h3>Sohbet Seçin</h3>
                <p>
                  Mesajlaşmak veya arşivinizden dizi/film önermek için soldaki listeden bir kullanıcı seçin.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Media Selector Modal for picking archived movies/series to recommend */}
      <MediaSelectorModal
        isOpen={isMediaSelectorOpen}
        onClose={() => setIsMediaSelectorOpen(false)}
        userItems={userArchiveItems}
        onSelectRecommendation={(rec) => {
          setStagedRecommendation(rec);
        }}
      />
    </>
  );
};

export default ChatModal;

