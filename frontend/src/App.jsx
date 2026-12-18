import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { LayoutGrid, BookOpen, Library } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { mediaAPI, messageAPI, communityAPI, notificationAPI } from './services/api';

import Navbar from './components/Navbar';
import ControlsSection from './components/ControlsSection';
import MediaGrid from './components/MediaGrid';
import MediaModal from './components/MediaModal';
import MediaDetailPage from './components/MediaDetailPage';
import EpisodeTrackerModal from './components/EpisodeTrackerModal';
import ProfilePage from './components/ProfilePage';
import AuthModal from './components/AuthModal';
import ToastContainer from './components/ToastContainer';
import ChatModal from './components/ChatModal';
import CommunityPage from './components/CommunityPage';
import CommandPalette from './components/CommandPalette';
import WatchlistPage from './components/WatchlistPage';
import HomePage from './components/HomePage';
import CollectionsPage from './components/CollectionsPage';
import DiaryPage from './components/DiaryPage';
import RecommendModal from './components/RecommendModal';
import Footer from './components/Footer';

export function App() {
  const { user } = useAuth();

  // Primary view navigation: 'home' | 'archive' | 'watchlist' | 'community' | 'profile' | 'detail'
  const [activeView, setActiveView] = useState('home');
  const [previousView, setPreviousView] = useState('home');

  // Media Data & Stats
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  // Command Palette (Cmd+K Spotlight)
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // all, movie, series, favorites, plan_to_watch
  const [archiveViewMode, setArchiveViewMode] = useState('grid'); // 'grid' | 'notebook'
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [sortBy, setSortBy] = useState('date_desc');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');

  // Weekly community spotlight (feeds the hero)
  const [spotlight, setSpotlight] = useState(null);

  // Modals & Navigation
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [modalInitialMode, setModalInitialMode] = useState('search');
  const [robotPreset, setRobotPreset] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const [episodeTrackerItem, setEpisodeTrackerItem] = useState(null);

  // Chat & Messaging + Notifications + Quick Recommend Modal
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatRecipient, setChatRecipient] = useState(null);
  const [chatPreselectedMedia, setChatPreselectedMedia] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [recommendTargetMedia, setRecommendTargetMedia] = useState(null);

  // Toasts
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch Media and Stats
  const fetchMedia = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await mediaAPI.getAll();
      if (data.success && data.media) {
        setItems(data.media);
      }
    } catch (err) {
      console.error('Error fetching media:', err);
      showToast('İçerikler yüklenirken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  const fetchStats = useCallback(async () => {
    if (!user) return;
    try {
      const data = await mediaAPI.getStats();
      if (data.success && data.stats) {
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  }, [user]);

  // Fetch unread messages count
  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res = await messageAPI.getUnreadCount();
      if (res.success && typeof res.unreadCount === 'number') {
        setUnreadCount(res.unreadCount);
      }
    } catch (err) {
      // Non-blocking
    }
  }, [user]);

  // Fetch Bell Notifications
  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await notificationAPI.getAll();
      if (res.success) {
        setNotifications(res.notifications || []);
        setUnreadNotifCount(res.unreadCount || 0);
      }
    } catch (err) { }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchMedia();
      fetchStats();
      fetchUnreadCount();
      fetchNotifications();
      communityAPI
        .getSpotlight()
        .then((res) => res.success && setSpotlight(res.spotlight))
        .catch(() => { });

      // Periodic check for new unread messages & notifications
      const unreadInterval = setInterval(() => {
        fetchUnreadCount();
        fetchNotifications();
      }, 10000);
      return () => clearInterval(unreadInterval);
    } else {
      setItems([]);
      setStats(null);
      setActiveView('home');
      setIsChatOpen(false);
      setUnreadCount(0);
      setNotifications([]);
      setUnreadNotifCount(0);
    }
  }, [user, fetchMedia, fetchStats, fetchUnreadCount, fetchNotifications]);

  // Extract all unique genres
  const availableGenres = useMemo(() => {
    const genresSet = new Set();
    items.forEach((item) => {
      if (Array.isArray(item.genre)) {
        item.genre.forEach((g) => {
          if (g && g.trim()) genresSet.add(g.trim());
        });
      }
    });
    return Array.from(genresSet).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [items]);

  const availableYears = useMemo(() => {
    return Array.from(new Set(items.map((i) => i.year).filter(Boolean)));
  }, [items]);

  // Archive lookup to know whether a featured/discover title is already saved
  // Matches by imdbId OR normalized title/originalTitle (strips parenthetical translations like "(Yıldızlararası)")
  const isInArchive = useCallback(
    (m) => {
      if (!m) return false;
      const normalize = (s) =>
        String(s || '')
          .toLowerCase()
          .replace(/\([^)]*\)/g, '')
          .replace(/[^a-z0-9ğüşıöç]+/gi, ' ')
          .trim();

      const mTitle = normalize(m.title);
      const mOrig = normalize(m.originalTitle);
      return items.some((i) => {
        if (m.imdbId && i.imdbId && m.imdbId === i.imdbId) return true;
        const iTitle = normalize(i.title);
        const iOrig = normalize(i.originalTitle);
        if (mTitle && (iTitle === mTitle || iOrig === mTitle)) return true;
        if (mOrig && (iTitle === mOrig || iOrig === mOrig)) return true;
        return false;
      });
    },
    [items]
  );

  // Hero: community pick of the week, falling back to the user's top-rated title
  const featured = useMemo(() => {
    if (spotlight && spotlight.posterUrl) {
      return {
        ...spotlight,
        _id: spotlight.mediaId,
        quote: spotlight.text,
        quoteAuthor: spotlight.user?.username,
        __label: 'Haftanın Öne Çıkanı · Topluluk Seçimi',
      };
    }
    const withPoster = items.filter((i) => i.posterUrl);
    if (withPoster.length === 0) return null;
    const best = [...withPoster].sort(
      (a, b) =>
        (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0) ||
        (b.personalRating || 0) - (a.personalRating || 0) ||
        (b.imdbRating || 0) - (a.imdbRating || 0)
    )[0];
    return { ...best, __label: 'Arşivinden Öne Çıkan' };
  }, [spotlight, items]);

  // Compute filtered & sorted items for Archive view
  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        // Tab Filter
        if (activeTab === 'movie' && item.type !== 'movie') return false;
        if (activeTab === 'series' && item.type !== 'series') return false;
        if (activeTab === 'favorites' && !item.favorite) return false;
        if (activeTab === 'plan_to_watch' && item.status !== 'plan_to_watch') return false;

        // Genre Filter ("Klasikler" = pre-1980)
        if (selectedGenre === 'Klasikler') {
          if (!item.year || item.year >= 1980) return false;
        } else if (selectedGenre !== 'all') {
          if (!item.genre || !item.genre.includes(selectedGenre)) return false;
        }

        // Year range
        if (yearFrom !== '' && (!item.year || item.year < Number(yearFrom))) return false;
        if (yearTo !== '' && (!item.year || item.year > Number(yearTo))) return false;

        // Status Filter
        if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;

        // Search Query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = item.title?.toLowerCase().includes(q);
          const matchOrig = item.originalTitle?.toLowerCase().includes(q);
          const matchDirector = item.director?.toLowerCase().includes(q);
          const matchGenre = item.genre?.some((g) => g.toLowerCase().includes(q));
          const matchCast = item.cast?.some((c) => c.toLowerCase().includes(q));
          if (!matchTitle && !matchOrig && !matchDirector && !matchGenre && !matchCast) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'rating_desc':
            return (b.personalRating || 0) - (a.personalRating || 0);
          case 'imdb_desc':
            return (b.imdbRating || 0) - (a.imdbRating || 0);
          case 'year_desc':
            return (b.year || 0) - (a.year || 0);
          case 'year_asc':
            return (a.year || 0) - (b.year || 0);
          case 'title_asc':
            return (a.title || '').localeCompare(b.title || '', 'tr');
          case 'date_desc':
          default:
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        }
      });
  }, [items, activeTab, selectedGenre, selectedStatus, searchQuery, sortBy, yearFrom, yearTo]);

  // Navbar navigation: view + optional archive tab
  const handleNavigate = useCallback((view, tab) => {
    if (view === 'watchlist') {
      setActiveView('watchlist');
      setSelectedStatus('all');
      setSelectedGenre('all');
      setYearFrom('');
      setYearTo('');
    } else if (view === 'archive') {
      setActiveView('archive');
      if (tab) setActiveTab(tab);
    } else {
      setActiveView(view);
    }
    if (view !== 'detail') {
      setDetailItem(null);
      const targetPath =
        view === 'collections'
          ? '/koleksiyonlar'
          : view === 'diary'
            ? '/gunluk'
            : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view }, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Open full-screen independent Detail Page (/yapim/:id)
  const handleOpenDetail = useCallback(
    (item) => {
      if (!item) return;
      if (activeView !== 'detail') {
        setPreviousView(activeView);
      }
      setDetailItem(item);
      setActiveView('detail');
      const slug =
        item._id ||
        item.imdbId ||
        (item.title || 'yapim')
          .toLowerCase()
          .replace(/[^a-z0-9]+/gi, '-')
          .replace(/^-|-$/g, '');
      window.history.pushState({ view: 'detail', slug }, '', `/yapim/${encodeURIComponent(slug)}`);
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [activeView]
  );

  // Close Detail Page and return to previous view
  const handleCloseDetail = useCallback(() => {
    const target = previousView && previousView !== 'detail' ? previousView : 'home';
    setActiveView(target);
    setDetailItem(null);
    if (window.location.pathname.startsWith('/yapim/') || window.location.pathname.startsWith('/film/')) {
      window.history.pushState({ view: target }, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [previousView]);

  // Sync browser Back/Forward buttons & direct /koleksiyonlar, /gunluk, /yapim/:id visits
  useEffect(() => {
    const syncFromPath = () => {
      const path = window.location.pathname;
      if (path === '/koleksiyonlar') {
        setActiveView('collections');
        setDetailItem(null);
      } else if (path === '/gunluk') {
        setActiveView('diary');
        setDetailItem(null);
      } else if (!path.startsWith('/yapim/') && !path.startsWith('/film/')) {
        setActiveView((curr) => (curr === 'detail' ? previousView || 'home' : curr));
        setDetailItem(null);
      }
    };
    syncFromPath();
    window.addEventListener('popstate', syncFromPath);
    return () => window.removeEventListener('popstate', syncFromPath);
  }, [previousView]);

  useEffect(() => {
    const path = window.location.pathname;
    if ((path.startsWith('/yapim/') || path.startsWith('/film/')) && items.length > 0 && !detailItem) {
      const param = decodeURIComponent(path.replace(/^\/(yapim|film)\//, '')).toLowerCase();
      const matched = items.find(
        (m) =>
          (m._id && m._id.toLowerCase() === param) ||
          (m.imdbId && m.imdbId.toLowerCase() === param) ||
          (m.title || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/gi, '-')
            .replace(/^-|-$/g, '') === param
      );
      if (matched) {
        setDetailItem(matched);
        setActiveView('detail');
      }
    }
  }, [items, detailItem]);

  // Upsert helper for DetailPage quick actions (rating, watched, watchlist, favorite, privateNote)
  const handleUpsertMediaAction = useCallback(
    async (media, archiveMatch, payload, successMsg) => {
      try {
        if (archiveMatch && archiveMatch._id) {
          const res = await mediaAPI.update(archiveMatch._id, payload);
          if (res.success && res.media) {
            setItems((prev) => prev.map((m) => (m._id === archiveMatch._id ? res.media : m)));
            setDetailItem((curr) => (curr && curr.title === res.media.title ? res.media : curr));
            if (successMsg) showToast(successMsg, 'success');
            fetchStats();
            return res.media;
          }
        } else {
          const createPayload = {
            title: media.title,
            originalTitle: media.originalTitle || media.title,
            type: media.type || 'movie',
            genre: Array.isArray(media.genre) ? media.genre : [],
            year: media.year ? Number(media.year) : undefined,
            director: media.director || '',
            runtime: media.runtime || '',
            country: media.country || '',
            cast: Array.isArray(media.cast) ? media.cast : [],
            imdbRating: Number(media.imdbRating) || 0,
            posterUrl: media.posterUrl || '',
            backdropUrl: media.backdropUrl || '',
            trailerUrl: media.trailerUrl || '',
            summary: media.summary || '',
            seasons: media.seasons || 1,
            episodes: media.episodes || 1,
            imdbId: media.imdbId || '',
            status: 'plan_to_watch',
            ...payload,
          };
          const res = await mediaAPI.create(createPayload);
          if (res.success && res.media) {
            setItems((prev) => [res.media, ...prev]);
            setDetailItem(res.media);
            if (successMsg) showToast(successMsg, 'success');
            fetchStats();
            return res.media;
          }
        }
      } catch (err) {
        showToast('İşlem kaydedilirken hata oluştu.', 'error');
      }
      return null;
    },
    [showToast, fetchStats]
  );

  // Sync a single media object returned from Community title-review post
  const handleMediaSynced = useCallback(
    (savedMedia) => {
      if (!savedMedia || !savedMedia._id) return;
      setItems((prev) => {
        const exists = prev.some((m) => m._id === savedMedia._id);
        return exists
          ? prev.map((m) => (m._id === savedMedia._id ? savedMedia : m))
          : [savedMedia, ...prev];
      });
      setDetailItem((curr) => (curr && curr.title === savedMedia.title ? savedMedia : curr));
      fetchStats();
    },
    [fetchStats]
  );

  // Section title based on tab
  const sectionTitle = useMemo(() => {
    if (searchQuery.trim()) return `Arama Sonuçları: "${searchQuery}"`;
    if (activeTab === 'movie') return 'Filmler';
    if (activeTab === 'series') return 'Diziler';
    if (activeTab === 'favorites') return 'Favorilerim';
    if (activeTab === 'plan_to_watch') return 'İzlenecekler Listesi';
    return 'Tüm Arşiv';
  }, [activeTab, searchQuery]);

  // Actions
  const handleOpenAddModal = () => {
    setEditingItem(null);
    setModalInitialMode('search');
    setRobotPreset(null);
    setIsAddEditModalOpen(true);
  };

  const handleOpenFilmRobot = (preset = null) => {
    setEditingItem(null);
    setModalInitialMode('robot');
    setRobotPreset(preset);
    setIsAddEditModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setModalInitialMode('search');
    setRobotPreset(null);
    setIsAddEditModalOpen(true);
  };

  // Open Chat with optional preselected user and/or recommendation
  const handleOpenChat = (recipient = null, preselectedMedia = null) => {
    setChatRecipient(recipient);
    setChatPreselectedMedia(preselectedMedia);
    setIsChatOpen(true);
  };

  const handleSaveMedia = async (payload, editId) => {
    try {
      if (editId) {
        const res = await mediaAPI.update(editId, payload);
        if (res.success && res.media) {
          setItems((prev) => prev.map((m) => (m._id === editId ? res.media : m)));
          showToast(`"${res.media.title}" başarıyla güncellendi!`, 'success');
          setIsAddEditModalOpen(false);
          fetchStats();
        } else {
          showToast(res.message || 'Güncelleme başarısız.', 'error');
        }
      } else {
        const res = await mediaAPI.create(payload);
        if (res.success && res.media) {
          setItems((prev) => [res.media, ...prev]);
          showToast(`"${res.media.title}" arşive eklendi!`, 'success');
          setIsAddEditModalOpen(false);
          fetchStats();
        } else {
          showToast(res.message || 'Ekleme başarısız.', 'error');
        }
      }
    } catch (err) {
      const msg = err?.response?.data?.message || 'Kayıt işlemi sırasında hata oluştu.';
      showToast(msg, err?.response?.status === 409 ? 'info' : 'error');
    }
  };

  const handleDeleteMedia = async (id, title) => {
    if (!window.confirm(`"${title}" içeriğini arşivden silmek istediğinize emin misiniz?`)) {
      return;
    }
    try {
      const res = await mediaAPI.delete(id);
      if (res.success) {
        setItems((prev) => prev.filter((m) => m._id !== id));
        showToast(`"${title}" başarıyla silindi.`, 'info');
        fetchStats();
        if (detailItem && detailItem._id === id) setDetailItem(null);
        if (episodeTrackerItem && episodeTrackerItem._id === id) setEpisodeTrackerItem(null);
      } else {
        showToast(res.message || 'Silme işlemi başarısız.', 'error');
      }
    } catch (err) {
      showToast('Silme işlemi sırasında hata oluştu.', 'error');
    }
  };

  const handleToggleFavorite = async (id) => {
    try {
      const res = await mediaAPI.toggleFavorite(id);
      if (res.success && res.media) {
        setItems((prev) => prev.map((m) => (m._id === id ? res.media : m)));
        showToast(
          res.media.favorite ? 'Favorilere eklendi!' : 'Favorilerden çıkarıldı.',
          'info'
        );
      }
    } catch (err) {
      showToast('Favori işlemi sırasında hata oluştu.', 'error');
    }
  };

  const handleSeedData = async () => {
    try {
      const res = await mediaAPI.seed();
      if (res.success) {
        showToast('Örnek veriler başarıyla yüklendi!', 'success');
        fetchMedia();
        fetchStats();
      } else {
        showToast(res.message || 'Örnek veri yüklenemedi.', 'info');
      }
    } catch (err) {
      showToast('Örnek veri yükleme hatası.', 'error');
    }
  };

  const handleUpdateSingleMedia = (updatedMedia) => {
    setItems((prev) => prev.map((m) => (m._id === updatedMedia._id ? updatedMedia : m)));
    if (detailItem && detailItem._id === updatedMedia._id) {
      setDetailItem(updatedMedia);
    }
    if (episodeTrackerItem && episodeTrackerItem._id === updatedMedia._id) {
      setEpisodeTrackerItem(updatedMedia);
    }
    fetchStats();
  };

  // Global keyboard shortcut for Command Palette (Cmd+K / Ctrl+K)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Quick Watchlist / Watched Toggle from Poster Card
  const handleQuickStatusUpdate = async (item, newStatus) => {
    try {
      const res = await mediaAPI.update(item._id, { status: newStatus });
      if (res.success && res.media) {
        setItems((prev) => prev.map((m) => (m._id === item._id ? res.media : m)));
        showToast(
          newStatus === 'plan_to_watch'
            ? `"${item.title}" izleme listesine eklendi.`
            : newStatus === 'watched'
              ? `"${item.title}" izlendi olarak işaretlendi!`
              : `"${item.title}" izleme listesinden kaldırıldı.`,
          'info'
        );
        fetchStats();
      }
    } catch (err) {
      showToast('Durum güncellenirken hata oluştu.', 'error');
    }
  };

  // Save personal rating, review notes and status directly from DetailModal
  const handleSavePersonalData = async (itemId, payload) => {
    try {
      const res = await mediaAPI.update(itemId, payload);
      if (res.success && res.media) {
        setItems((prev) => prev.map((m) => (m._id === itemId ? res.media : m)));
        if (detailItem && detailItem._id === itemId) {
          setDetailItem(res.media);
        }
        showToast('Değerlendirmeniz ve notunuz kaydedildi!', 'success');
        fetchStats();
        return res;
      } else {
        showToast(res.message || 'Kayıt başarısız.', 'error');
        throw new Error(res.message);
      }
    } catch (err) {
      showToast('Değerlendirme kaydedilirken hata oluştu.', 'error');
      throw err;
    }
  };

  // Handle Notification click: mark read + navigate to target media or community
  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
      setUnreadNotifCount((c) => Math.max(c - 1, 0));
      notificationAPI.markRead(notif._id).catch(() => { });
    }
    if (notif.targetMedia && notif.targetMedia.title) {
      handleOpenDetail(notif.targetMedia);
    } else if (notif.type === 'follow') {
      handleNavigate('community');
    } else {
      handleNavigate('community');
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotifCount(0);
    notificationAPI.markAllRead().catch(() => { });
  };

  // Add a recommended/community media to user's archive
  const handleAddCommunityToArchive = async (mediaData) => {
    try {
      const res = await messageAPI.addToArchive(mediaData);
      if (res.success) {
        if (res.alreadyExists) {
          showToast(res.message, 'info');
        } else {
          showToast(res.message, 'success');
          fetchMedia();
          fetchStats();
        }
      }
    } catch (err) {
      showToast('Arşive eklenirken hata oluştu.', 'error');
    }
  };

  return (
    <>
      {/* Subtle 35mm Film Grain Texture Overlay */}
      <div className="cine-grain" aria-hidden="true" />

      {!user ? (
        <AuthModal showToast={showToast} />
      ) : (
        <div className="app-container cine-app">
          <Navbar
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onOpenAddModal={handleOpenAddModal}
            activeView={activeView}
            activeTab={activeTab}
            onNavigate={handleNavigate}
            unreadCount={unreadCount}
            onOpenChat={() => handleOpenChat()}
            onOpenPalette={() => setIsCommandPaletteOpen(true)}
            notifications={notifications}
            unreadNotifCount={unreadNotifCount}
            onNotificationClick={handleNotificationClick}
            onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          />

          <div className="app-main-content">
          {/* VIEW 0: HOME SHOWCASE (VITRIN / DEFAULT) */}
          {activeView === 'home' && (
            <HomePage
              items={items}
              featured={featured}
              isInArchive={isInArchive}
              onOpenDetail={handleOpenDetail}
              onAddToArchive={handleAddCommunityToArchive}
              onNavigate={handleNavigate}
              onUpdateMedia={handleUpdateSingleMedia}
              onOpenFilmRobot={handleOpenFilmRobot}
              showToast={showToast}
            />
          )}

          {/* VIEW 1: COMMUNITY & POPULAR REVIEWS */}
          {activeView === 'community' && (
            <div className="view-shell community-wide-shell">
              <CommunityPage
                onClose={() => handleNavigate('home')}
                onOpenDetail={handleOpenDetail}
                onOpenChatWithUser={(targetUser) => handleOpenChat(targetUser)}
                onAddToArchive={handleAddCommunityToArchive}
                showToast={showToast}
                userArchiveItems={items}
              />
            </div>
          )}

          {/* VIEW 2: PROFILE & WATCH HISTORY */}
          {activeView === 'profile' && (
            <div className="view-shell">
              <ProfilePage
                items={items}
                stats={stats}
                onClose={() => handleNavigate('home')}
                onOpenDetail={handleOpenDetail}
                onOpenEdit={(item) => handleOpenEdit(item)}
                onOpenEpisodeTracker={(item) => setEpisodeTrackerItem(item)}
                showToast={showToast}
                onRecommend={(item) => setRecommendTargetMedia(item)}
                onNavigate={handleNavigate}
                onUpdateMedia={handleUpdateSingleMedia}
                onOpenChatWithUser={(targetUser) => handleOpenChat(targetUser)}
              />
            </div>
          )}

          {/* VIEW 3: DEDICATED STREAMLINED WATCHLIST */}
          {activeView === 'watchlist' && (
            <WatchlistPage
              items={items}
              loading={loading}
              onOpenDetail={handleOpenDetail}
              onOpenEdit={(item) => handleOpenEdit(item)}
              onDelete={handleDeleteMedia}
              onToggleFavorite={handleToggleFavorite}
              onOpenEpisodeTracker={(item) => setEpisodeTrackerItem(item)}
              onRecommend={(item) => setRecommendTargetMedia(item)}
              onQuickStatusUpdate={handleQuickStatusUpdate}
              onNavigate={handleNavigate}
              onOpenAddModal={handleOpenAddModal}
            />
          )}

          {/* VIEW 4: PERSONAL ARCHIVE (ARŞİVİM — Identical Header & Toolbar Cleanliness to WatchlistPage) */}
          {activeView === 'archive' && (
            <div className="view-shell watchlist-page-shell">
              <div className="watchlist-clean-header">
                <div className="watchlist-header-left">
                  <div className="watchlist-icon-mark">
                    <Library size={22} style={{ color: '#F97316' }} />
                  </div>
                  <div>
                    <h1 className="watchlist-main-title">Arşivim</h1>
                    <p className="watchlist-main-sub">
                      Tüm izlediklerin, dizilerin, favorilerin ve kişisel sinema defterin.
                    </p>
                  </div>
                </div>

                <div className="archive-header-right-group">
                  <span className="watchlist-count-badge mono">
                    <strong>{items.length}</strong> YAPIM
                  </span>

                  <div
                    className="archive-view-switcher"
                    role="tablist"
                    aria-label="Arşiv görünümü"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={archiveViewMode === 'grid'}
                      className={`archive-view-tab ${archiveViewMode === 'grid' ? 'active' : ''}`}
                      onClick={() => setArchiveViewMode('grid')}
                    >
                      <LayoutGrid size={14} strokeWidth={1.8} />
                      <span>Poster</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={archiveViewMode === 'notebook'}
                      className={`archive-view-tab is-notebook ${archiveViewMode === 'notebook' ? 'active' : ''}`}
                      onClick={() => setArchiveViewMode('notebook')}
                    >
                      <BookOpen size={14} strokeWidth={1.8} />
                      <span>Anı Defteri</span>
                      {(() => {
                        const noteCount = items.filter(
                          (m) =>
                            (m.privateNote && m.privateNote.trim()) ||
                            (m.favoriteQuote && m.favoriteQuote.trim()) ||
                            (Array.isArray(m.moodTags) && m.moodTags.length > 0)
                        ).length;
                        return noteCount > 0 ? (
                          <span className="notebook-count-pill mono">{noteCount}</span>
                        ) : null;
                      })()}
                    </button>
                  </div>
                </div>
              </div>

              <ControlsSection
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                genre={selectedGenre}
                setGenre={setSelectedGenre}
                status={selectedStatus}
                setStatus={setSelectedStatus}
                sortBy={sortBy}
                setSortBy={setSortBy}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                availableGenres={availableGenres}
                availableYears={availableYears}
                yearFrom={yearFrom}
                setYearFrom={setYearFrom}
                yearTo={yearTo}
                setYearTo={setYearTo}
                counts={{
                  all: items.length,
                  movie: items.filter((i) => i.type === 'movie').length,
                  series: items.filter((i) => i.type === 'series').length,
                  favorites: items.filter((i) => i.favorite).length,
                }}
              />

              <MediaGrid
                items={filteredItems}
                sectionTitle={sectionTitle}
                loading={loading}
                viewMode={archiveViewMode}
                hideSectionHead={true}
                onOpenDetail={handleOpenDetail}
                onOpenEdit={(item) => handleOpenEdit(item)}
                onDelete={handleDeleteMedia}
                onToggleFavorite={handleToggleFavorite}
                onOpenEpisodeTracker={(item) => setEpisodeTrackerItem(item)}
                onOpenAddModal={handleOpenAddModal}
                onSeedData={handleSeedData}
                onRecommend={(item) => setRecommendTargetMedia(item)}
                onQuickStatusUpdate={handleQuickStatusUpdate}
              />
            </div>
          )}

          {/* VIEW 5: FULL-SCREEN INDEPENDENT MEDIA DETAIL PAGE (/yapim/:id) */}
          {activeView === 'detail' && detailItem && (
            <MediaDetailPage
              item={detailItem}
              allItems={items}
              onBack={handleCloseDetail}
              onOpenDetail={handleOpenDetail}
              onUpsertMediaAction={handleUpsertMediaAction}
              onOpenEdit={(item) => handleOpenEdit(item)}
              onOpenEpisodeTracker={(item) => setEpisodeTrackerItem(item)}
              onRecommend={(item) => setRecommendTargetMedia(item)}
              onMediaSynced={handleMediaSynced}
              showToast={showToast}
            />
          )}

          {/* VIEW 6: CUSTOM COLLECTIONS (/koleksiyonlar) */}
          {activeView === 'collections' && (
            <CollectionsPage
              archiveItems={items}
              onOpenDetail={handleOpenDetail}
              showToast={showToast}
            />
          )}

          {/* VIEW 7: CHRONOLOGICAL WATCH DIARY (/gunluk) */}
          {activeView === 'diary' && (
            <DiaryPage
              items={items}
              onOpenDetail={handleOpenDetail}
              onNavigate={handleNavigate}
            />
          )}
          </div>

          <Footer onNavigate={handleNavigate} />

          {/* Modals */}
          <MediaModal
            isOpen={isAddEditModalOpen}
            onClose={() => setIsAddEditModalOpen(false)}
            onSave={handleSaveMedia}
            editItem={editingItem}
            initialMode={modalInitialMode}
            initialRobotPreset={robotPreset}
            onOpenEpisodeTracker={(item) => setEpisodeTrackerItem(item)}
            showToast={showToast}
            archiveItems={items}
            isInArchive={isInArchive}
            onOpenDetail={handleOpenDetail}
            onQuickAdd={async (robotItem) => {
              if (isInArchive(robotItem)) {
                showToast(`"${robotItem.title}" zaten arşivinde mevcut.`, 'info');
                return;
              }
              try {
                const targetStatus = robotItem.status || 'plan_to_watch';
                const res = await mediaAPI.create({
                  title: robotItem.title,
                  originalTitle: robotItem.originalTitle || robotItem.title,
                  imdbId: robotItem.imdbId || '',
                  type: robotItem.type || 'movie',
                  year: robotItem.year,
                  director: robotItem.director || '',
                  runtime: robotItem.runtime || '',
                  country: robotItem.country || '',
                  genre: Array.isArray(robotItem.genre) ? robotItem.genre : [],
                  imdbRating: Number(robotItem.imdbRating) || 0,
                  posterUrl: robotItem.posterUrl || '',
                  backdropUrl: robotItem.backdropUrl || '',
                  summary: robotItem.summary || '',
                  status: targetStatus,
                  isExternalData: true,
                });
                if (res.success) {
                  showToast(
                    targetStatus === 'plan_to_watch'
                      ? `"${robotItem.title}" izleme listene eklendi!`
                      : `"${robotItem.title}" arşivine eklendi!`,
                    'success'
                  );
                  fetchMedia();
                  fetchStats();
                } else {
                  showToast(res.message || 'Eklenirken hata oluştu.', 'error');
                }
              } catch (err) {
                const msg = err?.response?.data?.message || 'Yapım eklenirken hata oluştu.';
                showToast(msg, err?.response?.status === 409 ? 'info' : 'error');
              }
            }}
          />

          <CommandPalette
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            items={items}
            onOpenDetail={handleOpenDetail}
          />

          <EpisodeTrackerModal
            item={episodeTrackerItem}
            isOpen={!!episodeTrackerItem}
            onClose={() => setEpisodeTrackerItem(null)}
            onUpdateMedia={handleUpdateSingleMedia}
            showToast={showToast}
          />

          <RecommendModal
            isOpen={!!recommendTargetMedia}
            media={recommendTargetMedia}
            onClose={() => setRecommendTargetMedia(null)}
            showToast={showToast}
          />

          {/* User-to-User Chat & Recommendation Modal */}
          <ChatModal
            isOpen={isChatOpen}
            onClose={() => {
              setIsChatOpen(false);
              setChatPreselectedMedia(null);
              setChatRecipient(null);
              fetchUnreadCount();
            }}
            initialRecipient={chatRecipient}
            initialRecommendation={chatPreselectedMedia}
            userArchiveItems={items}
            onOpenDetail={(item) => {
              setIsChatOpen(false);
              handleOpenDetail(item);
            }}
            showToast={showToast}
            onArchiveChanged={() => {
              fetchMedia();
              fetchStats();
            }}
          />
        </div>
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </>
  );
}

export default App;
