import React, { useEffect, useState, useRef } from 'react';
import { Bell, UserPlus, MessageSquare, Heart, Send, CheckCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';

const Navbar = ({
  searchQuery,
  setSearchQuery,
  onOpenAddModal,
  activeView = 'archive',
  activeTab = 'all',
  onNavigate,
  unreadCount = 0,
  onOpenChat,
  onOpenPalette,
  notifications = [],
  unreadNotifCount = 0,
  onNotificationClick,
  onMarkAllNotificationsRead,
}) => {
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close notification dropdown on outside click
  useEffect(() => {
    if (!notifOpen) return;
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [notifOpen]);

  const renderNotifIcon = (type) => {
    if (type === 'follow') return <UserPlus size={13} className="notif-type-icon" />;
    if (type === 'reply') return <MessageSquare size={13} className="notif-type-icon" />;
    if (type === 'like') return <Heart size={13} className="notif-type-icon" />;
    return <Send size={13} className="notif-type-icon" />;
  };

  const formatRelTime = (dateStr) => {
    if (!dateStr) return '';
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'az önce';
    if (mins < 60) return `${mins}dk`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}sa`;
    return `${Math.floor(hrs / 24)}g`;
  };

  const linkActive = (key) => {
    if (key === 'home') return activeView === 'home';
    if (key === 'discover') return activeView === 'community';
    if (key === 'lists') return activeView === 'archive';
    if (key === 'watchlist') return activeView === 'watchlist';
    if (key === 'collections') return activeView === 'collections';
    if (key === 'diary') return activeView === 'diary';
    return false;
  };

  return (
    <header className={`cine-nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="cine-nav-inner">
        {/* Left: Minimalist logo -> Home Showcase */}
        <button
          type="button"
          className="cine-logo"
          onClick={() => onNavigate('home')}
          title="Ana Sayfa (Vitrin)"
        >
          <span className="cine-logo-mark" aria-hidden="true"></span>
          <span className="cine-logo-text">
            hd<em>arşivcenneti</em>
          </span>
        </button>

        {/* Right: Links + Action icons */}
        <nav className="cine-links">
          <button
            type="button"
            className={`cine-link ${linkActive('home') ? 'active' : ''}`}
            onClick={() => onNavigate('home')}
          >
            Ana Sayfa
          </button>
          <button
            type="button"
            className={`cine-link ${linkActive('discover') ? 'active' : ''}`}
            onClick={() => onNavigate('community')}
          >
            Topluluk
          </button>
          <button
            type="button"
            className={`cine-link ${linkActive('lists') ? 'active' : ''}`}
            onClick={() => onNavigate('archive', 'all')}
          >
            Arşivim
          </button>
          <button
            type="button"
            className={`cine-link ${linkActive('watchlist') ? 'active' : ''}`}
            onClick={() => onNavigate('watchlist')}
          >
            İzleme Listesi
          </button>
          <button
            type="button"
            className={`cine-link ${linkActive('collections') ? 'active' : ''}`}
            onClick={() => onNavigate('collections')}
          >
            Koleksiyonlar
          </button>
          <button
            type="button"
            className={`cine-link ${linkActive('diary') ? 'active' : ''}`}
            onClick={() => onNavigate('diary')}
          >
            Günlük
          </button>

          <span className="cine-divider" aria-hidden="true"></span>

          <button
            type="button"
            className="cine-icon-btn"
            onClick={onOpenAddModal}
            title="Yeni film / dizi ekle"
          >
            <i className="fa-solid fa-plus"></i>
          </button>

          <button
            type="button"
            className="cine-icon-btn"
            onClick={onOpenChat}
            title="Mesajlar"
          >
            <i className="fa-regular fa-comment"></i>
            {unreadCount > 0 && (
              <span className="cine-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {/* Notification Bell Center */}
          {user && (
            <div className="notif-bell-wrap" ref={notifRef}>
              <button
                type="button"
                className={`cine-icon-btn ${notifOpen ? 'is-open' : ''}`}
                onClick={() => setNotifOpen((prev) => !prev)}
                title="Bildirimler"
                aria-label="Bildirimler"
              >
                <Bell size={16} strokeWidth={1.75} />
                {unreadNotifCount > 0 && (
                  <span className="cine-dot">
                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="notif-dropdown">
                  <div className="notif-dropdown-head">
                    <span className="mono">BİLDİRİMLER</span>
                    {unreadNotifCount > 0 && onMarkAllNotificationsRead && (
                      <button
                        type="button"
                        className="notif-read-all-btn"
                        onClick={onMarkAllNotificationsRead}
                      >
                        <CheckCheck size={13} /> Tümünü Oku
                      </button>
                    )}
                  </div>

                  <div className="notif-dropdown-list">
                    {notifications.length === 0 ? (
                      <div className="notif-empty">
                        <Bell size={20} strokeWidth={1.4} />
                        <span>Henüz bildirimin yok.</span>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          className={`notif-item ${!n.isRead ? 'is-unread' : ''}`}
                          onClick={() => {
                            setNotifOpen(false);
                            if (onNotificationClick) onNotificationClick(n);
                          }}
                        >
                          <UserAvatar user={n.sender} size="sm" />
                          <div className="notif-item-body">
                            <p className="notif-item-msg">{n.message}</p>
                            <div className="notif-item-meta mono">
                              {renderNotifIcon(n.type)}
                              <span>{formatRelTime(n.createdAt)}</span>
                            </div>
                          </div>
                          {!n.isRead && <span className="notif-unread-dot" />}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user && (
            <div className="cine-profile">
              <button
                type="button"
                className={`cine-avatar-btn ${activeView === 'profile' ? 'active' : ''}`}
                onClick={() => onNavigate('profile')}
                title={`${user.username} — Profil`}
              >
                <UserAvatar user={user} size="sm" />
              </button>
              <button
                type="button"
                className="cine-icon-btn subtle"
                onClick={logout}
                title="Çıkış yap"
              >
                <i className="fa-solid fa-arrow-right-from-bracket"></i>
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
