import React, { useState, useMemo, useEffect } from 'react';
import {
  Globe,
  Layers,
  Film,
  Plus,
  X,
  Search,
  Star,
  Target,
  Pencil,
  Check,
  Award,
  Footprints,
  Tv,
  Feather,
  Compass,
  Clapperboard,
  Lock,
  BarChart3,
  UserPlus,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { collectionAPI, mediaAPI, userAPI } from '../services/api';
import UserAvatar from './UserAvatar';
import UserFinderPanel from './UserFinderPanel';
import CinemaDnaTab from './CinemaDnaTab';
import { hiResPoster, formatRating } from '../utils/poster';

const ProfilePage = ({
  items,
  stats,
  onClose,
  onOpenDetail,
  onOpenEdit,
  onOpenEpisodeTracker,
  showToast,
  onRecommend,
  onNavigate,
  onUpdateMedia,
  onOpenChatWithUser,
}) => {
  const { user, updateProfile, updateYearlyGoal, syncFollowing } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [publicCollections, setPublicCollections] = useState([]);
  const [totalCollectionsCount, setTotalCollectionsCount] = useState(0);
  const [isFav4PickerOpen, setIsFav4PickerOpen] = useState(false);
  const [fav4Search, setFav4Search] = useState('');

  // Connections (Followers / Following) Modal state
  const [connectionsModalTab, setConnectionsModalTab] = useState(null); // null | 'following' | 'followers'
  const [connectionsData, setConnectionsData] = useState({ followers: [], following: [] });
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [followBusyId, setFollowBusyId] = useState('');

  const followingSet = useMemo(() => {
    return new Set((user?.following || []).map((id) => String(id)));
  }, [user?.following]);

  const fetchConnections = async () => {
    if (!user?._id) return;
    setLoadingConnections(true);
    try {
      const res = await userAPI.getConnections(user._id);
      if (res.success) {
        setConnectionsData({
          followers: res.followers || [],
          following: res.following || [],
        });
      }
    } catch {
      showToast('Bağlantılar yüklenirken hata oluştu.', 'error');
    } finally {
      setLoadingConnections(false);
    }
  };

  const openConnectionsModal = (tab) => {
    setConnectionsModalTab(tab);
    fetchConnections();
  };

  const handleToggleFollowInModal = async (targetUser) => {
    if (!targetUser?._id) return;
    setFollowBusyId(targetUser._id);
    try {
      const res = await userAPI.toggleFollow(targetUser._id);
      if (res.success) {
        if (syncFollowing && Array.isArray(res.following)) {
          syncFollowing(res.following);
        }
        showToast(res.message, 'info');
        fetchConnections();
      }
    } catch {
      showToast('Takip işlemi sırasında hata oluştu.', 'error');
    } finally {
      setFollowBusyId('');
    }
  };

  // Yearly Goal inline edit state
  const currentYear = new Date().getFullYear();
  const yearlyGoal = Number(user?.yearlyGoal) || 25;
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(yearlyGoal));
  const [savingGoal, setSavingGoal] = useState(false);

  useEffect(() => {
    setGoalDraft(String(Number(user?.yearlyGoal) || 25));
  }, [user?.yearlyGoal]);

  const handleSaveYearlyGoal = async (e) => {
    e?.preventDefault();
    const parsed = parseInt(goalDraft, 10);
    if (!parsed || parsed < 1 || parsed > 1000) {
      showToast('Lütfen 1 ile 1000 arasında geçerli bir hedef gir.', 'error');
      return;
    }
    setSavingGoal(true);
    try {
      const res = await updateYearlyGoal(parsed);
      if (res.success) {
        showToast(`${currentYear} izleme hedefin ${parsed} yapım olarak güncellendi!`, 'success');
        setIsEditingGoal(false);
      } else {
        showToast(res.message || 'Hedef güncellenemedi.', 'error');
      }
    } finally {
      setSavingGoal(false);
    }
  };

  // Pinned Favorite 4 items (max 4)
  const pinnedFavorites = useMemo(() => {
    return items.filter((m) => m.isPinnedFavorite).slice(0, 4);
  }, [items]);

  const handleTogglePinFavorite = async (mediaItem, pinState) => {
    if (pinState && pinnedFavorites.length >= 4) {
      showToast('Favori 4\'lüm vitrinine en fazla 4 yapım sabitleyebilirsin.', 'info');
      return;
    }
    try {
      const res = await mediaAPI.update(mediaItem._id, { isPinnedFavorite: pinState });
      if (res.success && res.media) {
        if (onUpdateMedia) onUpdateMedia(res.media);
        showToast(
          pinState
            ? `"${mediaItem.title}" Favori 4'lüm vitrinine sabitlendi!`
            : `"${mediaItem.title}" Favori 4'lüm vitrininden çıkarıldı.`,
          'info'
        );
        if (pinState) setIsFav4PickerOpen(false);
      }
    } catch {
      showToast('Vitrin güncellenirken hata oluştu.', 'error');
    }
  };

  const filteredItemsForFav4 = useMemo(() => {
    const pinnedIds = new Set(pinnedFavorites.map((m) => m._id));
    const q = fav4Search.trim().toLowerCase();
    return items.filter((m) => {
      if (pinnedIds.has(m._id)) return false;
      if (!q) return true;
      return (
        m.title?.toLowerCase().includes(q) ||
        m.director?.toLowerCase().includes(q) ||
        String(m.year || '').includes(q)
      );
    });
  }, [items, pinnedFavorites, fav4Search]);

  useEffect(() => {
    let mounted = true;
    collectionAPI
      .getAll()
      .then((res) => {
        if (mounted && res.success && Array.isArray(res.collections)) {
          setTotalCollectionsCount(res.collections.length);
          setPublicCollections(res.collections.filter((c) => c.isPublic !== false));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Search & filter states within tabs
  const [watchingSearch, setWatchingSearch] = useState('');
  const [watchingFilter, setWatchingFilter] = useState('all'); // all, series, movie

  const [watchedSearch, setWatchedSearch] = useState('');
  const [watchedFilter, setWatchedFilter] = useState('all'); // all, movie, series

  const [reviewsSearch, setReviewsSearch] = useState('');
  const [reviewsFilter, setReviewsFilter] = useState('all'); // all, media, episodes

  const [watchlistSearch, setWatchlistSearch] = useState('');
  const [watchlistFilter, setWatchlistFilter] = useState('all'); // all, movie, series

  // Settings form
  const [newAvatarUrl, setNewAvatarUrl] = useState(user?.avatarUrl || '');
  const [newPassword, setNewPassword] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Computed lists
  const watchingItems = useMemo(() => {
    return items.filter((item) => {
      if (item.status !== 'watching') return false;
      if (watchingFilter === 'series' && item.type !== 'series') return false;
      if (watchingFilter === 'movie' && item.type !== 'movie') return false;
      if (watchingSearch.trim()) {
        const q = watchingSearch.toLowerCase();
        return (
          item.title?.toLowerCase().includes(q) ||
          item.originalTitle?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, watchingFilter, watchingSearch]);

  const completedItems = useMemo(() => {
    return items.filter((item) => {
      if (item.status !== 'watched') return false;
      if (watchedFilter === 'series' && item.type !== 'series') return false;
      if (watchedFilter === 'movie' && item.type !== 'movie') return false;
      if (watchedSearch.trim()) {
        const q = watchedSearch.toLowerCase();
        return (
          item.title?.toLowerCase().includes(q) ||
          item.originalTitle?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, watchedFilter, watchedSearch]);

  const watchlistItems = useMemo(() => {
    return items.filter((item) => {
      if (item.status !== 'plan_to_watch') return false;
      if (watchlistFilter === 'series' && item.type !== 'series') return false;
      if (watchlistFilter === 'movie' && item.type !== 'movie') return false;
      if (watchlistSearch.trim()) {
        const q = watchlistSearch.toLowerCase();
        return (
          item.title?.toLowerCase().includes(q) ||
          item.originalTitle?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, watchlistFilter, watchlistSearch]);

  const favoriteItems = useMemo(() => {
    return items.filter((item) => item.favorite);
  }, [items]);

  // Extract all reviews (media notes + episode notes)
  const allReviews = useMemo(() => {
    const list = [];
    items.forEach((item) => {
      // 1. Media level personal note
      if (item.personalNotes && item.personalNotes.trim()) {
        list.push({
          type: 'media',
          item,
          title: item.title,
          badgeText: item.type === 'series' ? 'Dizi Notu' : 'Film Notu',
          rating: item.personalRating || null,
          text: item.personalNotes.trim(),
          date: item.updatedAt || item.createdAt,
        });
      }

      // 2. Episode reviews
      if (item.episodeTrack) {
        Object.entries(item.episodeTrack).forEach(([key, epData]) => {
          if (epData && ((epData.note && epData.note.trim()) || epData.rating)) {
            const match = key.match(/S(\d+):E(\d+)/i);
            const seasonNum = match ? match[1] : 1;
            const epNum = match ? match[2] : 1;
            list.push({
              type: 'episode',
              item,
              title: item.title,
              badgeText: `Sezon ${seasonNum}, Bölüm ${epNum}`,
              rating: epData.rating || null,
              text: epData.note ? epData.note.trim() : 'Bölüm puanlandı.',
              date: epData.updatedAt || item.updatedAt || item.createdAt,
              season: seasonNum,
              episode: epNum,
            });
          }
        });
      }
    });

    return list.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [items]);

  // Filtered reviews
  const filteredReviews = useMemo(() => {
    return allReviews.filter((rev) => {
      if (reviewsFilter === 'media' && rev.type !== 'media') return false;
      if (reviewsFilter === 'episodes' && rev.type !== 'episode') return false;
      if (reviewsSearch.trim()) {
        const q = reviewsSearch.toLowerCase();
        return (
          rev.title?.toLowerCase().includes(q) ||
          rev.text?.toLowerCase().includes(q) ||
          rev.badgeText?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allReviews, reviewsFilter, reviewsSearch]);

  // Stats calculation
  const totalWatchedEpisodes = useMemo(() => {
    let count = 0;
    items.forEach((item) => {
      if (item.episodeTrack) {
        Object.values(item.episodeTrack).forEach((ep) => {
          if (ep && ep.watched) count++;
        });
      }
    });
    return count;
  }, [items]);

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Bilinmiyor';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setIsSavingSettings(true);
    const payload = {};
    if (newAvatarUrl.trim()) payload.avatarUrl = newAvatarUrl.trim();
    if (newPassword.trim()) payload.password = newPassword.trim();

    const res = await updateProfile(payload);
    setIsSavingSettings(false);
    if (res.success) {
      showToast('Profil başarıyla güncellendi!', 'success');
      setNewPassword('');
    } else {
      showToast(res.message, 'error');
    }
  };

  const backdropItem = useMemo(() => {
    return (
      items.find((i) => i.favorite && i.posterUrl) ||
      items.find((i) => i.posterUrl) ||
      null
    );
  }, [items]);

  // Yearly watched count for current year (2026)
  const watchedThisYearCount = useMemo(() => {
    return items.filter((item) => {
      if (item.status !== 'watched') return false;
      const d = new Date(item.watchedAt || item.updatedAt || item.createdAt || 0);
      return !isNaN(d.getTime()) && d.getFullYear() === currentYear;
    }).length;
  }, [items, currentYear]);

  const yearlyGoalPct = Math.min(Math.round((watchedThisYearCount / Math.max(yearlyGoal, 1)) * 100), 100);

  // Automatic Dynamic Badges (6 badges, zero extra DB tables)
  const badges = useMemo(() => {
    const completedSeries = items.filter((i) => i.type === 'series' && i.status === 'watched').length;
    const distinctWatchedGenres = new Set();
    items
      .filter((i) => i.status === 'watched')
      .forEach((i) => (i.genre || []).forEach((g) => g && distinctWatchedGenres.add(g.toLowerCase().trim())));

    return [
      {
        id: 'first_step',
        label: 'İlk Adım',
        icon: Footprints,
        unlocked: items.length >= 1,
        requirement: 'Arşive en az 1 yapım ekle',
      },
      {
        id: 'marathoner',
        label: 'Maratoncu',
        icon: Tv,
        unlocked: completedSeries >= 1 || totalWatchedEpisodes >= 10,
        requirement: 'En az 1 diziyi bitir veya 10+ bölüm izle',
      },
      {
        id: 'writer',
        label: 'Kalemşor',
        icon: Feather,
        unlocked: allReviews.length >= 3,
        requirement: 'En az 3 inceleme veya yorum yaz',
      },
      {
        id: 'genre_explorer',
        label: 'Tür Kaşifi',
        icon: Compass,
        unlocked: distinctWatchedGenres.size >= 4,
        requirement: 'En az 4 farklı türden yapım izle',
      },
      {
        id: 'cinephile',
        label: 'Sinefil',
        icon: Clapperboard,
        unlocked: completedItems.length >= 10,
        requirement: 'Toplam 10+ yapım bitir',
      },
      {
        id: 'curator',
        label: 'Küratör',
        icon: Layers,
        unlocked: totalCollectionsCount >= 1,
        requirement: 'En az 1 özel koleksiyon listesi oluştur',
      },
    ];
  }, [items, totalWatchedEpisodes, allReviews.length, completedItems.length, totalCollectionsCount]);

  return (
    <div className="profile-wrapper">
      {/* Top Bar */}
      <div className="profile-top-bar">
        <div>
          <h2 style={{ color: 'var(--text-primary)', fontSize: '1.6rem', fontWeight: 800, margin: 0 }}>
            Kişisel Profil & İzleme Geçmişi
          </h2>
          <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem', margin: '4px 0 0 0' }}>
            Arşivlediğin yapımlar, izleme durumları, tarihler ve yazdığın tüm yorumlar
          </p>
        </div>
        <button className="btn btn-secondary" onClick={onClose} title="Ana Arşive Dön">
          <i className="fa-solid fa-arrow-left"></i> Arşive Dön
        </button>
      </div>

      {/* Letterboxd-Style Cinematic Backdrop Banner */}
      <div className="profile-cine-hero">
        {backdropItem?.posterUrl && (
          <div
            className="profile-hero-backdrop"
            style={{
              backgroundImage: `url(${hiResPoster(backdropItem.posterUrl, 'w1280')})`,
            }}
          />
        )}
        <div className="profile-hero-overlay" />

        <div className="profile-hero-identity">
          <UserAvatar user={user} size="xl" className="profile-hero-avatar" />
          <div className="profile-identity-info">
            <div className="profile-user-headline">
              <h1 className="profile-username-heading">{user?.username || 'Kullanıcı'}</h1>
              <span className="profile-tier-tag mono">HDARŞİVCENNETİ ÜYESİ</span>
            </div>
            <div className="profile-badges-row">
              <span className="profile-pill-badge mono">
                <i className="fa-regular fa-calendar"></i> {formatDate(user?.createdAt)}
              </span>
              <span className="profile-pill-badge mono">
                <i className="fa-solid fa-film"></i> {items.length} Yapım
              </span>
              <button
                type="button"
                className="profile-pill-badge profile-conn-btn mono"
                onClick={() => openConnectionsModal('followers')}
                title="Takipçilerini görüntüle"
              >
                <strong>{(user?.followers || []).length}</strong> Takipçi
              </button>
              <button
                type="button"
                className="profile-pill-badge profile-conn-btn mono"
                onClick={() => openConnectionsModal('following')}
                title="Takip ettiklerini görüntüle"
              >
                <strong>{(user?.following || []).length}</strong> Takip
              </button>
              <span className="profile-pill-badge mono accent">
                <i className="fa-solid fa-star"></i> Ort. Puan: {stats?.avgRating ? Number(stats.avgRating).toFixed(1) : '0.0'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Minimalist Boxless Summary Ribbon (divide-x divide-white/10) */}
      <div className="profile-summary-ribbon">
        <div className="ribbon-metric">
          <span className="ribbon-val mono">{stats?.movies || 0}</span>
          <span className="ribbon-lbl">Film Arşivi</span>
        </div>
        <div className="ribbon-metric">
          <span className="ribbon-val mono">{stats?.series || 0}</span>
          <span className="ribbon-lbl">Dizi Arşivi</span>
        </div>
        <div className="ribbon-metric">
          <span className="ribbon-val mono info">{watchingItems.length}</span>
          <span className="ribbon-lbl">İzleniyor</span>
        </div>
        <div className="ribbon-metric">
          <span className="ribbon-val mono success">{completedItems.length}</span>
          <span className="ribbon-lbl">Bitirilen</span>
        </div>
        <div className="ribbon-metric">
          <span className="ribbon-val mono">{watchlistItems.length}</span>
          <span className="ribbon-lbl">İzlenecek</span>
        </div>
        <div className="ribbon-metric">
          <span className="ribbon-val mono">{totalWatchedEpisodes}</span>
          <span className="ribbon-lbl">İzlenen Bölüm</span>
        </div>
        <div className="ribbon-metric">
          <span className="ribbon-val mono accent">{allReviews.length}</span>
          <span className="ribbon-lbl">İnceleme & Not</span>
        </div>
      </div>

      {/* 2026 YILLIK İZLEME HEDEFİ ŞERİDİ */}
      <section className="yearly-goal-strip">
        <div className="goal-head-row">
          <div className="goal-title-wrap">
            <Target size={16} strokeWidth={1.7} className="dna-orange-icon" />
            <span className="goal-label mono">{currentYear} İZLEME HEDEFİ</span>
          </div>

          <div className="goal-right-controls">
            {isEditingGoal ? (
              <form onSubmit={handleSaveYearlyGoal} className="goal-inline-form">
                <input
                  type="number"
                  min="1"
                  max="1000"
                  className="goal-inline-input mono"
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  autoFocus
                />
                <button
                  type="submit"
                  className="goal-icon-btn save"
                  disabled={savingGoal}
                  title="Hedefi Kaydet"
                >
                  <Check size={14} strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  className="goal-icon-btn"
                  onClick={() => {
                    setIsEditingGoal(false);
                    setGoalDraft(String(yearlyGoal));
                  }}
                  title="İptal"
                >
                  <X size={14} />
                </button>
              </form>
            ) : (
              <>
                <span className="goal-progress-text mono">
                  <strong>{watchedThisYearCount}</strong> / {yearlyGoal} Yapım —{' '}
                  <em className="goal-pct">%{yearlyGoalPct}</em>
                </span>
                <button
                  type="button"
                  className="goal-icon-btn"
                  onClick={() => setIsEditingGoal(true)}
                  title="Yıllık hedefi düzenle"
                >
                  <Pencil size={13} strokeWidth={1.6} />
                </button>
              </>
            )}
          </div>
        </div>
        <div className="goal-progress-track">
          <div className="goal-progress-fill" style={{ width: `${yearlyGoalPct}%` }} />
        </div>
      </section>

      {/* OTOMATİK ROZETLERİM SATIRI */}
      <section className="profile-badges-section">
        <div className="home-section-head">
          <h2 className="home-section-title">Rozetlerim</h2>
          <span className="mono" style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
            {badges.filter((b) => b.unlocked).length} / {badges.length} kazanıldı
          </span>
        </div>

        <div className="badges-row-grid">
          {badges.map((b) => {
            const IconComp = b.icon;
            return (
              <div
                key={b.id}
                className={`auto-badge-pill ${b.unlocked ? 'is-unlocked' : 'is-locked'}`}
                title={`${b.label}: ${b.requirement} ${b.unlocked ? '(Kazanıldı)' : '(Kilitli)'}`}
              >
                <span className="auto-badge-icon">
                  {b.unlocked ? <IconComp size={15} strokeWidth={1.75} /> : <Lock size={13} strokeWidth={1.75} />}
                </span>
                <span className="auto-badge-label">{b.label}</span>
                <span className="auto-badge-tooltip">{b.requirement}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAVORİ 4'LÜM VİTRİNİ (Letterboxd-style 4-Slot Showcase) */}
      <section className="fav4-showcase">
        <div className="home-section-head">
          <h2 className="home-section-title">Favori 4&apos;lüm</h2>
          <span className="mono" style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
            {pinnedFavorites.length} / 4 sabitlendi
          </span>
        </div>

        <div className="fav4-grid">
          {[0, 1, 2, 3].map((slotIdx) => {
            const pinned = pinnedFavorites[slotIdx];
            if (pinned) {
              const score = formatRating(pinned.personalRating) || formatRating(pinned.imdbRating);
              return (
                <article
                  key={pinned._id}
                  className="fav4-card"
                  onClick={() => onOpenDetail(pinned)}
                >
                  <div className="fav4-poster-wrap">
                    {pinned.posterUrl ? (
                      <img
                        src={hiResPoster(pinned.posterUrl, 'w500')}
                        alt={pinned.title}
                        className="fav4-poster"
                        loading="lazy"
                      />
                    ) : (
                      <div className="fav4-poster-fallback">
                        <Film size={24} />
                      </div>
                    )}
                    <button
                      type="button"
                      className="fav4-unpin-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTogglePinFavorite(pinned, false);
                      }}
                      title="Vitrinden çıkar"
                    >
                      <X size={13} strokeWidth={2} />
                    </button>
                  </div>
                  <div className="fav4-meta">
                    <h4>{pinned.title}</h4>
                    <div className="mono">
                      <span>{pinned.year || '—'}</span>
                      {score && (
                        <span className="similar-rating">
                          <Star size={11} fill="currentColor" strokeWidth={0} /> {score}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            }

            return (
              <button
                key={`empty-${slotIdx}`}
                type="button"
                className="fav4-empty-slot"
                onClick={() => {
                  setFav4Search('');
                  setIsFav4PickerOpen(true);
                }}
              >
                <Plus size={22} strokeWidth={1.6} />
                <span>Favori Seç</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tabs Navigation */}
      <div className="profile-tabs-nav">
        <button
          className={`profile-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <i className="fa-solid fa-chart-pie"></i> Genel Bakış & Aktivite
        </button>
        <button
          className={`profile-tab-btn ${activeTab === 'dna' ? 'active' : ''}`}
          onClick={() => setActiveTab('dna')}
        >
          <BarChart3 size={14} strokeWidth={1.75} style={{ display: 'inline', marginRight: 5 }} />
          Sinema DNA&apos;sı
        </button>
        <button
          className={`profile-tab-btn ${activeTab === 'watching' ? 'active' : ''}`}
          onClick={() => setActiveTab('watching')}
        >
          <i className="fa-solid fa-play"></i> Şu An İzlenenler{' '}
          <span className="profile-tab-badge">{watchingItems.length}</span>
        </button>
        <button
          className={`profile-tab-btn ${activeTab === 'watched' ? 'active' : ''}`}
          onClick={() => setActiveTab('watched')}
        >
          <i className="fa-solid fa-circle-check"></i> Tamamlananlar{' '}
          <span className="profile-tab-badge">{completedItems.length}</span>
        </button>
        <button
          className={`profile-tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
          onClick={() => setActiveTab('reviews')}
        >
          <i className="fa-solid fa-comments"></i> Yorumlarım & Notlarım{' '}
          <span className="profile-tab-badge">{allReviews.length}</span>
        </button>
        <button
          className={`profile-tab-btn ${activeTab === 'watchlist' ? 'active' : ''}`}
          onClick={() => setActiveTab('watchlist')}
        >
          <i className="fa-solid fa-bookmark"></i> İzlenecekler{' '}
          <span className="profile-tab-badge">{watchlistItems.length}</span>
        </button>
        <button
          className={`profile-tab-btn ${activeTab === 'favorites' ? 'active' : ''}`}
          onClick={() => setActiveTab('favorites')}
        >
          <i className="fa-solid fa-heart"></i> Favorilerim{' '}
          <span className="profile-tab-badge">{favoriteItems.length}</span>
        </button>
        <button
          className={`profile-tab-btn ${activeTab === 'collections' ? 'active' : ''}`}
          onClick={() => setActiveTab('collections')}
        >
          <i className="fa-solid fa-layer-group"></i> Koleksiyonlarım{' '}
          <span className="profile-tab-badge">{publicCollections.length}</span>
        </button>
        <button
          className={`profile-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <i className="fa-solid fa-gear"></i> Ayarlar
        </button>
      </div>

      {/* Tab Panes */}
      {/* 1. OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="profile-tab-pane active">
          {/* Herkese Açık Koleksiyonlarım Bölümü */}
          {publicCollections.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <div className="home-section-head">
                <h3 className="home-section-title">Herkese Açık Koleksiyonlarım</h3>
                {onNavigate && (
                  <button
                    type="button"
                    className="home-see-all-btn"
                    onClick={() => onNavigate('collections')}
                  >
                    Koleksiyonları Yönet →
                  </button>
                )}
              </div>
              <div className="collections-grid">
                {publicCollections.map((col) => {
                  const previewItems = (col.items || []).slice(0, 4);
                  return (
                    <article
                      key={col._id}
                      className="collection-card"
                      onClick={() => onNavigate && onNavigate('collections')}
                    >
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
                                  <Film size={15} strokeWidth={1.3} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <div className="collection-card-body">
                        <span className="coll-vis-badge is-public mono">
                          <Globe size={11} /> Herkese Açık
                        </span>
                        <h4 className="collection-card-title">{col.title}</h4>
                        {col.description && (
                          <p className="collection-card-desc">{col.description}</p>
                        )}
                        <div className="collection-card-footer mono">
                          <span>{(col.items || []).length} yapım</span>
                          <span className="coll-open-link">Görüntüle →</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ marginBottom: '28px' }}>
            <h3
              style={{
                color: 'var(--text-primary)',
                marginBottom: '14px',
                fontSize: '1.15rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <i className="fa-solid fa-clock-rotate-left" style={{ color: 'var(--accent-color)' }}></i>{' '}
              Son İzleme & Düzenleme Aktiviteleri
            </h3>
            {items.length === 0 ? (
              <div className="profile-empty-state">
                <i className="fa-solid fa-clapperboard"></i>
                <p>Henüz arşivinizde bir aktivite bulunmuyor.</p>
              </div>
            ) : (
              <div className="profile-media-grid">
                {items.slice(0, 6).map((item) => (
                  <HorizontalItemCard
                    key={item._id}
                    item={item}
                    formatDate={formatDate}
                    onOpenDetail={onOpenDetail}
                    onOpenEdit={onOpenEdit}
                    onOpenEpisodeTracker={onOpenEpisodeTracker}
                    onRecommend={onRecommend}
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <h3
              style={{
                color: 'var(--text-primary)',
                marginBottom: '14px',
                fontSize: '1.15rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <i className="fa-solid fa-quote-left" style={{ color: 'var(--accent-color)' }}></i>{' '}
              Son Eklenen Yorumlar & Notlar
            </h3>
            {allReviews.length === 0 ? (
              <div className="profile-empty-state">
                <i className="fa-solid fa-comment-slash"></i>
                <p>Henüz bir film veya bölüme yorum/not eklemediniz.</p>
              </div>
            ) : (
              allReviews.slice(0, 4).map((rev, i) => (
                <ReviewCard
                  key={i}
                  review={rev}
                  formatDate={formatDate}
                  onOpenDetail={onOpenDetail}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* 1.5. SİNEMA DNA'SI & İSTATİSTİKLER TAB */}
      {activeTab === 'dna' && (
        <div className="profile-tab-pane active">
          <CinemaDnaTab items={items} />
        </div>
      )}

      {/* 2. WATCHING TAB */}
      {activeTab === 'watching' && (
        <div className="profile-tab-pane active">
          <div className="profile-controls-bar">
            <input
              type="text"
              className="profile-search-input"
              placeholder="İzlenenlerde ara..."
              value={watchingSearch}
              onChange={(e) => setWatchingSearch(e.target.value)}
            />
            <div className="profile-filter-chips">
              <button
                className={`profile-chip-btn ${watchingFilter === 'all' ? 'active' : ''}`}
                onClick={() => setWatchingFilter('all')}
              >
                Tümü
              </button>
              <button
                className={`profile-chip-btn ${watchingFilter === 'series' ? 'active' : ''}`}
                onClick={() => setWatchingFilter('series')}
              >
                Sadece Diziler
              </button>
              <button
                className={`profile-chip-btn ${watchingFilter === 'movie' ? 'active' : ''}`}
                onClick={() => setWatchingFilter('movie')}
              >
                Sadece Filmler
              </button>
            </div>
          </div>

          {watchingItems.length === 0 ? (
            <div className="profile-empty-state">
              <i className="fa-solid fa-tv"></i>
              <p>Şu an izlemekte olduğunuz yapım bulunmuyor.</p>
            </div>
          ) : (
            <div className="profile-media-grid">
              {watchingItems.map((item) => (
                <HorizontalItemCard
                  key={item._id}
                  item={item}
                  formatDate={formatDate}
                  onOpenDetail={onOpenDetail}
                  onOpenEdit={onOpenEdit}
                  onOpenEpisodeTracker={onOpenEpisodeTracker}
                  onRecommend={onRecommend}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. COMPLETED (WATCHED) TAB */}
      {activeTab === 'watched' && (
        <div className="profile-tab-pane active">
          <div className="profile-controls-bar">
            <input
              type="text"
              className="profile-search-input"
              placeholder="Tamamlananlarda ara..."
              value={watchedSearch}
              onChange={(e) => setWatchedSearch(e.target.value)}
            />
            <div className="profile-filter-chips">
              <button
                className={`profile-chip-btn ${watchedFilter === 'all' ? 'active' : ''}`}
                onClick={() => setWatchedFilter('all')}
              >
                Tümü
              </button>
              <button
                className={`profile-chip-btn ${watchedFilter === 'movie' ? 'active' : ''}`}
                onClick={() => setWatchedFilter('movie')}
              >
                Filmler
              </button>
              <button
                className={`profile-chip-btn ${watchedFilter === 'series' ? 'active' : ''}`}
                onClick={() => setWatchedFilter('series')}
              >
                Diziler
              </button>
            </div>
          </div>

          {completedItems.length === 0 ? (
            <div className="profile-empty-state">
              <i className="fa-solid fa-circle-check"></i>
              <p>Henüz tamamladığınız içerik bulunmuyor.</p>
            </div>
          ) : (
            <div className="profile-media-grid">
              {completedItems.map((item) => (
                <HorizontalItemCard
                  key={item._id}
                  item={item}
                  formatDate={formatDate}
                  onOpenDetail={onOpenDetail}
                  onOpenEdit={onOpenEdit}
                  onOpenEpisodeTracker={onOpenEpisodeTracker}
                  onRecommend={onRecommend}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. REVIEWS & NOTES TAB */}
      {activeTab === 'reviews' && (
        <div className="profile-tab-pane active">
          <div className="profile-controls-bar">
            <input
              type="text"
              className="profile-search-input"
              placeholder="Yorumlarda ve notlarda ara..."
              value={reviewsSearch}
              onChange={(e) => setReviewsSearch(e.target.value)}
            />
            <div className="profile-filter-chips">
              <button
                className={`profile-chip-btn ${reviewsFilter === 'all' ? 'active' : ''}`}
                onClick={() => setReviewsFilter('all')}
              >
                Tüm Yorumlar ({allReviews.length})
              </button>
              <button
                className={`profile-chip-btn ${reviewsFilter === 'media' ? 'active' : ''}`}
                onClick={() => setReviewsFilter('media')}
              >
                Film/Dizi Notları
              </button>
              <button
                className={`profile-chip-btn ${reviewsFilter === 'episodes' ? 'active' : ''}`}
                onClick={() => setReviewsFilter('episodes')}
              >
                Dizi Bölüm Yorumları
              </button>
            </div>
          </div>

          {filteredReviews.length === 0 ? (
            <div className="profile-empty-state">
              <i className="fa-solid fa-comment-dots"></i>
              <p>Kriterlere uygun yorum bulunamadı.</p>
            </div>
          ) : (
            filteredReviews.map((rev, i) => (
              <ReviewCard
                key={i}
                review={rev}
                formatDate={formatDate}
                onOpenDetail={onOpenDetail}
              />
            ))
          )}
        </div>
      )}

      {/* 5. WATCHLIST TAB */}
      {activeTab === 'watchlist' && (
        <div className="profile-tab-pane active">
          <div className="profile-controls-bar">
            <input
              type="text"
              className="profile-search-input"
              placeholder="İzleneceklerde ara..."
              value={watchlistSearch}
              onChange={(e) => setWatchlistSearch(e.target.value)}
            />
            <div className="profile-filter-chips">
              <button
                className={`profile-chip-btn ${watchlistFilter === 'all' ? 'active' : ''}`}
                onClick={() => setWatchlistFilter('all')}
              >
                Tümü
              </button>
              <button
                className={`profile-chip-btn ${watchlistFilter === 'movie' ? 'active' : ''}`}
                onClick={() => setWatchlistFilter('movie')}
              >
                Filmler
              </button>
              <button
                className={`profile-chip-btn ${watchlistFilter === 'series' ? 'active' : ''}`}
                onClick={() => setWatchlistFilter('series')}
              >
                Diziler
              </button>
            </div>
          </div>

          {watchlistItems.length === 0 ? (
            <div className="profile-empty-state">
              <i className="fa-solid fa-bookmark"></i>
              <p>İzleme listenizde henüz yapım yok.</p>
            </div>
          ) : (
            <div className="profile-media-grid">
              {watchlistItems.map((item) => (
                <HorizontalItemCard
                  key={item._id}
                  item={item}
                  formatDate={formatDate}
                  onOpenDetail={onOpenDetail}
                  onOpenEdit={onOpenEdit}
                  onOpenEpisodeTracker={onOpenEpisodeTracker}
                  onRecommend={onRecommend}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. FAVORITES TAB */}
      {activeTab === 'favorites' && (
        <div className="profile-tab-pane active">
          {favoriteItems.length === 0 ? (
            <div className="profile-empty-state">
              <i className="fa-solid fa-heart-crack"></i>
              <p>Henüz favorilere eklediğiniz yapım bulunmuyor.</p>
            </div>
          ) : (
            <div className="profile-media-grid">
              {favoriteItems.map((item) => (
                <HorizontalItemCard
                  key={item._id}
                  item={item}
                  formatDate={formatDate}
                  onOpenDetail={onOpenDetail}
                  onOpenEdit={onOpenEdit}
                  onOpenEpisodeTracker={onOpenEpisodeTracker}
                  onRecommend={onRecommend}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6.5. PUBLIC COLLECTIONS TAB */}
      {activeTab === 'collections' && (
        <div className="profile-tab-pane active">
          {publicCollections.length === 0 ? (
            <div className="profile-empty-state">
              <Layers size={32} strokeWidth={1.4} style={{ marginBottom: 10, color: '#F97316' }} />
              <p>Henüz herkese açık bir koleksiyon oluşturmadın.</p>
              {onNavigate && (
                <button
                  type="button"
                  className="cine-btn cine-btn-primary"
                  style={{ marginTop: 12 }}
                  onClick={() => onNavigate('collections')}
                >
                  Koleksiyon Oluştur
                </button>
              )}
            </div>
          ) : (
            <div className="collections-grid">
              {publicCollections.map((col) => {
                const previewItems = (col.items || []).slice(0, 4);
                return (
                  <article
                    key={col._id}
                    className="collection-card"
                    onClick={() => onNavigate && onNavigate('collections')}
                  >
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
                                <Film size={15} strokeWidth={1.3} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="collection-card-body">
                      <span className="coll-vis-badge is-public mono">
                        <Globe size={11} /> Herkese Açık
                      </span>
                      <h4 className="collection-card-title">{col.title}</h4>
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
        </div>
      )}

      {/* 7. SETTINGS TAB */}
      {activeTab === 'settings' && (
        <div className="profile-tab-pane active">
          <div
            style={{
              background: 'var(--bg-surface)',
              borderRadius: 'var(--radius-sm)',
              padding: '28px',
              border: '1px solid var(--border-color)',
              maxWidth: '560px',
            }}
          >
            <h3 style={{ color: 'var(--text-primary)', marginTop: 0, marginBottom: '20px', fontSize: '1.25rem' }}>
              <i className="fa-solid fa-user-gear"></i> Profili & Hesabı Düzenle
            </h3>
            <form onSubmit={handleSaveSettings}>
              <div className="form-group">
                <label className="form-label">Profil Fotoğrafı URL (Avatar)</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://..."
                  value={newAvatarUrl}
                  onChange={(e) => setNewAvatarUrl(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Yeni Şifre (Değiştirmek istemiyorsanız boş bırakın)</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Yeni şifreniz"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={isSavingSettings}>
                <i className={`fa-solid ${isSavingSettings ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`}></i>{' '}
                {isSavingSettings ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Takipçiler / Takip Edilenler Modalı */}
      {connectionsModalTab && (
        <div
          className="modal-overlay active"
          onClick={() => setConnectionsModalTab(null)}
          style={{ zIndex: 1150 }}
        >
          <div
            className="modal-container collection-picker-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Takip ve Takipçiler"
          >
            <div className="modal-header">
              <div className="modal-title-wrap">
                <h3>{user?.username} — Bağlantılar</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setConnectionsModalTab(null)}
                title="Kapat"
              >
                <X size={16} />
              </button>
            </div>

            <div className="picker-body">
              <div className="edit-modal-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={connectionsModalTab === 'following'}
                  className={`edit-modal-tab-btn ${connectionsModalTab === 'following' ? 'active' : ''}`}
                  onClick={() => setConnectionsModalTab('following')}
                >
                  Takip Edilenler ({connectionsData.following.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={connectionsModalTab === 'followers'}
                  className={`edit-modal-tab-btn ${connectionsModalTab === 'followers' ? 'active' : ''}`}
                  onClick={() => setConnectionsModalTab('followers')}
                >
                  Takipçiler ({connectionsData.followers.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={connectionsModalTab === 'find'}
                  className={`edit-modal-tab-btn ${connectionsModalTab === 'find' ? 'active' : ''}`}
                  onClick={() => setConnectionsModalTab('find')}
                >
                  Sinefil Bul
                </button>
              </div>

              {connectionsModalTab === 'find' ? (
                <UserFinderPanel
                  compact
                  title=""
                  limit={10}
                  showToast={showToast}
                  onFollowChanged={() => fetchConnections()}
                  onOpenChatWithUser={
                    onOpenChatWithUser
                      ? (targetUser) => {
                          setConnectionsModalTab(null);
                          onOpenChatWithUser(targetUser);
                        }
                      : undefined
                  }
                />
              ) : (
              <div className="picker-list">
                {loadingConnections ? (
                  <p className="picker-empty">Bağlantılar yükleniyor...</p>
                ) : (connectionsModalTab === 'following'
                    ? connectionsData.following
                    : connectionsData.followers
                  ).length === 0 ? (
                  <div className="picker-empty" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <Users size={22} strokeWidth={1.5} />
                    <span>
                      {connectionsModalTab === 'following'
                        ? 'Henüz kimseyi takip etmiyorsun.'
                        : 'Henüz takipçin bulunmuyor.'}
                    </span>
                    {connectionsModalTab === 'following' && onNavigate && (
                      <button
                        type="button"
                        className="cine-btn cine-btn-primary"
                        style={{ marginTop: 6 }}
                        onClick={() => {
                          setConnectionsModalTab(null);
                          onNavigate('community');
                        }}
                      >
                        Topluluğu Keşfet
                      </button>
                    )}
                  </div>
                ) : (
                  (connectionsModalTab === 'following'
                    ? connectionsData.following
                    : connectionsData.followers
                  ).map((connUser) => {
                    const isFol = followingSet.has(String(connUser._id));
                    return (
                      <div key={connUser._id} className="picker-row">
                        <UserAvatar user={connUser} size="sm" />
                        <div className="picker-info">
                          <strong>{connUser.username}</strong>
                          <span className="mono">hdarşivcenneti üyesi</span>
                        </div>
                        <button
                          type="button"
                          className={`follow-toggle-btn compact ${isFol ? 'is-following' : ''}`}
                          disabled={followBusyId === connUser._id}
                          onClick={() => handleToggleFollowInModal(connUser)}
                        >
                          {isFol ? (
                            <>
                              <UserCheck size={12} /> Takibi Bırak
                            </>
                          ) : (
                            <>
                              <UserPlus size={12} /> Takip Et
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Favori 4'lüm Seçim Penceresi */}
      {isFav4PickerOpen && (
        <div
          className="modal-overlay active"
          onClick={() => setIsFav4PickerOpen(false)}
          style={{ zIndex: 1150 }}
        >
          <div
            className="modal-container collection-picker-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title-wrap">
                <h3>Favori 4&apos;lüm — Arşivden Seç</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsFav4PickerOpen(false)}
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
                  value={fav4Search}
                  onChange={(e) => setFav4Search(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="picker-list">
                {filteredItemsForFav4.length === 0 ? (
                  <p className="picker-empty">Seçilebilecek yapım bulunamadı.</p>
                ) : (
                  filteredItemsForFav4.map((m) => (
                    <div
                      key={m._id}
                      className="picker-row"
                      onClick={() => handleTogglePinFavorite(m, true)}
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
                          {m.personalRating > 0 ? ` · ★ ${m.personalRating}/10` : ''}
                        </span>
                      </div>
                      <span className="picker-status-btn">
                        <Plus size={14} strokeWidth={2} /> Sabitle
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Subcomponent: Horizontal Card for Profile Explorer
const HorizontalItemCard = ({
  item,
  formatDate,
  onOpenDetail,
  onOpenEdit,
  onOpenEpisodeTracker,
  onRecommend,
}) => {
  const isMovie = item.type === 'movie';
  const typeText = isMovie ? 'Film' : 'Dizi';

  let statusLabel = 'İzlenecek';
  let statusClass = 'status-plan_to_watch';
  if (item.status === 'watched') {
    statusLabel = 'İzlendi';
    statusClass = 'status-watched';
  } else if (item.status === 'watching') {
    statusLabel = 'İzleniyor';
    statusClass = 'status-watching';
  } else if (item.status === 'dropped') {
    statusLabel = 'Bırakıldı';
    statusClass = 'status-dropped';
  }

  let dateText = `Eklenme: ${formatDate(item.createdAt)}`;
  if (item.status === 'watching') {
    dateText = `Son İzleme: ${formatDate(item.updatedAt || item.createdAt)}`;
  } else if (item.status === 'watched') {
    dateText = `Tamamlanma: ${formatDate(item.updatedAt || item.createdAt)}`;
  }

  return (
    <div className="profile-card-horizontal">
      {item.posterUrl ? (
        <img src={item.posterUrl} alt={item.title} className="profile-card-thumb" />
      ) : (
        <div
          className="profile-card-thumb"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <i className="fa-solid fa-film"></i>
        </div>
      )}

      <div className="profile-card-content">
        <div className="profile-card-header">
          <div className="profile-card-tags">
            <span className="genre-pill" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>
              {typeText}
            </span>
            <span className={`card-status-badge ${statusClass}`} style={{ fontSize: '0.7rem' }}>
              {statusLabel}
            </span>
            {item.personalRating && item.personalRating > 0 && (
              <span style={{ fontSize: '0.75rem', color: 'var(--accent-color)', fontWeight: 700 }}>
                <i className="fa-solid fa-star"></i> Puanın {item.personalRating.toFixed(1)}
              </span>
            )}
          </div>

          <h4 className="profile-card-title" title={item.title}>
            {item.title}
          </h4>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {item.year || ''}
          </span>

          {!isMovie && item.status === 'watching' && (
            <span style={{ fontSize: '0.78rem', color: 'var(--info-color)', fontWeight: 600 }}>
              <i className="fa-solid fa-bookmark"></i> Kaldığın Yer: S{item.currentSeason || 1}:B{item.currentEpisode || 1}
            </span>
          )}

          <div className="profile-card-date">
            <i className="fa-solid fa-clock-rotate-left"></i> {dateText}
          </div>
        </div>

        <div className="profile-card-actions">
          {!isMovie && (
            <button
              className="card-btn-episodes"
              onClick={() => onOpenEpisodeTracker(item)}
              title="Bölümler"
              style={{ padding: '4px 8px', fontSize: '0.75rem' }}
            >
              <i className="fa-solid fa-list-ol"></i> Bölümler
            </button>
          )}
          <button
            className="card-btn-view"
            onClick={() => onOpenDetail(item)}
            style={{ padding: '4px 10px', fontSize: '0.75rem' }}
          >
            Detaylar
          </button>
          {onRecommend && (
            <button
              className="card-icon-btn btn-recommend"
              onClick={() => onRecommend(item)}
              title="Arkadaşına Öner"
              style={{ width: '28px', height: '28px', fontSize: '0.75rem' }}
            >
              <i className="fa-solid fa-paper-plane"></i>
            </button>
          )}
          <button
            className="card-icon-btn"
            onClick={() => onOpenEdit(item)}
            title="Düzenle"
            style={{ width: '28px', height: '28px', fontSize: '0.75rem' }}
          >
            <i className="fa-solid fa-pen"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

// Subcomponent: Review Card
const ReviewCard = ({ review, formatDate, onOpenDetail }) => {
  const item = review.item;
  const isEpisode = review.type === 'episode';
  const badgeColor = isEpisode ? '#9aa3c0' : 'var(--accent-color)';

  return (
    <div className="profile-review-card">
      {item.posterUrl ? (
        <img src={item.posterUrl} alt={item.title} className="profile-review-thumb" />
      ) : (
        <div
          className="profile-review-thumb"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <i className="fa-solid fa-film"></i>
        </div>
      )}

      <div className="profile-review-main">
        <div className="profile-review-header">
          <div className="profile-review-title">
            <span
              onClick={() => onOpenDetail(item)}
              style={{ cursor: 'pointer', textDecoration: 'underline' }}
              title="Detayları aç"
            >
              {item.title}
            </span>
            <span
              className="genre-pill"
              style={{
                fontSize: '0.72rem',
                color: badgeColor,
                borderColor: badgeColor,
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
              }}
            >
              {review.badgeText}
            </span>
          </div>

          {review.rating && (
            <div style={{ color: 'var(--gold-color)', fontSize: '0.85rem', fontWeight: 700 }}>
              <i className="fa-solid fa-star"></i> {review.rating} / {isEpisode ? '5' : '10'}
            </div>
          )}
        </div>

        <div className="profile-review-bubble">"{review.text}"</div>

        <div className="profile-review-footer">
          <span>
            <i className="fa-solid fa-clock"></i> {formatDate(review.date)}
          </span>
          <button
            className="btn btn-secondary"
            onClick={() => onOpenDetail(item)}
            style={{ padding: '3px 10px', fontSize: '0.75rem' }}
          >
            Yapımı İncele
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
