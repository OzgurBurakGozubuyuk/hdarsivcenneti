import axios from 'axios';

// Create Axios client with base /api
const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject x-user-id from localStorage
apiClient.interceptors.request.use((config) => {
  try {
    const savedUser =
      localStorage.getItem('hdfilmcenneti_user') ||
      localStorage.getItem('cinelog_user');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      if (user && user._id) {
        config.headers['x-user-id'] = user._id;
      }
    }
  } catch (e) {
    console.error('Error reading user from localStorage', e);
  }
  return config;
});

// Authentication APIs
export const authAPI = {
  login: async (username, password) => {
    const res = await apiClient.post('/auth/login', { username, password });
    return res.data;
  },
  register: async (username, password) => {
    const res = await apiClient.post('/auth/register', { username, password });
    return res.data;
  },
  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },
  updateProfile: async (data) => {
    const res = await apiClient.put('/auth/profile', data);
    return res.data;
  },
  updateYearlyGoal: async (yearlyGoal) => {
    const res = await apiClient.patch('/auth/yearly-goal', { yearlyGoal });
    return res.data;
  },
  seedCommunity: async () => {
    const res = await apiClient.post('/auth/seed-community');
    return res.data;
  },
};

// Media Archive APIs
export const mediaAPI = {
  getAll: async (params = {}) => {
    const res = await apiClient.get('/media', { params });
    return res.data;
  },
  getStats: async () => {
    const res = await apiClient.get('/media/stats');
    return res.data;
  },
  getById: async (id) => {
    const res = await apiClient.get(`/media/${id}`);
    return res.data;
  },
  create: async (mediaData) => {
    const res = await apiClient.post('/media', mediaData);
    return res.data;
  },
  update: async (id, mediaData) => {
    const res = await apiClient.put(`/media/${id}`, mediaData);
    return res.data;
  },
  delete: async (id) => {
    const res = await apiClient.delete(`/media/${id}`);
    return res.data;
  },
  toggleFavorite: async (id) => {
    const res = await apiClient.patch(`/media/${id}/favorite`);
    return res.data;
  },
  seed: async () => {
    const res = await apiClient.post('/media/seed?force=true');
    return res.data;
  },
  // External Search (OMDB / TVMaze / etc.)
  searchExternal: async (query) => {
    const res = await apiClient.get('/media/external-search', { params: { title: query } });
    return res.data;
  },
  getExternalDetail: async (id) => {
    const res = await apiClient.get('/media/external-details', { params: { id } });
    return res.data;
  },
  enrich: async (params = {}) => {
    const res = await apiClient.get('/media/enrich', { params });
    return res.data;
  },
  discover: async (params = {}) => {
    const res = await apiClient.get('/media/discover', { params });
    return res.data;
  },
  getHero: async (mode = 'all') => {
    const res = await apiClient.get('/media/hero', { params: { mode } });
    return res.data;
  },
  getShowcase: async () => {
    const res = await apiClient.get('/media/showcase');
    return res.data;
  },
  getGenreStrip: async (genre = 'bilim-kurgu', mode = 'all') => {
    const res = await apiClient.get('/media/genre-strip', { params: { genre, mode } });
    return res.data;
  },
  getSimilar: async (params = {}) => {
    const res = await apiClient.get('/media/similar', { params });
    return res.data;
  },
  repairArtwork: async (brokenIds = []) => {
    const res = await apiClient.post('/media/repair-artwork', { brokenIds });
    return res.data;
  },
};

// Series Episodes APIs
export const episodeAPI = {
  fetchEpisodes: async (mediaId) => {
    const res = await apiClient.post(`/media/${mediaId}/fetch-episodes`);
    return res.data;
  },
  updateEpisode: async (mediaId, season, episode, data) => {
    const res = await apiClient.put(`/media/${mediaId}/episodes/${season}/${episode}`, data);
    return res.data;
  },
  setCurrentPosition: async (mediaId, season, episode) => {
    const res = await apiClient.patch(`/media/${mediaId}/current-position`, { season, episode });
    return res.data;
  },
  getSeriesEpisodes: async (params = {}) => {
    const res = await apiClient.get('/media/series-episodes', { params });
    return res.data;
  },
};

