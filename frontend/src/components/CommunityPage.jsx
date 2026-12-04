import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Flame,
  Clock,
  EyeOff,
  Eye,
  MessageSquare,
  Send,
  Trash2,
  Heart,
  Star,
  Plus,
  Check,
  Search,
  Tag,
  Trophy,
  Film,
  Tv,
  Sparkles,
  ArrowLeft,
  X,
  UserPlus,
  UserCheck,
  Users,
  CornerDownRight,
  Layers,
} from 'lucide-react';
import { communityAPI, authAPI, userAPI, reviewAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import UserFinderPanel from './UserFinderPanel';
import { hiResPoster } from '../utils/poster';

const CommunityPage = ({
  onClose,
  onOpenDetail,
  onOpenChatWithUser,
  onAddToArchive,
  showToast,
  userArchiveItems = [],
}) => {
  const { user, syncFollowing } = useAuth();

  // Feed state
  const [reviews, setReviews] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Feed controls
  const [sortTab, setSortTab] = useState('most_liked'); // 'most_liked' | 'newest'
  const [mediaFilter, setMediaFilter] = useState('all'); // 'all' | 'movie' | 'series' | 'following'
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hideSpoilers, setHideSpoilers] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState(() => new Set());

  // Following Social Pulse state
  const [followingUsers, setFollowingUsers] = useState([]);
  const [followingFeed, setFollowingFeed] = useState([]);
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [loadingFollowing, setLoadingFollowing] = useState(false);
  const [followBusyId, setFollowBusyId] = useState('');

  // Review Replies state
  const [openRepliesKey, setOpenRepliesKey] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [sendingReplyKey, setSendingReplyKey] = useState('');

  const followingSet = useMemo(() => {
    return new Set((user?.following || []).map((id) => String(id)));
  }, [user?.following]);

  // Weekly Discussion state
  const [discussionTopic, setDiscussionTopic] = useState({
    eyebrow: 'HAFTANIN TARTIŞMASI',
    question: 'Son 10 yılın en iyi final sahnesi hangisiydi?',
    subtitle: 'Seni koltuğa çivileyen, jenerik akarken dakikalarca düşündüren o final anını paylaş.',
  });
  const [discussionComments, setDiscussionComments] = useState([]);
  const [discussionInput, setDiscussionInput] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  // User-to-User Taste Compatibility (% Match) state
  const [compatMap, setCompatMap] = useState({});
  const [expandedCompatUserId, setExpandedCompatUserId] = useState(null);

  // Archive lookup for "+ Arşivime Ekle"
  const archiveTitles = useMemo(() => {
    return new Set(userArchiveItems.map((m) => (m.title || '').toLowerCase().trim()));
  }, [userArchiveItems]);

  const archiveImdbIds = useMemo(() => {
    return new Set(userArchiveItems.map((m) => m.imdbId).filter(Boolean));
  }, [userArchiveItems]);

  // Fetch reviews (only when not on 'following' tab)
  const fetchReviews = useCallback(async () => {
    if (mediaFilter === 'following') return;
    setLoading(true);
    try {
      const res = await communityAPI.getReviews({
        filter: mediaFilter,
        sort: sortTab === 'most_liked' ? 'most_liked' : 'newest',
        search: searchQuery,
      });
      if (res.success && Array.isArray(res.reviews)) {
        setReviews(res.reviews);
      }
    } catch (err) {
      console.error('Error fetching community reviews:', err);
    } finally {
      setLoading(false);
    }
  }, [mediaFilter, sortTab, searchQuery]);

  // Fetch "Takip Ettiklerim" social activity feed
  const fetchFollowingFeed = useCallback(async () => {
    if (!user) return;
    setLoadingFollowing(true);
    try {
      const res = await userAPI.getFollowingFeed();
      if (res.success) {
        setFollowingUsers(res.followingUsers || []);
        setFollowingFeed(res.activities || []);
        setSuggestedUsers(res.suggestedUsers || []);
      }
    } catch (err) {
      console.error('Error fetching following feed:', err);
    } finally {
      setLoadingFollowing(false);
    }
  }, [user]);

  useEffect(() => {
    if (mediaFilter === 'following') {
      fetchFollowingFeed();
    }
  }, [mediaFilter, fetchFollowingFeed]);

  // Toggle Follow / Unfollow
  const handleToggleFollow = async (targetUserId, e) => {
    if (e) e.stopPropagation();
    if (!user) {
      showToast('Takip etmek için giriş yapmalısın.', 'info');
      return;
    }
    setFollowBusyId(targetUserId);
    try {
      const res = await userAPI.toggleFollow(targetUserId);
      if (res.success) {
        if (syncFollowing && Array.isArray(res.following)) {
          syncFollowing(res.following);
        }
        showToast(res.message, 'info');
        if (mediaFilter === 'following') {
          fetchFollowingFeed();
        }
      }
    } catch {
      showToast('Takip işlemi sırasında hata oluştu.', 'error');
    } finally {
      setFollowBusyId('');
    }
  };

  // Post a reply to a review
  const handlePostReply = async (rev, e) => {
    e.preventDefault();
    if (!user) {
      showToast('Yanıt yazmak için giriş yapmalısın.', 'info');
      return;
    }
    const text = (replyDrafts[rev.reviewKey] || '').trim();
    if (!text) return;

    setSendingReplyKey(rev.reviewKey);
    try {
      const res = await reviewAPI.addReply(rev.mediaId, text);
      if (res.success && Array.isArray(res.replies)) {
        setReviews((prev) =>
          prev.map((r) =>
            r.reviewKey === rev.reviewKey ? { ...r, replies: res.replies } : r
          )
        );
        setReplyDrafts((prev) => ({ ...prev, [rev.reviewKey]: '' }));
        showToast('Yanıtın eklendi!', 'success');
      }
    } catch {
      showToast('Yanıt gönderilemedi.', 'error');
    } finally {
      setSendingReplyKey('');
    }
  };

  // Fetch reviewers leaderboard (always loaded for sidebar)
  const fetchReviewers = useCallback(async () => {
    try {
      const res = await communityAPI.getReviewers();
      if (res.success && Array.isArray(res.reviewers)) {
        setReviewers(res.reviewers);
      }
    } catch (err) {
      console.error('Error fetching reviewers:', err);
    }
  }, []);

  // Fetch weekly discussion
  const fetchDiscussion = useCallback(async () => {
    try {
      const res = await communityAPI.getDiscussion();
      if (res.success) {
        if (res.topic) setDiscussionTopic(res.topic);
        if (Array.isArray(res.comments)) setDiscussionComments(res.comments);
      }
    } catch (err) {
      console.error('Error fetching discussion:', err);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    fetchReviewers();
    fetchDiscussion();
  }, [fetchReviewers, fetchDiscussion]);

  // Fetch taste compatibility (% Match) for other users in the sidebar leaderboard
  useEffect(() => {
    if (!user || reviewers.length === 0) return;
    let mounted = true;

    const others = reviewers
      .slice(0, 6)
      .map((r) => r.user)
      .filter((u) => u && u._id && u._id !== user._id);

    others.forEach((other) => {
      userAPI
        .getCompatibility(other._id)
        .then((res) => {
          if (mounted && res.success && !res.isSelf) {
            setCompatMap((prev) => ({ ...prev, [other._id]: res }));
          }
        })
        .catch(() => {});
    });

    return () => {
      mounted = false;
    };
  }, [user, reviewers]);

  // Post a reply to the weekly discussion
  const handlePostDiscussion = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Tartışmaya katılmak için giriş yapmalısınız.', 'info');
      return;
    }
    const text = discussionInput.trim();
    if (!text) return;

    setPostingComment(true);
    try {
      const res = await communityAPI.postDiscussionComment(text);
      if (res.success && res.comment) {
        setDiscussionComments((prev) => [res.comment, ...prev]);
        setDiscussionInput('');
        showToast('Yanıtın tartışmaya eklendi!', 'success');
      } else {
        showToast(res.message || 'Yanıt gönderilemedi.', 'error');
      }
    } catch (err) {
      showToast('Yanıt gönderilirken hata oluştu.', 'error');
    } finally {
      setPostingComment(false);
    }
  };

  // Delete own discussion comment
  const handleDeleteDiscussion = async (commentId) => {
    try {
      const res = await communityAPI.deleteDiscussionComment(commentId);
      if (res.success) {
        setDiscussionComments((prev) => prev.filter((c) => c._id !== commentId));
        showToast('Yanıt silindi.', 'info');
      }
    } catch (err) {
      showToast('Yanıt silinemedi.', 'error');
    }
  };

  // Toggle like on a review
  const handleToggleLike = async (review) => {
    if (!user) {
      showToast('İncelemeleri beğenmek için giriş yapmalısınız.', 'info');
      return;
    }

    const prevLiked = review.likedByMe;
    const prevCount = review.likesCount;

    setReviews((prev) =>
      prev.map((r) =>
        r.reviewKey === review.reviewKey
          ? {
              ...r,
              likedByMe: !prevLiked,
              likesCount: !prevLiked ? prevCount + 1 : Math.max(prevCount - 1, 0),
            }
          : r
      )
    );

    try {
      const res = await communityAPI.toggleLike(review.reviewKey);
      if (res.success) {
        setReviews((prev) =>
          prev.map((r) =>
            r.reviewKey === review.reviewKey
              ? { ...r, likedByMe: res.liked, likesCount: res.likesCount }
              : r
          )
        );
      }
    } catch (err) {
      setReviews((prev) =>
        prev.map((r) =>
          r.reviewKey === review.reviewKey
            ? { ...r, likedByMe: prevLiked, likesCount: prevCount }
            : r
        )
      );
      showToast('Beğeni işlemi sırasında hata oluştu.', 'error');
    }
  };

  // Seed sample community data
  const handleSeedCommunity = async () => {
    try {
      const res = await authAPI.seedCommunity();
      if (res.success) {
        showToast('Topluluk incelemeleri ve kullanıcıları hazırlandı!', 'success');
        fetchReviews();
        fetchReviewers();
        fetchDiscussion();
      }
    } catch (err) {
      showToast('Topluluk verileri yüklenirken hata oluştu.', 'error');
    }
  };

  const toggleRevealSpoiler = (reviewKey) => {
    setRevealedSpoilers((prev) => {
      const next = new Set(prev);
      if (next.has(reviewKey)) next.delete(reviewKey);
      else next.add(reviewKey);
      return next;
    });
  };

  // Compute popular genres from all fetched reviews
  const popularGenres = useMemo(() => {
    const counts = new Map();
    reviews.forEach((r) => {
      if (Array.isArray(r.genre)) {
        r.genre.forEach((g) => {
          const clean = (g || '').trim();
          if (clean) counts.set(clean, (counts.get(clean) || 0) + 1);
        });
      }
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [reviews]);

  // Apply genre filter client-side for instant responsiveness
  const displayedReviews = useMemo(() => {
    if (selectedGenre === 'all') return reviews;
    return reviews.filter(
      (r) => Array.isArray(r.genre) && r.genre.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
    );
  }, [reviews, selectedGenre]);

  const totalLikesCalculated = useMemo(() => {
    return reviews.reduce((acc, r) => acc + (r.likesCount || 0), 0);
  }, [reviews]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return '';
    }
  };

  return (
    <div className="community-wrapper">
      {/* Top Header */}
      <div className="community-top-bar">
        <div>
          <div className="community-badge-tag mono">SİNEMA & DİZİ TOPLULUĞU</div>
          <h1 className="community-heading">Haftanın En İyileri & Topluluk</h1>
          <p className="community-subheading">
            Üyelerin paylaştığı güncel incelemeler, haftanın tartışması ve en aktif eleştirmenler
          </p>
        </div>

        <div className="community-top-actions">
          <button
            type="button"
            className="cine-btn cine-btn-ghost"
            onClick={handleSeedCommunity}
            title="Örnek topluluk eleştirmenlerini ve yorumlarını yenile"
          >
            <Sparkles size={14} strokeWidth={1.5} /> Örnekleri Yenile
          </button>
          <button type="button" className="cine-btn cine-btn-ghost" onClick={onClose}>
            <ArrowLeft size={14} strokeWidth={1.5} /> Geri Dön
          </button>
        </div>
      </div>

      {/* Single-row Boxless Editorial Summary Ribbon */}
      <div className="cine-summary-ribbon">
        <div className="ribbon-metric">
          <span className="ribbon-val mono">{reviews.length}</span>
          <span className="ribbon-lbl">Aktif İnceleme</span>
        </div>
        <div className="ribbon-metric">
          <span className="ribbon-val mono accent">{reviewers.length}</span>
          <span className="ribbon-lbl">Topluluk Eleştirmeni</span>
        </div>
        <div className="ribbon-metric">
          <span className="ribbon-val mono gold">{totalLikesCalculated}</span>
          <span className="ribbon-lbl">Toplam Beğeni</span>
        </div>
        <div className="ribbon-metric">
          <span className="ribbon-val mono info">{discussionComments.length}</span>
          <span className="ribbon-lbl">Tartışma Yanıtı</span>
        </div>
      </div>

      {/* Prominent Global Filter Bar: Tüm İncelemeler | Takip Ettiklerim | Film İncelemeleri | Dizi & Bölüm Yorumları */}
      <div className="community-global-mode-row">
        <div className="global-segmented-control" role="tablist" aria-label="İnceleme kategorisi">
          <button
            type="button"
            role="tab"
            aria-selected={mediaFilter === 'all'}
            className={`seg-btn ${mediaFilter === 'all' ? 'active' : ''}`}
            onClick={() => setMediaFilter('all')}
          >
            Tüm İncelemeler
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mediaFilter === 'following'}
            className={`seg-btn ${mediaFilter === 'following' ? 'active' : ''}`}
            onClick={() => setMediaFilter('following')}
          >
            <Users size={14} strokeWidth={1.6} /> Takip Ettiklerim
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mediaFilter === 'movie'}
            className={`seg-btn ${mediaFilter === 'movie' ? 'active' : ''}`}
            onClick={() => setMediaFilter('movie')}
          >
            <Film size={14} strokeWidth={1.6} /> Film İncelemeleri
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mediaFilter === 'series'}
            className={`seg-btn ${mediaFilter === 'series' ? 'active' : ''}`}
            onClick={() => setMediaFilter('series')}
          >
            <Tv size={14} strokeWidth={1.6} /> Dizi & Bölüm Yorumları
          </button>
        </div>
      </div>

      {/* =======================================================
          2-COLUMN LIVE COMMUNITY LAYOUT (70% Main + 30% Sidebar)
         ======================================================= */}
      <div className="community-two-col">
        {/* LEFT MAIN COLUMN (70%) */}
        <main className="community-main-col">
          {/* 1. HAFTANIN TARTIŞMASI KARTI */}
          <section className="discussion-card">
            <div className="discussion-head">
              <div>
                <span className="discussion-eyebrow mono">
                  <MessageSquare size={12} strokeWidth={1.75} /> {discussionTopic.eyebrow}
                </span>
                <h2 className="discussion-question">{discussionTopic.question}</h2>
                {discussionTopic.subtitle && (
                  <p className="discussion-sub">{discussionTopic.subtitle}</p>
                )}
              </div>
              <span className="discussion-count-pill mono">
                {discussionComments.length} yanıt
              </span>
            </div>

            {/* Quick Reply Form */}
            <form className="discussion-form" onSubmit={handlePostDiscussion}>
              <input
                type="text"
                className="discussion-input"
                placeholder="Senin favori final sahnen hangisi? Kısa cevabını paylaş..."
                value={discussionInput}
                onChange={(e) => setDiscussionInput(e.target.value)}
                maxLength={500}
              />
              <button
                type="submit"
                className="cine-btn cine-btn-primary discussion-submit-btn"
                disabled={postingComment || !discussionInput.trim()}
              >
                <Send size={14} strokeWidth={1.75} />
                <span>{postingComment ? 'Gönderiliyor...' : 'Yanıtla'}</span>
              </button>
            </form>

            {/* Replies List */}
            <div className="discussion-replies">
              {discussionComments.length === 0 ? (
                <p className="discussion-empty">
                  Henüz yanıt yok. İlk görüşü paylaşarak tartışmayı sen başlat!
                </p>
              ) : (
                discussionComments.map((c) => {
                  const isMine = user && c.user && c.user._id === user._id;
                  return (
                    <div key={c._id} className="discussion-reply-item">
                      <UserAvatar user={c.user} size="sm" />
                      <div className="discussion-reply-body">
                        <div className="discussion-reply-meta">
                          <span className="discussion-reply-author">
                            {c.user?.username || 'Üye'}
                            {isMine && <em className="discussion-you"> (Sen)</em>}
                          </span>
                          <span className="discussion-reply-date mono">
                            {formatDate(c.createdAt)}
                          </span>
                        </div>
                        <p className="discussion-reply-text">{c.content}</p>
                      </div>
                      {isMine && (
                        <button
                          type="button"
                          className="discussion-delete-btn"
                          onClick={() => handleDeleteDiscussion(c._id)}
                          title="Yanıtı sil"
                        >
                          <Trash2 size={13} strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* 2. İNCELEME AKIŞI FİLTRE ÇUBUĞU */}
          <div className="community-feed-toolbar">
            <div className="community-filter-tabs">
              <button
                type="button"
                className={`comm-tab-pill ${sortTab === 'most_liked' ? 'active' : ''}`}
                onClick={() => setSortTab('most_liked')}
              >
                <Flame size={14} strokeWidth={1.5} /> En Çok Beğenilen
              </button>
              <button
                type="button"
                className={`comm-tab-pill ${sortTab === 'newest' ? 'active' : ''}`}
                onClick={() => setSortTab('newest')}
              >
                <Clock size={14} strokeWidth={1.5} /> En Yeni
              </button>
              <button
                type="button"
                className={`comm-tab-pill spoiler-toggle ${hideSpoilers ? 'active-spoiler' : ''}`}
                onClick={() => {
                  setHideSpoilers((prev) => !prev);
                  setRevealedSpoilers(new Set());
                }}
                title="İnceleme metinlerini bulanıklaştırarak spoiler koruması aç/kapat"
              >
                {hideSpoilers ? (
                  <>
                    <EyeOff size={14} strokeWidth={1.5} /> Spoiler Gizli
                  </>
                ) : (
                  <>
                    <Eye size={14} strokeWidth={1.5} /> Spoiler Gizle
                  </>
                )}
              </button>
            </div>

            <div className="community-feed-right-controls">
              <div className="comm-type-switch">
                <button
                  type="button"
                  className={mediaFilter === 'all' ? 'active' : ''}
                  onClick={() => setMediaFilter('all')}
                >
                  Tümü
                </button>
                <button
                  type="button"
                  className={mediaFilter === 'movie' ? 'active' : ''}
                  onClick={() => setMediaFilter('movie')}
                  title="Sadece Filmler"
                >
                  <Film size={13} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  className={mediaFilter === 'series' ? 'active' : ''}
                  onClick={() => setMediaFilter('series')}
                  title="Sadece Diziler"
                >
                  <Tv size={13} strokeWidth={1.5} />
                </button>
              </div>

              <div className="comm-search-wrap">
                <Search size={14} className="comm-search-icon" />
                <input
                  type="text"
                  placeholder="İnceleme, film veya yazar ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="comm-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="comm-search-clear"
                    onClick={() => setSearchQuery('')}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Active Genre Filter Indicator */}
          {selectedGenre !== 'all' && (
            <div className="comm-active-genre-bar">
              <span>
                Seçili Tür: <strong>{selectedGenre}</strong>
              </span>
              <button
                type="button"
                className="comm-clear-genre-btn"
                onClick={() => setSelectedGenre('all')}
              >
                Filtreyi Kaldır <X size={12} />
              </button>
            </div>
          )}

          {/* 3. TAKİP ETTİKLERİM (SOSYAL NABIZ) VEYA İNCELEME AKIŞI */}
          {mediaFilter === 'following' ? (
            <div className="following-pulse-wrap">
              {/* Top Horizontal Strip of Followed Users */}
              {followingUsers.length > 0 && (
                <div className="following-users-strip">
                  <div className="following-strip-label mono">
                    TAKİP ETTİKLERİN ({followingUsers.length})
                  </div>
                  <div className="following-avatars-row">
                    {followingUsers.map((fu) => (
                      <button
                        key={fu._id}
                        type="button"
                        className="following-avatar-chip"
                        onClick={() => onOpenChatWithUser && onOpenChatWithUser(fu)}
                        title={`${fu.username} ile sohbet et`}
                      >
                        <UserAvatar user={fu} size="sm" />
                        <span>{fu.username}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loadingFollowing ? (
                <div className="community-loading-stack">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="comm-skeleton-card cine-shimmer" style={{ height: 110 }} />
                  ))}
                </div>
              ) : followingUsers.length === 0 && suggestedUsers.length > 0 ? (
                <div className="suggested-users-panel">
                  <div className="home-section-head">
                    <h3 className="home-section-title">Önerilen Üyeler — Takip Et ve Akışını Canlandır</h3>
                  </div>
                  <div className="suggested-users-grid">
                    {suggestedUsers.map((su) => {
                      const isFol = followingSet.has(String(su._id));
                      return (
                        <div key={su._id} className="suggested-user-card">
                          <UserAvatar user={su} size="md" />
                          <div className="suggested-user-info">
                            <strong>{su.username}</strong>
                            <span className="mono">
                              {su.mediaCount} yapım · {su.reviewCount} inceleme
                            </span>
                          </div>
                          <button
                            type="button"
                            className={`follow-toggle-btn ${isFol ? 'is-following' : ''}`}
                            disabled={followBusyId === su._id}
                            onClick={(e) => handleToggleFollow(su._id, e)}
                          >
                            {isFol ? (
                              <>
                                <UserCheck size={13} /> Takip Ediliyor
                              </>
                            ) : (
                              <>
                                <UserPlus size={13} /> Takip Et
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : followingFeed.length === 0 ? (
                <div className="comm-empty-box">
                  <Users size={28} strokeWidth={1.5} style={{ color: '#F97316' }} />
                  <h3>
                    {followingUsers.length > 0
                      ? `Takip ettiğin ${followingUsers.length} kişi henüz yeni bir aktivite paylaşmadı`
                      : 'Henüz kimseyi takip etmiyorsun'}
                  </h3>
                  <p>
                    {followingUsers.length > 0
                      ? 'Takip ettiğin üyeler yeni film/dizi izlediğinde, puan verdiğinde veya koleksiyon oluşturduğunda burada anında görünecek.'
                      : 'Sağdaki eleştirmen listesinden ilgini çeken üyeleri takip ederek kendi akışını oluşturabilirsin.'}
                  </p>
                </div>
              ) : (
                <div className="following-activities-list">
                  {followingFeed.map((act) => (
                    <article key={act.id} className="activity-feed-row">
                      <UserAvatar user={act.user} size="sm" />
                      <div className="activity-feed-body">
                        <div className="activity-feed-head">
                          <span className="activity-user">{act.user?.username}</span>{' '}
                          <span className="activity-verb">{act.actionLabel}</span>
                          <span className="activity-date mono">{formatDate(act.date)}</span>
                        </div>

                        {act.kind === 'media' && act.media && (
                          <div
                            className="activity-media-card"
                            onClick={() => onOpenDetail(act.media)}
                          >
                            {act.media.posterUrl ? (
                              <img
                                src={hiResPoster(act.media.posterUrl, 'w342')}
                                alt={act.media.title}
                                className="activity-mini-poster"
                              />
                            ) : (
                              <div className="activity-mini-fallback">
                                <Film size={16} />
                              </div>
                            )}
                            <div className="activity-media-info">
                              <h4>
                                {act.media.title}{' '}
                                {act.media.year && <span className="mono">{act.media.year}</span>}
                              </h4>
                              {act.media.personalNotes && (
                                <p className="activity-review-excerpt">
                                  “{act.media.personalNotes}”
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {act.kind === 'collection' && act.collection && (
                          <div className="activity-collection-card">
                            <Layers size={15} className="dna-orange-icon" />
                            <div>
                              <strong>{act.collection.title}</strong>
                              <span className="mono"> · {act.collection.itemsCount} yapım</span>
                              {act.collection.description && <p>{act.collection.description}</p>}
                            </div>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : loading ? (
            <div className="community-loading-stack">
              {[0, 1, 2].map((i) => (
                <div key={i} className="comm-skeleton-card cine-shimmer" />
              ))}
            </div>
          ) : displayedReviews.length === 0 ? (
            <div className="comm-empty-box">
              <Film size={28} strokeWidth={1.5} />
              <h3>Bu kriterlerde inceleme bulunamadı</h3>
              <p>
                {selectedGenre !== 'all' || searchQuery
                  ? 'Farklı bir tür etiketi veya arama terimi deneyebilirsin.'
                  : 'Topluluk henüz sessiz. Örnek incelemeleri yükleyebilir veya arşivinden ilk yorumunu paylaşabilirsin.'}
              </p>
              {selectedGenre !== 'all' || searchQuery ? (
                <button
                  type="button"
                  className="cine-btn cine-btn-ghost"
                  onClick={() => {
                    setSelectedGenre('all');
                    setSearchQuery('');
                    setMediaFilter('all');
                  }}
                >
                  Filtreleri Temizle
                </button>
              ) : (
                <button
                  type="button"
                  className="cine-btn cine-btn-primary"
                  onClick={handleSeedCommunity}
                >
                  <Sparkles size={14} /> Örnek Topluluk İncelemelerini Yükle
                </button>
              )}
            </div>
          ) : (
            <div className="comm-reviews-stream">
              {displayedReviews.map((rev) => {
                const isMine = user && rev.user && rev.user._id === user._id;
                const isSaved =
                  (rev.imdbId && archiveImdbIds.has(rev.imdbId)) ||
                  archiveTitles.has((rev.title || '').toLowerCase().trim());
                const isBlurred = hideSpoilers && !revealedSpoilers.has(rev.reviewKey);

                return (
                  <article key={rev.reviewKey} className="comm-review-card">
                    {/* Subtle poster ambient glow */}
                    {rev.posterUrl && (
                      <div
                        className="comm-review-glow"
                        style={{ backgroundImage: `url(${hiResPoster(rev.posterUrl, 'w342')})` }}
                        aria-hidden="true"
                      />
                    )}

                    <div className="comm-review-inner">
                      {/* Poster Thumbnail */}
                      <div
                        className="comm-review-poster-col"
                        onClick={() =>
                          onOpenDetail({
                            _id: rev.mediaId,
                            title: rev.title,
                            originalTitle: rev.originalTitle,
                            type: rev.mediaType || 'movie',
                            year: rev.year,
                            director: rev.director,
                            genre: rev.genre || [],
                            imdbRating: rev.imdbRating,
                            personalRating: rev.personalRating,
                            posterUrl: rev.posterUrl,
                            summary: rev.summary,
                          })
                        }
                      >
                        {rev.posterUrl ? (
                          <img
                            src={hiResPoster(rev.posterUrl, 'w342')}
                            alt={rev.title}
                            className="comm-review-poster"
                            loading="lazy"
                          />
                        ) : (
                          <div className="comm-review-poster-fallback">
                            <Film size={22} />
                          </div>
                        )}
                      </div>

                      {/* Main Content */}
                      <div className="comm-review-content">
                        {/* Author & Date Row */}
                        <div className="comm-review-author-row">
                          <div className="comm-author-left">
                            <UserAvatar user={rev.user} size="sm" />
                            <div>
                              <span className="comm-author-name">
                                {rev.user?.username || 'Üye'}
                                {isMine && <em className="discussion-you"> (Sen)</em>}
                              </span>
                              <span className="comm-review-date mono">
                                {formatDate(rev.date)}
                              </span>
                            </div>
                          </div>

                          {rev.personalRating > 0 && (
                            <span className="comm-rating-pill mono">
                              <Star size={12} fill="currentColor" strokeWidth={0} />
                              {Number(rev.personalRating).toFixed(1)}
                              <small>/10</small>
                            </span>
                          )}
                        </div>

                        {/* Film Title & Meta */}
                        <div className="comm-review-film-head">
                          <h3
                            className="comm-film-title"
                            onClick={() =>
                              onOpenDetail({
                                _id: rev.mediaId,
                                title: rev.title,
                                originalTitle: rev.originalTitle,
                                type: rev.mediaType || 'movie',
                                year: rev.year,
                                director: rev.director,
                                genre: rev.genre || [],
                                imdbRating: rev.imdbRating,
                                personalRating: rev.personalRating,
                                posterUrl: rev.posterUrl,
                                summary: rev.summary,
                              })
                            }
                          >
                            {rev.title}
                            {rev.episodeLabel && (
                              <span className="comm-ep-tag mono">
                                {(() => {
                                  const m = String(rev.episodeLabel).match(/(\d+)\D+(\d+)/);
                                  return m ? `S${m[1]} B${m[2]}` : rev.episodeLabel;
                                })()}
                              </span>
                            )}
                            {!rev.episodeLabel && rev.mediaType === 'series' && (
                              <span className="comm-ep-tag mono">DİZİ</span>
                            )}
                          </h3>
                          <div className="comm-film-meta mono">
                            {rev.year && <span>{rev.year}</span>}
                            {rev.director && <span>{rev.director}</span>}
                            {Array.isArray(rev.genre) && rev.genre.length > 0 && (
                              <span>{rev.genre.slice(0, 2).join(' · ')}</span>
                            )}
                          </div>
                        </div>

                        {/* Editorial Blockquote with Spoiler Protection */}
                        <div
                          className={`comm-quote-wrap ${isBlurred ? 'is-spoiler' : ''}`}
                          onClick={() => isBlurred && toggleRevealSpoiler(rev.reviewKey)}
                          title={isBlurred ? 'Spoilerı görmek için tıkla' : undefined}
                        >
                          <blockquote className="cine-review-quote">“{rev.text}”</blockquote>
                          {isBlurred && (
                            <div className="spoiler-overlay-badge">
                              <EyeOff size={14} strokeWidth={1.5} />
                              <span>Spoiler gizlendi — görmek için tıkla</span>
                            </div>
                          )}
                        </div>

                        {/* Actions Footer */}
                        <div className="comm-review-actions">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <button
                              type="button"
                              className={`comm-like-btn ${rev.likedByMe ? 'is-liked' : ''}`}
                              onClick={() => handleToggleLike(rev)}
                            >
                              <Heart
                                size={14}
                                strokeWidth={1.75}
                                fill={rev.likedByMe ? 'currentColor' : 'none'}
                              />
                              <span className="mono">{rev.likesCount || 0}</span>
                            </button>

                            <button
                              type="button"
                              className={`comm-subtle-btn ${openRepliesKey === rev.reviewKey ? 'is-active' : ''}`}
                              onClick={() =>
                                setOpenRepliesKey((prev) =>
                                  prev === rev.reviewKey ? null : rev.reviewKey
                                )
                              }
                            >
                              <CornerDownRight size={13} strokeWidth={1.6} />
                              <span>
                                Yanıtla
                                {Array.isArray(rev.replies) && rev.replies.length > 0
                                  ? ` (${rev.replies.length})`
                                  : ''}
                              </span>
                            </button>
                          </div>

                          <div className="comm-actions-right">
                            {!isMine && rev.user?._id && (
                              <button
                                type="button"
                                className={`follow-toggle-btn compact ${
                                  followingSet.has(String(rev.user._id)) ? 'is-following' : ''
                                }`}
                                disabled={followBusyId === rev.user._id}
                                onClick={(e) => handleToggleFollow(rev.user._id, e)}
                              >
                                {followingSet.has(String(rev.user._id)) ? (
                                  <>
                                    <UserCheck size={12} /> Takip Ediliyor
                                  </>
                                ) : (
                                  <>
                                    <UserPlus size={12} /> Takip Et
                                  </>
                                )}
                              </button>
                            )}

                            {!isMine && onOpenChatWithUser && (
                              <button
                                type="button"
                                className="comm-subtle-btn"
                                onClick={() => onOpenChatWithUser(rev.user)}
                                title={`${rev.user?.username} ile sohbet et`}
                              >
                                <MessageSquare size={13} strokeWidth={1.5} /> Mesaj
                              </button>
                            )}

                            <button
                              type="button"
                              className={`cine-btn-subtle-add ${isSaved ? 'is-saved' : ''}`}
                              disabled={isSaved}
                              onClick={() =>
                                onAddToArchive({
                                  title: rev.title,
                                  originalTitle: rev.originalTitle,
                                  type: rev.mediaType || 'movie',
                                  year: rev.year,
                                  director: rev.director,
                                  genre: rev.genre || [],
                                  imdbRating: rev.imdbRating,
                                  posterUrl: rev.posterUrl,
                                  summary: rev.summary,
                                  note: `${rev.user?.username} incelemesinden eklendi`,
                                })
                              }
                            >
                              {isSaved ? (
                                <>
                                  <Check size={13} strokeWidth={2} /> Arşivinde
                                </>
                              ) : (
                                <>
                                  <Plus size={13} strokeWidth={2} /> Arşivime Ekle
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Indented Review Replies Thread */}
                        {((Array.isArray(rev.replies) && rev.replies.length > 0) ||
                          openRepliesKey === rev.reviewKey) && (
                          <div className="review-replies-thread">
                            {(rev.replies || []).map((rp, rIdx) => (
                              <div key={rp._id || rIdx} className="review-reply-item">
                                <UserAvatar user={rp.user} size="xs" />
                                <div className="review-reply-content">
                                  <div className="review-reply-head">
                                    <strong>{rp.user?.username || 'Üye'}</strong>
                                    <span className="mono">{formatDate(rp.createdAt)}</span>
                                  </div>
                                  <p>{rp.text}</p>
                                </div>
                              </div>
                            ))}

                            {openRepliesKey === rev.reviewKey && (
                              <form
                                className="review-reply-form"
                                onSubmit={(e) => handlePostReply(rev, e)}
                              >
                                <input
                                  type="text"
                                  className="discussion-input"
                                  placeholder="İncelemeye yanıt yaz..."
                                  value={replyDrafts[rev.reviewKey] || ''}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({
                                      ...prev,
                                      [rev.reviewKey]: e.target.value,
                                    }))
                                  }
                                  maxLength={500}
                                  autoFocus
                                />
                                <button
                                  type="submit"
                                  className="cine-btn cine-btn-primary"
                                  disabled={
                                    sendingReplyKey === rev.reviewKey ||
                                    !(replyDrafts[rev.reviewKey] || '').trim()
                                  }
                                >
                                  <Send size={13} />
                                </button>
                              </form>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>

        {/* RIGHT SIDEBAR (30%, stacks below on mobile) */}
        <aside className="community-sidebar">
          {/* 0. SİNEFİL BUL / KULLANICI EKLE */}
          <div className="comm-sidebar-card">
            <UserFinderPanel
              onOpenChatWithUser={onOpenChatWithUser}
              onFollowChanged={() => {
                if (mediaFilter === 'following') fetchFollowingFeed();
              }}
              showToast={showToast}
              title="Sinefil Bul / Kullanıcı Ekle"
              limit={6}
            />
          </div>

          {/* 1. HAFTANIN EN AKTİF ELEŞTİRMENLERİ */}
          <div className="comm-sidebar-card">
            <div className="sidebar-card-head">
              <Trophy size={15} strokeWidth={1.6} className="text-amber-400" />
              <h3>Haftanın En Aktif Eleştirmenleri</h3>
            </div>

            {reviewers.length === 0 ? (
              <p className="sidebar-empty-note">Henüz aktif eleştirmen bulunmuyor.</p>
            ) : (
              <div className="sidebar-leaderboard">
                {reviewers.slice(0, 6).map((rev, idx) => {
                  const isCurrentUser = user && rev.user._id === user._id;
                  const compat = !isCurrentUser ? compatMap[rev.user._id] : null;
                  const isExpanded = expandedCompatUserId === rev.user._id;

                  return (
                    <div key={rev.user._id} className="sidebar-leader-block">
                      <div
                        className={`sidebar-leader-row ${!isCurrentUser ? 'is-clickable' : ''}`}
                        onClick={() => {
                          if (!isCurrentUser) {
                            setExpandedCompatUserId((prev) =>
                              prev === rev.user._id ? null : rev.user._id
                            );
                          }
                        }}
                      >
                        <span className={`leader-rank mono ${idx < 3 ? 'is-top' : ''}`}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <UserAvatar user={rev.user} size="sm" />
                        <div className="leader-info">
                          <span className="leader-name">
                            {rev.user.username}
                            {isCurrentUser && <em className="discussion-you"> (Sen)</em>}
                          </span>
                          <span className="leader-stats mono">
                            {rev.reviewCount} inceleme · {rev.totalLikesReceived} beğeni
                          </span>
                          {/* Taste Compatibility (% Match) Badge & Thin Orange Bar */}
                          {!isCurrentUser && compat && compat.matchScore > 0 && (
                            <div className="compat-mini-wrap">
                              <div className="compat-mini-head mono">
                                <span>Zevk Uyumu</span>
                                <strong>%{compat.matchScore}</strong>
                              </div>
                              <div className="compat-mini-bar">
                                <div
                                  className="compat-mini-fill"
                                  style={{ width: `${compat.matchScore}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                        {!isCurrentUser && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <button
                              type="button"
                              className={`leader-follow-btn ${
                                followingSet.has(String(rev.user._id)) ? 'is-following' : ''
                              }`}
                              disabled={followBusyId === rev.user._id}
                              onClick={(e) => handleToggleFollow(rev.user._id, e)}
                              title={
                                followingSet.has(String(rev.user._id))
                                  ? 'Takipten çık'
                                  : 'Takip et'
                              }
                            >
                              {followingSet.has(String(rev.user._id)) ? (
                                <UserCheck size={13} strokeWidth={1.75} />
                              ) : (
                                <UserPlus size={13} strokeWidth={1.75} />
                              )}
                            </button>
                            {onOpenChatWithUser && (
                              <button
                                type="button"
                                className="leader-chat-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenChatWithUser(rev.user);
                                }}
                                title={`${rev.user.username} ile sohbet et`}
                              >
                                <MessageSquare size={13} strokeWidth={1.5} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Expanded Taste Compatibility & Shared Favorites Strip */}
                      {!isCurrentUser && isExpanded && compat && (
                        <div className="compat-expanded-box">
                          <div className="compat-exp-head mono">
                            <span>Zevk Uyumunuz: <strong>%{compat.matchScore}</strong></span>
                            <small>{compat.commonCount} ortak yapım</small>
                          </div>
                          {compat.sharedFavorites && compat.sharedFavorites.length > 0 ? (
                            <>
                              <span className="compat-shared-lbl mono">
                                ORTAK SEVDİĞİNİZ YAPIMLAR (7+)
                              </span>
                              <div className="compat-shared-posters">
                                {compat.sharedFavorites.map((sf) => (
                                  <div
                                    key={sf._id || sf.title}
                                    className="compat-shared-poster"
                                    onClick={() => onOpenDetail(sf)}
                                    title={`${sf.title} (Sen: ${sf.myRating}, ${rev.user.username}: ${sf.targetRating})`}
                                  >
                                    {sf.posterUrl ? (
                                      <img
                                        src={hiResPoster(sf.posterUrl, 'w342')}
                                        alt={sf.title}
                                        loading="lazy"
                                      />
                                    ) : (
                                      <div className="compat-shared-fallback">
                                        <Film size={12} />
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </>
                          ) : (
                            <p className="compat-no-shared">
                              {compat.commonCount === 0
                                ? 'Henüz ortak arşivlediğiniz yapım yok — tür zevkinize göre hesaplandı.'
                                : 'İkinizin de 7+ puan verdiği ortak yapım henüz bulunmuyor.'}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. POPÜLER TÜRLER / ETİKETLER */}
          <div className="comm-sidebar-card">
            <div className="sidebar-card-head">
              <Tag size={15} strokeWidth={1.6} className="text-amber-400" />
              <h3>Popüler Türler & Etiketler</h3>
            </div>

            <div className="sidebar-genre-tags">
              <button
                type="button"
                className={`sidebar-genre-chip ${selectedGenre === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedGenre('all')}
              >
                <span>Tümü</span>
                <span className="chip-cnt mono">{reviews.length}</span>
              </button>

              {popularGenres.map(([genreName, count]) => (
                <button
                  key={genreName}
                  type="button"
                  className={`sidebar-genre-chip ${selectedGenre === genreName ? 'active' : ''}`}
                  onClick={() =>
                    setSelectedGenre((prev) => (prev === genreName ? 'all' : genreName))
                  }
                >
                  <span>{genreName}</span>
                  <span className="chip-cnt mono">{count}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CommunityPage;