// Messaging & Recommendation APIs
export const messageAPI = {
  getUsers: async (search = '') => {
    const res = await apiClient.get('/messages/users', { params: { search } });
    return res.data;
  },
  getThread: async (otherUserId) => {
    const res = await apiClient.get(`/messages/thread/${otherUserId}`);
    return res.data;
  },
  sendMessage: async ({ recipientId, content, mediaRecommendation }) => {
    const res = await apiClient.post('/messages', {
      recipientId,
      content,
      mediaRecommendation,
    });
    return res.data;
  },
  getUnreadCount: async () => {
    const res = await apiClient.get('/messages/unread-count');
    return res.data;
  },
  addToArchive: async (mediaRecommendation) => {
    const res = await apiClient.post('/messages/recommendation/add-to-archive', {
      mediaRecommendation,
    });
    return res.data;
  },
};

// Community Reviews & Popular Reviewers APIs
export const communityAPI = {
  getReviews: async (params = {}) => {
    const res = await apiClient.get('/community/reviews', { params });
    return res.data;
  },
  toggleLike: async (reviewKey) => {
    const res = await apiClient.post('/community/like', { reviewKey });
    return res.data;
  },
  getReviewers: async () => {
    const res = await apiClient.get('/community/reviewers');
    return res.data;
  },
  getSpotlight: async () => {
    const res = await apiClient.get('/community/spotlight');
    return res.data;
  },
  getDiscussion: async () => {
    const res = await apiClient.get('/community/discussion');
    return res.data;
  },
  postDiscussionComment: async (content) => {
    const res = await apiClient.post('/community/discussion', { content });
    return res.data;
  },
  deleteDiscussionComment: async (id) => {
    const res = await apiClient.delete(`/community/discussion/${id}`);
    return res.data;
  },
  getTitleReviews: async (params = {}) => {
    const res = await apiClient.get('/community/title-reviews', { params });
    return res.data;
  },
  postTitleReview: async ({ mediaData, text, personalRating }) => {
    const res = await apiClient.post('/community/title-reviews', {
      mediaData,
      text,
      personalRating,
    });
    return res.data;
  },
};

// Custom User Collections APIs (/koleksiyonlar)
export const collectionAPI = {
  getAll: async () => {
    const res = await apiClient.get('/collections');
    return res.data;
  },
  create: async (data) => {
    const res = await apiClient.post('/collections', data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await apiClient.put(`/collections/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await apiClient.delete(`/collections/${id}`);
    return res.data;
  },
  addItem: async (collectionId, mediaId) => {
    const res = await apiClient.post(`/collections/${collectionId}/items`, { mediaId });
    return res.data;
  },
  removeItem: async (collectionId, mediaId) => {
    const res = await apiClient.delete(`/collections/${collectionId}/items/${mediaId}`);
    return res.data;
  },
};

// User Taste Compatibility, Follow & Social Feed APIs
export const userAPI = {
  getCompatibility: async (targetUserId) => {
    const res = await apiClient.get(`/users/${targetUserId}/compatibility`);
    return res.data;
  },
  toggleFollow: async (targetUserId) => {
    const res = await apiClient.post(`/users/${targetUserId}/follow`);
    return res.data;
  },
  getConnections: async (userId) => {
    const res = await apiClient.get(`/users/${userId}/connections`);
    return res.data;
  },
  getFollowingFeed: async () => {
    const res = await apiClient.get('/users/following-feed');
    return res.data;
  },
  searchUsers: async (q = '', limit = 12) => {
    const res = await apiClient.get('/users/search', { params: { q, limit } });
    return res.data;
  },
  recommendMedia: async ({ recipientId, media, note }) => {
    const res = await apiClient.post('/users/recommend', { recipientId, media, note });
    return res.data;
  },
};

// Review Replies API
export const reviewAPI = {
  addReply: async (mediaId, text) => {
    const res = await apiClient.post(`/reviews/${mediaId}/reply`, { text });
    return res.data;
  },
};

// Notifications Bell API
export const notificationAPI = {
  getAll: async () => {
    const res = await apiClient.get('/notifications');
    return res.data;
  },
  markRead: async (id) => {
    const res = await apiClient.patch(`/notifications/${id}/read`);
    return res.data;
  },
  markAllRead: async () => {
    const res = await apiClient.patch('/notifications/read-all');
    return res.data;
  },
};

export default apiClient;
