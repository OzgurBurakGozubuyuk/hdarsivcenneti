/**
 * CINELOG - Professional Archive Logic
 */

const state = {
  items: [],
  filters: {
    type: 'all',
    genre: 'all',
    status: 'all',
    favorite: false,
    search: '',
    sort: 'date_desc'
  },
  stats: null,
  isEditing: false,
  isExternalData: false,
  currentUser: null,
  isLoginMode: true
};

const DOM = {
  authOverlay: document.getElementById('authOverlay'),
  authTitle: document.getElementById('authTitle'),
  authUsername: document.getElementById('authUsername'),
  authPassword: document.getElementById('authPassword'),
  authSubmitBtn: document.getElementById('authSubmitBtn'),
  authSwitchText: document.getElementById('authSwitchText'),
  appContainer: document.getElementById('appContainer'),
  userProfileNav: document.getElementById('userProfileNav'),
  navUsername: document.getElementById('navUsername'),
  navAvatar: document.getElementById('navAvatar'),

  mediaGrid: document.getElementById('mediaGrid'),
  emptyState: document.getElementById('emptyState'),
  resultsCount: document.getElementById('resultsCount'),
  sectionTitle: document.getElementById('sectionTitle'),
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  genreSelect: document.getElementById('genreSelect'),
  statusSelect: document.getElementById('statusSelect'),
  sortSelect: document.getElementById('sortSelect'),
  filterTabs: document.querySelectorAll('.tab-btn'),

  statTotal: document.getElementById('statTotal'),
  statMovies: document.getElementById('statMovies'),
  statSeries: document.getElementById('statSeries'),
  statWatched: document.getElementById('statWatched'),
  statAvgRating: document.getElementById('statAvgRating'),

  mediaModal: document.getElementById('mediaModal'),
  autofillSection: document.getElementById('autofillSection'),
  openAddModalBtn: document.getElementById('openAddModalBtn'),
  emptyAddBtn: document.getElementById('emptyAddBtn'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  modalTitle: document.getElementById('modalTitle'),
  mediaForm: document.getElementById('mediaForm'),

  detailModal: document.getElementById('detailModal'),
  detailHeaderTitle: document.getElementById('detailHeaderTitle'),
  detailBody: document.getElementById('detailBody'),
  closeDetailModalBtn: document.getElementById('closeDetailModalBtn'),


  editMediaId: document.getElementById('editMediaId'),
  inputImdbId: document.getElementById('inputImdbId'),
  typeRadioMovie: document.getElementById('typeRadioMovie'),
  typeRadioSeries: document.getElementById('typeRadioSeries'),
  seriesFields: document.getElementById('seriesFields'),

  inputTitle: document.getElementById('inputTitle'),
  inputOriginalTitle: document.getElementById('inputOriginalTitle'),
  inputYear: document.getElementById('inputYear'),
  inputImdb: document.getElementById('inputImdb'),
  inputPersonalRating: document.getElementById('inputPersonalRating'),
  inputStatus: document.getElementById('inputStatus'),
  inputGenre: document.getElementById('inputGenre'),
  inputSeasons: document.getElementById('inputSeasons'),
  inputEpisodes: document.getElementById('inputEpisodes'),
  progressFields: document.getElementById('progressFields'),
  editEpisodeSection: document.getElementById('editEpisodeSection'),
  inputDirector: document.getElementById('inputDirector'),
  inputCast: document.getElementById('inputCast'),
  inputPoster: document.getElementById('inputPoster'),
  inputTrailer: document.getElementById('inputTrailer'),
  inputSummary: document.getElementById('inputSummary'),
  inputNotes: document.getElementById('inputNotes'),
  inputFavorite: document.getElementById('inputFavorite'),

  seedDataBtn: document.getElementById('seedDataBtn'),
  emptySeedBtn: document.getElementById('emptySeedBtn'),
  toastContainer: document.getElementById('toastContainer'),
  omdbSearchInput: document.getElementById('omdbSearchInput'),
  omdbSearchBtn: document.getElementById('omdbSearchBtn'),
  omdbResults: document.getElementById('omdbResults'),

  saveMediaBtn: document.getElementById('saveMediaBtn'),
  seriesEpisodesBtn: document.getElementById('seriesEpisodesBtn'),
  episodeTrackerModal: document.getElementById('episodeTrackerModal'),
  epTrackerTitle: document.getElementById('epTrackerTitle'),
  epTrackerSubtitle: document.getElementById('epTrackerSubtitle'),
  closeEpTrackerModalBtn: document.getElementById('closeEpTrackerModalBtn'),
  epTrackerBody: document.getElementById('epTrackerBody')
};

document.addEventListener('DOMContentLoaded', () => {
  initDropdowns();
  initEventListeners();
  checkAuth();
});

function initDropdowns() {
  // Populate Personal Rating Dropdown
  let ratingOptions = '<option value="0">Puan Verilmedi (0)</option>';
  for (let i = 1; i <= 10; i += 0.5) {
    ratingOptions += `<option value="${i}">${i}</option>`;
  }
  DOM.inputPersonalRating.innerHTML = ratingOptions;

}

function populateSeasonEpisodeDropdowns(maxSeasons = 20, maxEpisodes = 100) {
  // Keeping this function if needed for other places, but we don't populate old dropdowns.
}

// --- AUTH LOGIC ---
async function apiFetch(url, options = {}) {
  let userId = state.currentUser ? state.currentUser._id : '';
  if (!userId) {
    const saved = localStorage.getItem('cinelog_user');
    if (saved) {
      try {
        const u = JSON.parse(saved);
        userId = u._id || '';
        if (userId && !state.currentUser) state.currentUser = u;
      } catch (e) { }
    }
  }
  const headers = { ...options.headers, 'x-user-id': userId };
  return fetch(url, { ...options, headers });
}

function checkAuth() {
  const saved = localStorage.getItem('cinelog_user');
  if (saved) {
    state.currentUser = JSON.parse(saved);
    DOM.authOverlay.style.display = 'none';
    DOM.appContainer.style.display = 'block';
    DOM.userProfileNav.style.display = 'flex';
    DOM.navUsername.textContent = state.currentUser.username;
    DOM.navAvatar.src = state.currentUser.avatarUrl || 'https://ui-avatars.com/api/?name=User';
    fetchStats();
    fetchMedia();
  } else {
    DOM.authOverlay.style.display = 'flex';
    DOM.appContainer.style.display = 'none';
  }
}

function toggleAuthMode() {
  state.isLoginMode = !state.isLoginMode;
  DOM.authTitle.textContent = state.isLoginMode ? 'Giriş Yap' : 'Kayıt Ol';
  DOM.authSubmitBtn.textContent = state.isLoginMode ? 'Giriş Yap' : 'Kayıt Ol';
  DOM.authSwitchText.textContent = state.isLoginMode ? 'Hesabın yok mu? Kayıt Ol' : 'Zaten hesabın var mı? Giriş Yap';
}

async function handleAuth() {
  const username = DOM.authUsername.value.trim();
  const password = DOM.authPassword.value.trim();

  if (!username || !password) {
    showToast('Kullanıcı adı ve şifre zorunludur.', 'error');
    return;
  }

  const endpoint = state.isLoginMode ? '/api/auth/login' : '/api/auth/register';
  DOM.authSubmitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> İşleniyor...';
  DOM.authSubmitBtn.disabled = true;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    DOM.authSubmitBtn.disabled = false;
    DOM.authSubmitBtn.textContent = state.isLoginMode ? 'Giriş Yap' : 'Kayıt Ol';

    if (data.success) {
      localStorage.setItem('cinelog_user', JSON.stringify(data.user));
      showToast('Hoş geldiniz, ' + data.user.username + '!', 'success');
      DOM.authUsername.value = '';
      DOM.authPassword.value = '';
      checkAuth();
    } else {
      showToast(data.message, 'error');
    }
  } catch (err) {
    DOM.authSubmitBtn.disabled = false;
    DOM.authSubmitBtn.textContent = state.isLoginMode ? 'Giriş Yap' : 'Kayıt Ol';
    showToast('Sunucu hatası.', 'error');
  }
}

function logout() {
  localStorage.removeItem('cinelog_user');
  state.currentUser = null;
  state.items = [];
  checkAuth();
  showToast('Çıkış yapıldı.', 'info');
}

function initEventListeners() {
  let searchTimeout;
  DOM.searchInput.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    DOM.clearSearchBtn.style.display = val ? 'block' : 'none';
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      state.filters.search = val;
      fetchMedia();
    }, 300);
  });

  DOM.clearSearchBtn.addEventListener('click', () => {
    DOM.searchInput.value = '';
    DOM.clearSearchBtn.style.display = 'none';
    state.filters.search = '';
    fetchMedia();
  });

  DOM.filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      DOM.filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      if (tab.dataset.type) {
        state.filters.type = tab.dataset.type;
        state.filters.favorite = false;
        state.filters.status = 'all';
      } else if (tab.dataset.filter === 'favorites') {
        state.filters.type = 'all';
        state.filters.favorite = true;
        state.filters.status = 'all';
      } else if (tab.dataset.status) {
        state.filters.type = 'all';
        state.filters.favorite = false;
        state.filters.status = tab.dataset.status;
      }

      DOM.statusSelect.value = state.filters.status;
      fetchMedia();
    });
  });

  DOM.genreSelect.addEventListener('change', (e) => {
    state.filters.genre = e.target.value;
    fetchMedia();
  });

  DOM.statusSelect.addEventListener('change', (e) => {
    state.filters.status = e.target.value;
    fetchMedia();
  });

  DOM.sortSelect.addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    fetchMedia();
  });

  DOM.openAddModalBtn.addEventListener('click', () => openMediaModal());
  DOM.emptyAddBtn.addEventListener('click', () => openMediaModal());
  DOM.closeModalBtn.addEventListener('click', () => closeMediaModal());
  DOM.cancelModalBtn.addEventListener('click', () => closeMediaModal());
  DOM.closeDetailModalBtn.addEventListener('click', () => closeDetailModal());
  if (DOM.closeEpTrackerModalBtn) {
    DOM.closeEpTrackerModalBtn.addEventListener('click', () => closeEpisodeTrackerModal());
  }

  if (DOM.seriesEpisodesBtn) {
    DOM.seriesEpisodesBtn.addEventListener('click', () => {
      const id = DOM.editMediaId.value;
      if (id) {
        closeMediaModal();
        openEpisodeTrackerModal(id);
      } else {
        DOM.mediaForm.requestSubmit();
      }
    });
  }

  DOM.inputStatus.addEventListener('change', updateSeriesEpisodesBtnVisibility);

  window.addEventListener('click', (e) => {
    if (e.target === DOM.mediaModal) closeMediaModal();
    if (e.target === DOM.detailModal) closeDetailModal();
    if (e.target === DOM.episodeTrackerModal) closeEpisodeTrackerModal();
  });

  DOM.typeRadioMovie.addEventListener('click', () => {
    setFormType('movie');
    updateSeriesEpisodesBtnVisibility();
  });
  DOM.typeRadioSeries.addEventListener('click', () => {
    setFormType('series');
    updateSeriesEpisodesBtnVisibility();
  });

  DOM.mediaForm.addEventListener('submit', handleFormSubmit);

  DOM.omdbSearchBtn.addEventListener('click', handleOmdbSearch);
  DOM.omdbSearchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleOmdbSearch();
    }
  });

  DOM.seedDataBtn.addEventListener('click', handleSeedData);
  DOM.emptySeedBtn.addEventListener('click', handleSeedData);
}

async function fetchMedia() {
  try {
    const params = new URLSearchParams();
    if (state.filters.type !== 'all') params.append('type', state.filters.type);
    if (state.filters.genre !== 'all') params.append('genre', state.filters.genre);
    if (state.filters.status !== 'all') params.append('status', state.filters.status);
    if (state.filters.favorite) params.append('favorite', 'true');
    if (state.filters.search) params.append('search', state.filters.search);
    if (state.filters.sort) params.append('sort', state.filters.sort);

    const res = await apiFetch(`/api/media?${params.toString()}`);
    const data = await res.json();

    if (data.success) {
      state.items = data.data;
      renderMediaGrid();
      updateResultsCount();
    } else {
      showToast(data.message || 'Error fetching data', 'error');
    }
  } catch (error) {
    showToast('Connection error', 'error');
  }
}

async function fetchStats() {
  try {
    const res = await apiFetch('/api/media/stats');
    const data = await res.json();

    if (data.success) {
      state.stats = data.stats;
      DOM.statTotal.textContent = data.stats.total;
      DOM.statMovies.textContent = data.stats.moviesCount;
      DOM.statSeries.textContent = data.stats.seriesCount;
      DOM.statWatched.textContent = data.stats.watchedCount;
      DOM.statAvgRating.textContent = data.stats.avgPersonalRating ? data.stats.avgPersonalRating.toFixed(1) : '0.0';

      populateGenreDropdown(data.stats.genres || []);
    }
  } catch (error) { }
}

function populateGenreDropdown(genres) {
  const currentVal = DOM.genreSelect.value;
  DOM.genreSelect.innerHTML = '<option value="all">Tüm Türler</option>';

  const uniqueGenres = [...new Set(genres)].filter(Boolean).sort();
  uniqueGenres.forEach(genre => {
    const opt = document.createElement('option');
    opt.value = genre;
    opt.textContent = genre;
    if (genre === currentVal) opt.selected = true;
    DOM.genreSelect.appendChild(opt);
  });
}

function renderMediaGrid() {
  if (state.items.length === 0) {
    DOM.mediaGrid.innerHTML = '';
    DOM.emptyState.style.display = 'block';
    return;
  }

  DOM.emptyState.style.display = 'none';

  DOM.mediaGrid.innerHTML = state.items.map(item => {
    const isMovie = item.type === 'movie';
    const typeLabel = isMovie ? 'Film' : 'Series';
    const favClass = item.favorite ? 'is-favorite' : '';
    let statusText = getStatusLabel(item.status);
    if (!isMovie && item.status === 'watching') {
      statusText += ` (S${item.currentSeason}:B${item.currentEpisode})`;
    }
    const statusClass = `status-${item.status}`;

    const posterHtml = item.posterUrl
      ? `<img src="${escapeHtml(item.posterUrl)}" alt="${escapeHtml(item.title)}" class="card-poster-img" onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\\'poster-placeholder\\'><i class=\\'fa-solid fa-clapperboard\\'></i><p>${escapeHtml(item.title)}</p></div>';">`
      : `<div class="poster-placeholder"><i class="fa-solid fa-image"></i><p>${escapeHtml(item.title)}</p></div>`;

    const genrePills = (item.genre || []).slice(0, 3).map(g => `<span class="genre-pill">${escapeHtml(g)}</span>`).join('');

    return `
      <div class="media-card" data-id="${item._id}">
        <div class="card-poster-wrap">
          ${posterHtml}
          <span class="card-type-badge">${typeLabel}</span>
          <button class="card-fav-btn ${favClass}" onclick="toggleFavorite('${item._id}', event)" title="Favorite">
            <i class="fa-solid fa-heart"></i>
          </button>
          
          <div class="card-overlay-bottom">
            ${item.imdbRating ? `<span class="card-rating-tag rating-imdb" style="color:#f5c518; font-weight:800; border-color:#f5c518;"><i class="fa-brands fa-imdb" style="font-size:1.1rem; margin-right:2px;"></i> ${item.imdbRating.toFixed(1)}</span>` : ''}
            ${item.personalRating ? `<span class="card-rating-tag rating-user" style="color:var(--success-color); border-color:var(--success-color);"><i class="fa-solid fa-user-check"></i> Sen ${item.personalRating.toFixed(1)}</span>` : ''}
          </div>
        </div>

        <div class="card-content">
          <div class="card-header-info">
            <span class="card-year">${item.year || ''}</span>
            <span class="card-status-badge ${statusClass}">${statusText}</span>
          </div>

          <h3 class="card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>
          
          <div class="card-genres">
            ${genrePills}
          </div>

          <div class="card-actions">
            ${!isMovie ? `
              <button class="card-btn-episodes" onclick="openEpisodeTrackerModal('${item._id}')" title="Bölüm & Sezon Takibi">
                <i class="fa-solid fa-list-ol"></i> S${item.currentSeason || 1}:B${item.currentEpisode || 1}
              </button>
            ` : ''}
            <button class="card-btn-view" onclick="openDetailModal('${item._id}')">Detaylar</button>
            <button class="card-icon-btn" onclick="openEditModal('${item._id}', event)" title="Düzenle">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="card-icon-btn btn-delete" onclick="deleteMedia('${item._id}', '${escapeJsString(item.title)}')" title="Sil">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function updateResultsCount() {
  const count = state.items.length;
  DOM.resultsCount.textContent = `${count} öğe bulundu`;

  if (state.filters.favorite) {
    DOM.sectionTitle.textContent = 'Favorilerim';
  } else if (state.filters.type === 'movie') {
    DOM.sectionTitle.textContent = 'Filmler';
  } else if (state.filters.type === 'series') {
    DOM.sectionTitle.textContent = 'Diziler';
  } else if (state.filters.status === 'plan_to_watch') {
    DOM.sectionTitle.textContent = 'İzlenecekler';
  } else {
    DOM.sectionTitle.textContent = 'Tüm Arşiv';
  }
}

function getStatusLabel(status) {
  switch (status) {
    case 'watched': return 'İzlendi';
    case 'watching': return 'İzleniyor';
    case 'plan_to_watch': return 'İzlenecek';
    case 'dropped': return 'Bırakıldı';
    default: return 'İzlenecek';
  }
}

function updateSeriesEpisodesBtnVisibility() {
  const isSeries = DOM.typeRadioSeries && DOM.typeRadioSeries.querySelector('input') && DOM.typeRadioSeries.querySelector('input').checked;
  const isWatching = DOM.inputStatus && DOM.inputStatus.value === 'watching';
  if (DOM.seriesEpisodesBtn) {
    if (isSeries && isWatching) {
      DOM.seriesEpisodesBtn.style.display = 'inline-flex';
      if (DOM.saveMediaBtn) DOM.saveMediaBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Kaydet & Bölümleri Aç';
    } else {
      DOM.seriesEpisodesBtn.style.display = 'none';
      if (DOM.saveMediaBtn) DOM.saveMediaBtn.innerHTML = 'Kaydet';
    }
  }
}

function setFormType(type) {
  if (type === 'movie') {
    DOM.typeRadioMovie.classList.add('active');
    DOM.typeRadioMovie.querySelector('input').checked = true;
    DOM.typeRadioSeries.classList.remove('active');
    DOM.seriesFields.style.display = 'none';
    DOM.progressFields.style.display = 'none';
  } else {
    DOM.typeRadioSeries.classList.add('active');
    DOM.typeRadioSeries.querySelector('input').checked = true;
    DOM.typeRadioMovie.classList.remove('active');
    DOM.seriesFields.style.display = 'grid';
    DOM.progressFields.style.display = 'grid';
  }
  updateSeriesEpisodesBtnVisibility();
}

function setExternalFieldsLock(isLocked) {
  state.isExternalData = isLocked;
  const fields = [
    DOM.inputTitle, DOM.inputOriginalTitle, DOM.inputYear, DOM.inputImdb,
    DOM.inputGenre, DOM.inputSeasons, DOM.inputEpisodes, DOM.inputDirector,
    DOM.inputCast, DOM.inputPoster, DOM.inputSummary, DOM.inputTrailer
  ];

  fields.forEach(field => {
    if (field) {
      if (isLocked) {
        field.setAttribute('readonly', 'true');
        field.classList.add('locked-field');
      } else {
        field.removeAttribute('readonly');
        field.classList.remove('locked-field');
      }
    }
  });

  if (DOM.typeRadioMovie) {
    DOM.typeRadioMovie.style.pointerEvents = isLocked ? 'none' : 'auto';
    DOM.typeRadioMovie.style.opacity = isLocked ? '0.6' : '1';
    DOM.typeRadioMovie.style.cursor = isLocked ? 'not-allowed' : 'pointer';
  }
  if (DOM.typeRadioSeries) {
    DOM.typeRadioSeries.style.pointerEvents = isLocked ? 'none' : 'auto';
    DOM.typeRadioSeries.style.opacity = isLocked ? '0.6' : '1';
    DOM.typeRadioSeries.style.cursor = isLocked ? 'not-allowed' : 'pointer';
  }

  const divider = document.getElementById('officialDataDivider');
  if (divider) {
    if (isLocked) {
      divider.innerHTML = 'Resmi İçerik Bilgileri <span style="font-size:0.75rem; font-weight:600; color:var(--accent-color); margin-left:8px;"><i class="fa-solid fa-lock"></i> API Verisi (Değiştirilemez)</span>';
    } else {
      divider.innerHTML = 'Resmi İçerik Bilgileri';
    }
  }
}

function openMediaModal(item = null) {
  state.isEditing = !!item;
  DOM.mediaForm.reset();

  DOM.omdbResults.innerHTML = '';
  DOM.omdbSearchInput.value = '';

  if (DOM.autofillSection) {
    DOM.autofillSection.style.display = item ? 'none' : 'block';
  }

  if (item) {
    DOM.modalTitle.textContent = 'İçeriği Düzenle';
    DOM.editMediaId.value = item._id;
    DOM.inputImdbId.value = item.imdbId || '';
    setFormType(item.type || 'movie');
    DOM.inputTitle.value = item.title || '';
    DOM.inputOriginalTitle.value = item.originalTitle || '';
    DOM.inputYear.value = item.year || '';
    DOM.inputImdb.value = item.imdbRating !== undefined ? item.imdbRating : '';
    DOM.inputPersonalRating.value = item.personalRating !== undefined ? item.personalRating : '';
    DOM.inputStatus.value = item.status || 'plan_to_watch';
    DOM.inputGenre.value = Array.isArray(item.genre) ? item.genre.join(', ') : (item.genre || '');
    DOM.inputSeasons.value = item.seasons || 1;
    DOM.inputEpisodes.value = item.episodes || 1;

    if (item.type === 'series') {
      populateSeasonEpisodeDropdowns(item.seasons || 20, item.episodes > 1 ? item.episodes : 100);
    }

    DOM.inputDirector.value = item.director || '';
    DOM.inputCast.value = Array.isArray(item.cast) ? item.cast.join(', ') : (item.cast || '');
    DOM.inputPoster.value = item.posterUrl || '';
    DOM.inputTrailer.value = item.trailerUrl || '';
    DOM.inputSummary.value = item.summary || '';
    DOM.inputNotes.value = item.personalNotes || '';
    DOM.inputFavorite.checked = !!item.favorite;

    if (DOM.editEpisodeSection) {
      DOM.editEpisodeSection.style.display = 'none';
      DOM.editEpisodeSection.innerHTML = '';
    }

    const isExternal = Boolean(item.isExternalData || item.imdbId);
    setExternalFieldsLock(isExternal);
  } else {
    DOM.modalTitle.textContent = 'Yeni Ekle';
    DOM.editMediaId.value = '';
    DOM.inputImdbId.value = '';

    if (DOM.editEpisodeSection) {
      DOM.editEpisodeSection.style.display = 'none';
      DOM.editEpisodeSection.innerHTML = '';
    }

    setFormType('movie');
    DOM.inputStatus.value = 'plan_to_watch';
    DOM.inputPersonalRating.value = '0';
    DOM.inputFavorite.checked = false;

    setExternalFieldsLock(false);
  }

  updateSeriesEpisodesBtnVisibility();
  DOM.mediaModal.classList.add('active');
}

function closeMediaModal() {
  DOM.mediaModal.classList.remove('active');
}

async function openEditModal(id, event) {
  if (event) event.stopPropagation();
  try {
    let item = state.items.find(i => String(i._id) === String(id));
    if (!item) {
      const res = await apiFetch(`/api/media/${id}`);
      const data = await res.json();
      if (data.success && data.data) {
        item = data.data;
      }
    }
    if (item) {
      openMediaModal(item);
    } else {
      showToast('Kayıt bulunamadı', 'error');
    }
  } catch (e) {
    console.error('Kayıt açılırken hata:', e);
    showToast('Kayıt yüklenirken hata oluştu', 'error');
  }
}

async function handleFormSubmit(e) {
  e.preventDefault();

  const title = DOM.inputTitle.value.trim();
  if (!title) {
    showToast('Lütfen başlık girin', 'error');
    return;
  }

  const type = DOM.typeRadioSeries.querySelector('input').checked ? 'series' : 'movie';
  const formData = {
    title,
    originalTitle: DOM.inputOriginalTitle.value.trim(),
    type,
    year: DOM.inputYear.value ? Number(DOM.inputYear.value) : undefined,
    imdbRating: DOM.inputImdb.value ? Number(DOM.inputImdb.value) : 0,
    personalRating: DOM.inputPersonalRating.value ? Number(DOM.inputPersonalRating.value) : 0,
    status: DOM.inputStatus.value,
    genre: DOM.inputGenre.value,
    seasons: DOM.inputSeasons.value ? Number(DOM.inputSeasons.value) : 1,
    episodes: DOM.inputEpisodes.value ? Number(DOM.inputEpisodes.value) : 1,
    imdbId: DOM.inputImdbId.value.trim(),
    director: DOM.inputDirector.value.trim(),
    cast: DOM.inputCast.value,
    posterUrl: DOM.inputPoster.value.trim(),
    trailerUrl: DOM.inputTrailer.value.trim(),
    summary: DOM.inputSummary.value.trim(),
    personalNotes: DOM.inputNotes.value.trim(),
    favorite: DOM.inputFavorite.checked,
    isExternalData: state.isExternalData
  };

  const id = DOM.editMediaId.value;
  const isUpdate = !!id;
  const url = isUpdate ? `/api/media/${id}` : '/api/media';
  const method = isUpdate ? 'PUT' : 'POST';

  try {
    const res = await apiFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    const data = await res.json();

    if (data.success) {
      showToast(isUpdate ? 'Kayıt güncellendi' : 'Kayıt eklendi', 'success');
      closeMediaModal();
      await fetchStats();
      await fetchMedia();

      if (type === 'series' && formData.status === 'watching') {
        const savedId = (data.data && data.data._id) ? data.data._id : id;
        if (savedId) {
          setTimeout(() => {
            openEpisodeTrackerModal(savedId);
          }, 350);
        }
      }
    } else {
      showToast(data.message || 'Error saving', 'error');
    }
  } catch (error) {
    showToast('Server error', 'error');
  }
}

async function toggleFavorite(id, event) {
  if (event) event.stopPropagation();
  try {
    const res = await apiFetch(`/api/media/${id}/favorite`, { method: 'PATCH' });
    const data = await res.json();

    if (data.success) {
      const item = state.items.find(i => i._id === id);
      if (item) item.favorite = data.favorite;
      renderMediaGrid();
      fetchStats();
    }
  } catch (error) { }
}

async function deleteMedia(id, title) {
  if (!confirm(`"${title}" silinecek. Emin misiniz?`)) {
    return;
  }

  try {
    const res = await apiFetch(`/api/media/${id}`, { method: 'DELETE' });
    const data = await res.json();

    if (data.success) {
      showToast('Kayıt silindi', 'success');
      fetchStats();
      fetchMedia();
    } else {
      showToast(data.message || 'Error deleting', 'error');
    }
  } catch (error) {
    showToast('Error deleting', 'error');
  }
}

async function openDetailModal(id) {
  const item = state.items.find(i => i._id === id);
  if (!item) return;

  const isMovie = item.type === 'movie';
  DOM.detailHeaderTitle.textContent = item.title;

  let trailerEmbedHtml = '';
  if (item.trailerUrl) {
    const youtubeId = extractYouTubeId(item.trailerUrl);
    if (youtubeId) {
      trailerEmbedHtml = `
        <div class="detail-trailer-container">
          <iframe src="https://www.youtube.com/embed/${youtubeId}" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>
        </div>
      `;
    }
  }

  const posterSrc = item.posterUrl || '';

  DOM.detailBody.innerHTML = `
    <div class="detail-grid">
      <div class="detail-poster-col">
        ${posterSrc ? `<img src="${escapeHtml(posterSrc)}" alt="${escapeHtml(item.title)}" class="detail-poster-img" onerror="this.style.display='none';">` : '<div class="poster-placeholder" style="border:1px solid #333; aspect-ratio: 2/3;"><i class="fa-solid fa-image"></i></div>'}
      </div>

      <div class="detail-info-main">
        <h2 class="detail-main-title">${escapeHtml(item.title)}</h2>
        ${item.originalTitle ? `<p class="detail-original-title">${escapeHtml(item.originalTitle)}</p>` : ''}

        <div class="detail-meta-row">
          ${item.year ? `<span class="detail-score-pill">${item.year}</span>` : ''}
          <span class="detail-score-pill">${isMovie ? 'Film' : 'Series'}</span>
          <span class="detail-score-pill status-${item.status}" style="font-weight:700;">${getStatusLabel(item.status)}</span>
          ${item.imdbRating ? `<span class="detail-score-pill"><i class="fa-solid fa-star"></i> IMDb ${item.imdbRating.toFixed(1)}</span>` : ''}
          ${item.personalRating ? `<span class="detail-score-pill"><i class="fa-solid fa-star" style="color:var(--accent-color)"></i> You ${item.personalRating.toFixed(1)}</span>` : ''}
          ${!isMovie ? `<span class="detail-score-pill"><i class="fa-solid fa-tv"></i> ${item.seasons || 1}S • ${item.episodes || 1}E</span>` : ''}
          ${!isMovie && item.status === 'watching' ? `<span class="detail-score-pill" style="border-color:var(--info-color); color:var(--info-color);"><i class="fa-solid fa-eye"></i> Kaldığın Yer: S${item.currentSeason}:B${item.currentEpisode}</span>` : ''}
          ${item.isExternalData ? `<span class="detail-score-pill" style="border-color: var(--success-color); color: var(--success-color);"><i class="fa-solid fa-circle-check"></i> IMDb Onaylı</span>` : ''}
        </div>

        <div style="margin-bottom: 24px; display:flex; gap:6px; flex-wrap:wrap;">
          ${(item.genre || []).map(g => `<span class="genre-pill" style="font-size: 0.75rem; padding: 4px 10px;">${escapeHtml(g)}</span>`).join('')}
        </div>

        <div style="display:flex; gap:32px; flex-wrap:wrap;">
          ${item.director ? `
            <div class="detail-info-block">
              <strong>Yönetmen</strong>
              <span>${escapeHtml(item.director)}</span>
            </div>
          ` : ''}

          ${item.cast && item.cast.length > 0 ? `
            <div class="detail-info-block">
              <strong>Oyuncular</strong>
              <span>${escapeHtml(item.cast.join(', '))}</span>
            </div>
          ` : ''}
        </div>

        <div class="detail-summary">
          ${escapeHtml(item.summary || 'Açıklama bulunmuyor.')}
        </div>

        ${item.personalNotes ? `
          <div class="detail-notes-box">
            <h4>Kişisel Notlar</h4>
            <p>${escapeHtml(item.personalNotes)}</p>
          </div>
        ` : ''}

        <div style="margin-top: 20px; display:flex; gap:10px; flex-wrap:wrap;">
          ${!isMovie ? `
            <button type="button" class="btn btn-primary" onclick="closeDetailModal(); openEpisodeTrackerModal('${item._id}')" style="display:inline-flex; align-items:center; gap:8px; font-weight:600;">
              <i class="fa-solid fa-list-check"></i> Bölümleri & Sezonları Aç (Kaldığın Yer: S${item.currentSeason || 1}:B${item.currentEpisode || 1})
            </button>
          ` : ''}
          <button type="button" class="btn btn-secondary" onclick="closeDetailModal(); openEditModal('${item._id}')" style="display:inline-flex; align-items:center; gap:8px; font-weight:600;">
            <i class="fa-solid fa-pen"></i> Düzenle
          </button>
        </div>
      </div>
    </div>

    ${trailerEmbedHtml}
  `;

  DOM.detailModal.classList.add('active');
}

function closeDetailModal() {
  DOM.detailModal.classList.remove('active');
  DOM.detailBody.innerHTML = '';
}

async function handleSeedData() {
  try {
    DOM.seedDataBtn.disabled = true;
    DOM.seedDataBtn.innerHTML = 'Yükleniyor...';

    const res = await apiFetch('/api/media/seed', { method: 'POST' });
    const data = await res.json();

    if (data.success) {
      showToast(data.message, 'success');
      fetchStats();
      fetchMedia();
    } else {
      showToast(data.message || 'Error seeding data', 'error');
    }
  } catch (error) {
    showToast('Server error', 'error');
  } finally {
    DOM.seedDataBtn.disabled = false;
    DOM.seedDataBtn.innerHTML = '<i class="fa-solid fa-database"></i> Örnek Veri';
  }
}

async function handleOmdbSearch() {
  const query = DOM.omdbSearchInput.value.trim();
  if (!query) {
    showToast('Lütfen aramak için bir Film veya Dizi adı girin', 'error');
    return;
  }

  DOM.omdbSearchBtn.disabled = true;
  DOM.omdbSearchBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Aranıyor...';
  DOM.omdbResults.innerHTML = '';

  try {
    const res = await apiFetch(`/api/media/external-search?title=${encodeURIComponent(query)}`);
    const data = await res.json().catch(() => null);

    if (data && data.success && Array.isArray(data.data) && data.data.length > 0) {
      DOM.omdbResults.innerHTML = data.data.map(item => `
        <div class="autofill-result-item" onclick="selectOmdbResult('${item.imdbId}')">
          <img src="${item.posterUrl || 'https://via.placeholder.com/40x60?text=Yok'}" alt="${escapeHtml(item.title)}" class="autofill-result-poster" onerror="this.src='https://via.placeholder.com/40x60?text=Yok'">
          <div class="autofill-result-info">
            <span class="autofill-result-title">${escapeHtml(item.title)}</span>
            <span class="autofill-result-meta">${item.year || ''} • ${item.type === 'series' ? 'Dizi' : 'Film'}</span>
          </div>
        </div>
      `).join('');
    } else {
      const msg = (data && data.message) ? data.message : 'Sonuç bulunamadı. Lütfen adı kontrol edin.';
      DOM.omdbResults.innerHTML = `<p class="autofill-help">${escapeHtml(msg)}</p>`;
      showToast(msg, 'error');
    }
  } catch (err) {
    console.error('External search error:', err);
    const isConnErr = err.message && (err.message.includes('fetch') || err.message.includes('network') || err.message.includes('Failed'));
    const friendlyMsg = isConnErr
      ? 'Sunucuya ulaşılamadı. Lütfen sunucunun (npm run dev) çalıştığından emin olun.'
      : 'Arama sırasında bir hata oluştu: ' + (err.message || 'Bilinmeyen hata');
    DOM.omdbResults.innerHTML = `<p class="autofill-help" style="color:var(--danger-color)">${escapeHtml(friendlyMsg)}</p>`;
    showToast(friendlyMsg, 'error');
  } finally {
    DOM.omdbSearchBtn.disabled = false;
    DOM.omdbSearchBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> Ara';
  }
}

async function selectOmdbResult(imdbId) {
  DOM.omdbResults.innerHTML = '<p class="autofill-help"><i class="fa-solid fa-spinner fa-spin"></i> Detaylar getiriliyor...</p>';

  try {
    const res = await apiFetch(`/api/media/external-details?id=${encodeURIComponent(imdbId)}`);
    const data = await res.json().catch(() => null);

    if (data && data.success && data.data) {
      const item = data.data;

      DOM.inputImdbId.value = imdbId;

      setFormType(item.type);
      DOM.inputTitle.value = item.title || '';
      DOM.inputOriginalTitle.value = item.originalTitle || '';
      DOM.inputYear.value = item.year || '';
      DOM.inputDirector.value = item.director || '';
      DOM.inputCast.value = (item.cast || []).join(', ');
      DOM.inputPoster.value = item.posterUrl || '';
      DOM.inputSummary.value = item.summary || '';
      DOM.inputImdb.value = item.imdbRating || '';
      DOM.inputGenre.value = (item.genre || []).join(', ');

      if (item.type === 'series') {
        DOM.inputSeasons.value = item.seasons || 1;
        DOM.inputEpisodes.value = item.episodes || 1;
        populateSeasonEpisodeDropdowns(item.seasons || 20, item.episodes > 1 ? item.episodes : 100);
      }

      DOM.omdbResults.innerHTML = '';
      DOM.omdbSearchInput.value = '';

      setExternalFieldsLock(true);

      showToast('Bilgiler forma aktarıldı!', 'success');
    } else {
      const msg = (data && data.message) ? data.message : 'Detaylar alınamadı.';
      DOM.omdbResults.innerHTML = `<p class="autofill-help">${escapeHtml(msg)}</p>`;
      showToast(msg, 'error');
    }
  } catch (err) {
    console.error('Select result error:', err);
    DOM.omdbResults.innerHTML = '<p class="autofill-help" style="color:var(--danger-color)">Detaylar alınırken hata oluştu.</p>';
    showToast('Detaylar alınırken hata oluştu', 'error');
  }
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  let icon = 'fa-info-circle';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'error') icon = 'fa-circle-exclamation';

  toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${escapeHtml(message)}</span>`;
  DOM.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 200);
  }, 4000);
}

function extractYouTubeId(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeJsString(str) {
  if (!str) return '';
  return String(str).replace(/'/g, "\\'").replace(/"/g, '\\"');
}

// ==========================================
// EPISODE & SEASON TRACKING
// ==========================================
let currentTrackerMediaId = null;
let currentTrackerSeason = 1;

async function openEpisodeTrackerModal(dbId, targetSeason = null) {
  currentTrackerMediaId = dbId;
  let item = state.items.find(i => i._id === dbId);
  if (!item) {
    try {
      const res = await apiFetch(`/api/media/${dbId}`);
      const data = await res.json();
      if (data.success) item = data.data;
    } catch (e) { }
  }
  if (!item) return;

  DOM.epTrackerTitle.textContent = `${item.title} - Sezon & Bölüm Takibi`;
  updateTrackerSubtitle(item);

  if (targetSeason) {
    currentTrackerSeason = Number(targetSeason);
  } else {
    currentTrackerSeason = item.currentSeason || 1;
  }

  DOM.episodeTrackerModal.classList.add('active');
  await renderEpisodeTracker(item, currentTrackerSeason);
}

function updateTrackerSubtitle(item) {
  const currentEpInfo = item.currentEpisode
    ? `Kaldığın Yer: Sezon ${item.currentSeason || 1}, Bölüm ${item.currentEpisode}`
    : 'Henüz başlanmadı veya işaretlenmedi';
  DOM.epTrackerSubtitle.innerHTML = `<i class="fa-solid fa-bookmark" style="color:var(--info-color)"></i> <span>${currentEpInfo}</span> • Toplam ${item.seasons || 1} Sezon`;
}

function closeEpisodeTrackerModal() {
  DOM.episodeTrackerModal.classList.remove('active');
  DOM.epTrackerBody.innerHTML = '';
  currentTrackerMediaId = null;
}

async function switchTrackerSeason(season) {
  currentTrackerSeason = Number(season);
  const item = state.items.find(i => i._id === currentTrackerMediaId);
  if (item) {
    await renderEpisodeTracker(item, currentTrackerSeason);
  }
}

async function renderEpisodeTracker(item, season) {
  const totalSeasons = Math.max(item.seasons || 1, 1);
  if (season > totalSeasons) season = totalSeasons;
  if (season < 1) season = 1;

  // 1. Season Tabs
  let tabsHtml = '<div class="season-tabs-bar">';
  for (let s = 1; s <= totalSeasons; s++) {
    let watchedCount = 0;
    if (item.episodeTrack) {
      for (const [key, val] of Object.entries(item.episodeTrack)) {
        if (key.startsWith(`S${s}:`) && val.watched) watchedCount++;
      }
    }
    const countBadge = watchedCount > 0 ? ` <span style="opacity:0.8; font-size:0.75rem;">(${watchedCount} izlendi)</span>` : '';
    tabsHtml += `
      <button type="button" class="season-tab-btn ${s === season ? 'active' : ''}" onclick="switchTrackerSeason(${s})">
        Sezon ${s}${countBadge}
      </button>
    `;
  }
  tabsHtml += '</div>';

  DOM.epTrackerBody.innerHTML = `
    ${tabsHtml}
    <div id="episodesListWrapper">
      <p style="color:var(--text-tertiary); text-align:center; padding: 24px;"><i class="fa-solid fa-spinner fa-spin"></i> Sezon ${season} bölümleri getiriliyor...</p>
    </div>
  `;

  try {
    const epPerSeason = Math.max(1, Math.ceil((item.episodes || 10) / totalSeasons));
    const res = await apiFetch(`/api/media/external-season?id=${encodeURIComponent(item.imdbId || '')}&season=${season}&episodes=${epPerSeason}`);
    const data = await res.json();
    const episodes = (data && data.success && Array.isArray(data.data)) ? data.data : [];

    const wrapper = document.getElementById('episodesListWrapper');
    if (!wrapper) return;

    if (episodes.length === 0) {
      wrapper.innerHTML = '<p class="autofill-help" style="text-align:center;">Bu sezon için bölüm bulunamadı.</p>';
      return;
    }

    wrapper.innerHTML = `
      <div class="episodes-list">
        ${episodes.map(ep => {
      const epNum = Number(ep.Episode) || ep.Episode;
      const epKey = `S${season}:E${epNum}`;
      const track = (item.episodeTrack && item.episodeTrack[epKey]) || { watched: false, note: '', rating: null };
      const isCurrent = (item.currentSeason === season && item.currentEpisode === epNum);

      return `
            <div class="ep-card ${track.watched ? 'is-watched' : ''} ${isCurrent ? 'is-current' : ''}" id="ep_card_${season}_${epNum}">
              <div class="ep-card-top">
                <div class="ep-card-title-wrap">
                  <span class="ep-badge-num">B${epNum}</span>
                  <div>
                    <div class="ep-card-title">${escapeHtml(ep.Title || `${epNum}. Bölüm`)}</div>
                    ${track.rating ? `<span style="font-size:0.75rem; color:var(--accent-color); font-weight:700;"><i class="fa-solid fa-star"></i> Puan: ${track.rating}/10</span>` : ''}
                  </div>
                </div>

                <div class="ep-card-actions">
                  <button type="button" class="btn-current-bookmark ${isCurrent ? 'active' : ''}" id="btn_current_${season}_${epNum}" onclick="setCurrentProgress('${item._id}', ${season}, ${epNum})" title="Bu bölümde kaldığımı işaretle">
                    <i class="fa-solid fa-location-dot"></i> <span>${isCurrent ? 'Buradasın' : 'Burada Kaldım'}</span>
                  </button>

                  <button type="button" class="btn-watched-toggle ${track.watched ? 'active' : ''}" id="btn_watched_${season}_${epNum}" onclick="toggleEpisodeWatchedTracker('${item._id}', ${season}, ${epNum})" title="${track.watched ? 'İzlendi olarak işaretlendi' : 'İzlendi olarak işaretle'}">
                    <i class="fa-solid ${track.watched ? 'fa-check' : 'fa-eye'}"></i>
                  </button>

                  <button type="button" class="btn-ep-comment-toggle" onclick="toggleCommentBox(${season}, ${epNum})">
                    <i class="fa-solid fa-comment-dots"></i> <span>${track.note ? 'Yorumu Gör/Düzenle' : 'Yorum Yap'}</span>
                  </button>
                </div>
              </div>

              ${track.note ? `
                <div class="ep-comment-display" id="ep_note_display_${season}_${epNum}">
                  <i class="fa-solid fa-quote-left" style="opacity:0.6; margin-right:6px;"></i>
                  <span>${escapeHtml(track.note)}</span>
                </div>
              ` : `<div class="ep-comment-display" id="ep_note_display_${season}_${epNum}" style="display:none;"></div>`}

              <div class="ep-comment-box" id="ep_comment_box_${season}_${epNum}" style="display: none;">
                <div style="display:flex; gap:12px; align-items:center; margin-bottom:8px;">
                  <label style="font-size:0.8rem; color:var(--text-secondary); font-weight:600;">Bölüm Puanın:</label>
                  <input type="number" class="form-input" id="ep_rating_input_${season}_${epNum}" min="1" max="10" step="0.5" value="${track.rating || ''}" placeholder="1-10" style="width:75px; padding:4px 8px; font-size:0.85rem;">
                </div>
                <textarea class="form-input form-textarea" id="ep_note_input_${season}_${epNum}" placeholder="Bu bölüm hakkında yorumunuz veya incelemeniz..." style="min-height:75px; font-size:0.85rem;">${escapeHtml(track.note || '')}</textarea>
                <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
                  <button type="button" class="btn btn-secondary btn-sm" onclick="toggleCommentBox(${season}, ${epNum})">Kapat</button>
                  <button type="button" class="btn btn-primary btn-sm" id="btn_save_review_${season}_${epNum}" onclick="saveEpisodeReview('${item._id}', ${season}, ${epNum})">
                    <i class="fa-solid fa-check"></i> Yorumu Kaydet
                  </button>
                </div>
              </div>
            </div>
          `;
    }).join('')}
      </div>
    `;
  } catch (err) {
    const wrapper = document.getElementById('episodesListWrapper');
    if (wrapper) wrapper.innerHTML = '<p class="autofill-help" style="color:var(--danger-color); text-align:center;">Bölümler yüklenirken hata oluştu.</p>';
  }
}

async function setCurrentProgress(dbId, season, episode) {
  const epKey = `S${season}:E${episode}`;
  const btn = document.getElementById(`btn_current_${season}_${episode}`);
  if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';

  try {
    const res = await apiFetch(`/api/media/${dbId}/episode`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        episodeKey: epKey,
        setAsCurrent: true
      })
    });
    const data = await res.json();
    if (data.success) {
      const item = state.items.find(i => i._id === dbId);
      if (item) {
        item.currentSeason = season;
        item.currentEpisode = episode;
        item.status = 'watching';
        if (!item.episodeTrack) item.episodeTrack = {};
        item.episodeTrack[epKey] = data.data;

        updateTrackerSubtitle(item);
        renderMediaGrid();
      }

      // Update UI cards
      document.querySelectorAll('.ep-card').forEach(c => c.classList.remove('is-current'));
      document.querySelectorAll('.btn-current-bookmark').forEach(b => {
        b.classList.remove('active');
        b.innerHTML = '<i class="fa-solid fa-location-dot"></i> <span>Burada Kaldım</span>';
      });

      const currentCard = document.getElementById(`ep_card_${season}_${episode}`);
      if (currentCard) {
        currentCard.classList.add('is-current');
        currentCard.classList.add('is-watched');
      }
      if (btn) {
        btn.classList.add('active');
        btn.innerHTML = '<i class="fa-solid fa-location-dot"></i> <span>Buradasın</span>';
      }
      const watchedBtn = document.getElementById(`btn_watched_${season}_${episode}`);
      if (watchedBtn) {
        watchedBtn.classList.add('active');
        watchedBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
      }

      showToast(`Kaldığın yer güncellendi: Sezon ${season}, Bölüm ${episode}`, 'success');
      fetchStats();
    } else {
      showToast(data.message || 'Hata oluştu', 'error');
    }
  } catch (e) {
    showToast('Bağlantı hatası', 'error');
  }
}

async function toggleEpisodeWatchedTracker(dbId, season, episode) {
  const epKey = `S${season}:E${episode}`;
  const btn = document.getElementById(`btn_watched_${season}_${episode}`);
  if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';

  try {
    const res = await apiFetch(`/api/media/${dbId}/episode`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        episodeKey: epKey,
        toggleWatched: true
      })
    });
    const data = await res.json();
    if (data.success) {
      const item = state.items.find(i => i._id === dbId);
      const isWatched = data.data.watched;

      if (item) {
        if (!item.episodeTrack) item.episodeTrack = {};
        item.episodeTrack[epKey] = data.data;
        if (data.currentSeason) item.currentSeason = data.currentSeason;
        if (data.currentEpisode) item.currentEpisode = data.currentEpisode;
        if (data.status) item.status = data.status;

        updateTrackerSubtitle(item);
        renderMediaGrid();
      }

      const card = document.getElementById(`ep_card_${season}_${episode}`);
      if (card) {
        if (isWatched) card.classList.add('is-watched');
        else card.classList.remove('is-watched');
      }

      if (btn) {
        if (isWatched) {
          btn.classList.add('active');
          btn.innerHTML = '<i class="fa-solid fa-check"></i>';
        } else {
          btn.classList.remove('active');
          btn.innerHTML = '<i class="fa-solid fa-eye"></i>';
        }
      }

      showToast(isWatched ? `${episode}. Bölüm izlendi olarak işaretlendi` : `${episode}. Bölüm izlenmedi yapıldı`, 'info');
      fetchStats();
    }
  } catch (e) {
    showToast('Bağlantı hatası', 'error');
  }
}

function toggleCommentBox(season, episode) {
  const box = document.getElementById(`ep_comment_box_${season}_${episode}`);
  if (!box) return;
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}

async function saveEpisodeReview(dbId, season, episode) {
  const epKey = `S${season}:E${episode}`;
  const ratingInput = document.getElementById(`ep_rating_input_${season}_${episode}`);
  const noteInput = document.getElementById(`ep_note_input_${season}_${episode}`);
  const saveBtn = document.getElementById(`btn_save_review_${season}_${episode}`);

  const rating = ratingInput ? ratingInput.value : '';
  const note = noteInput ? noteInput.value.trim() : '';

  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Kaydediliyor...';
  }

  try {
    const res = await apiFetch(`/api/media/${dbId}/episode`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        episodeKey: epKey,
        rating: rating ? Number(rating) : null,
        note: note
      })
    });
    const data = await res.json();

    if (data.success) {
      const item = state.items.find(i => i._id === dbId);
      if (item) {
        if (!item.episodeTrack) item.episodeTrack = {};
        item.episodeTrack[epKey] = data.data;
      }

      const display = document.getElementById(`ep_note_display_${season}_${episode}`);
      if (display) {
        if (note) {
          display.innerHTML = `<i class="fa-solid fa-quote-left" style="opacity:0.6; margin-right:6px;"></i> <span>${escapeHtml(note)}</span>`;
          display.style.display = 'block';
        } else {
          display.innerHTML = '';
          display.style.display = 'none';
        }
      }

      toggleCommentBox(season, episode);
      showToast('Bölüm yorumu ve puanı kaydedildi!', 'success');
    } else {
      showToast(data.message || 'Kaydedilemedi', 'error');
    }
  } catch (e) {
    showToast('Bağlantı hatası', 'error');
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> Yorumu Kaydet';
    }
  }
}

// ==========================================
// PROFILE PAGE LOGIC & REVIEWS EXPLORER
// ==========================================
let profileState = {
  items: [],
  activeTab: 'overview',
  watchingFilter: 'all',
  watchedFilter: 'all',
  reviewsFilter: 'all',
  watchlistFilter: 'all'
};

function formatProfileDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch (e) {
    return '';
  }
}

async function openProfilePage() {
  if (!state.currentUser) return;
  document.getElementById('statsBar').style.display = 'none';
  document.querySelector('.controls-section').style.display = 'none';
  document.querySelector('.content-header').style.display = 'none';
  DOM.mediaGrid.style.display = 'none';
  DOM.emptyState.style.display = 'none';

  document.getElementById('profilePageAvatar').src = state.currentUser.avatarUrl || 'https://ui-avatars.com/api/?name=User';
  document.getElementById('profilePageUsername').textContent = state.currentUser.username;

  if (state.currentUser.createdAt) {
    const d = new Date(state.currentUser.createdAt);
    document.getElementById('profilePageJoined').innerHTML = '<i class="fa-solid fa-calendar-days"></i> Kayıt: ' + d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  } else {
    document.getElementById('profilePageJoined').innerHTML = '<i class="fa-solid fa-calendar-days"></i> Kayıtlı Kullanıcı';
  }

  document.getElementById('pageEditProfileAvatar').value = state.currentUser.avatarUrl || '';
  document.getElementById('pageEditProfilePassword').value = '';
  document.getElementById('profilePage').style.display = 'block';

  // Fetch all media items for the profile to ensure complete lists
  try {
    const res = await apiFetch('/api/media');
    const data = await res.json();
    if (data.success && Array.isArray(data.data)) {
      profileState.items = data.data;
    } else {
      profileState.items = state.items || [];
    }
  } catch (e) {
    profileState.items = state.items || [];
  }

  // Fetch updated stats
  await fetchStats();
  updateProfileStatsAndBadges();
  renderProfileTab(profileState.activeTab || 'overview');
}

function updateProfileStatsAndBadges() {
  const items = profileState.items;
  const stats = state.stats || {};

  const movies = items.filter(i => i.type === 'movie').length;
  const series = items.filter(i => i.type === 'series').length;
  const watching = items.filter(i => i.status === 'watching').length;
  const watched = items.filter(i => i.status === 'watched').length;
  const watchlist = items.filter(i => i.status === 'plan_to_watch').length;
  const favorites = items.filter(i => i.favorite).length;

  const allReviews = getProfileAllReviews();
  const avgRating = stats.avgPersonalRating || 0;

  // Header badges
  const totalBadge = document.getElementById('profilePageTotalBadge');
  if (totalBadge) totalBadge.innerHTML = `<i class="fa-solid fa-clapperboard"></i> Toplam ${items.length} Yapım`;

  const avgBadge = document.getElementById('profilePageAvgRatingBadge');
  if (avgBadge) avgBadge.innerHTML = `<i class="fa-solid fa-star"></i> Ort. Puanın: ${avgRating.toFixed(1)}/10`;

  // Stats boxes
  const elMovies = document.getElementById('profilePageStatMovies');
  if (elMovies) elMovies.textContent = movies;

  const elSeries = document.getElementById('profilePageStatSeries');
  if (elSeries) elSeries.textContent = series;

  const elWatching = document.getElementById('profilePageStatWatching');
  if (elWatching) elWatching.textContent = watching;

  const elWatched = document.getElementById('profilePageStatWatchedItems');
  if (elWatched) elWatched.textContent = watched;

  const elEpisodes = document.getElementById('profilePageStatWatchedEpisodes');
  if (elEpisodes) elEpisodes.textContent = stats.watchedEpisodesCount || 0;

  const elReviews = document.getElementById('profilePageStatReviews');
  if (elReviews) elReviews.textContent = allReviews.length;

  // Tab count badges
  const bWatching = document.getElementById('profileTabCountWatching');
  if (bWatching) bWatching.textContent = watching;

  const bWatched = document.getElementById('profileTabCountWatched');
  if (bWatched) bWatched.textContent = watched;

  const bReviews = document.getElementById('profileTabCountReviews');
  if (bReviews) bReviews.textContent = allReviews.length;

  const bPlan = document.getElementById('profileTabCountPlan');
  if (bPlan) bPlan.textContent = watchlist;

  const bFav = document.getElementById('profileTabCountFav');
  if (bFav) bFav.textContent = favorites;
}

function switchProfileTab(tabName) {
  profileState.activeTab = tabName;
  document.querySelectorAll('.profile-tab-btn').forEach(btn => {
    if (btn.getAttribute('data-tab') === tabName) btn.classList.add('active');
    else btn.classList.remove('active');
  });

  document.querySelectorAll('.profile-tab-pane').forEach(pane => {
    pane.classList.remove('active');
  });

  const activePane = document.getElementById(`pane_${tabName}`);
  if (activePane) activePane.classList.add('active');

  renderProfileTab(tabName);
}

function renderProfileTab(tabName) {
  switch (tabName) {
    case 'overview':
      renderProfileOverview();
      break;
    case 'watching':
      renderProfileWatching();
      break;
    case 'watched':
      renderProfileWatched();
      break;
    case 'reviews':
      renderProfileReviews();
      break;
    case 'watchlist':
      renderProfileWatchlist();
      break;
    case 'favorites':
      renderProfileFavorites();
      break;
    case 'settings':
      break;
  }
}

function renderProfileOverview() {
  const containerActivity = document.getElementById('profileOverviewRecentActivity');
  const containerReviews = document.getElementById('profileOverviewRecentReviews');
  if (!containerActivity || !containerReviews) return;

  const sortedItems = [...profileState.items].sort((a, b) => {
    return new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt);
  });

  const recentItems = sortedItems.slice(0, 6);
  if (recentItems.length === 0) {
    containerActivity.innerHTML = `<div class="profile-empty-state"><i class="fa-solid fa-folder-open"></i><p>Arşivinizde henüz yapım bulunmuyor.</p></div>`;
  } else {
    containerActivity.innerHTML = recentItems.map(item => renderProfileItemCard(item, 'activity')).join('');
  }

  const allReviews = getProfileAllReviews();
  const recentReviews = allReviews.slice(0, 4);
  if (recentReviews.length === 0) {
    containerReviews.innerHTML = `<div class="profile-empty-state"><i class="fa-solid fa-comment-slash"></i><p>Henüz bir yapım veya bölüme yorum/not yazmadınız.</p></div>`;
  } else {
    containerReviews.innerHTML = recentReviews.map(r => renderProfileReviewCard(r)).join('');
  }
}

function renderProfileItemCard(item, mode = 'default') {
  const isMovie = item.type === 'movie';
  const typeText = isMovie ? 'Film' : 'Dizi';
  const statusLabel = getStatusLabel(item.status);
  const statusClass = `status-${item.status}`;

  let dateText = '';
  if (item.status === 'watching') {
    dateText = `Son İzleme / Güncelleme: ${formatProfileDate(item.updatedAt || item.createdAt)}`;
  } else if (item.status === 'watched') {
    dateText = `Tamamlanma: ${formatProfileDate(item.updatedAt || item.createdAt)}`;
  } else {
    dateText = `Eklenme: ${formatProfileDate(item.createdAt)}`;
  }

  const posterHtml = item.posterUrl
    ? `<img src="${escapeHtml(item.posterUrl)}" alt="${escapeHtml(item.title)}" class="profile-card-thumb" onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\\'profile-card-thumb\\' style=\\'display:flex;align-items:center;justify-content:center;background:#222;color:#666;\\'><i class=\\'fa-solid fa-film\\'></i></div>';">`
    : `<div class="profile-card-thumb" style="display:flex;align-items:center;justify-content:center;background:#222;color:#666;"><i class="fa-solid fa-film"></i></div>`;

  return `
    <div class="profile-card-horizontal">
      ${posterHtml}
      <div class="profile-card-content">
        <div class="profile-card-header">
          <div class="profile-card-tags">
            <span class="genre-pill" style="font-size:0.7rem; padding:2px 8px;">${typeText}</span>
            <span class="card-status-badge ${statusClass}" style="font-size:0.7rem; padding:2px 8px;">${statusLabel}</span>
            ${item.personalRating ? `<span style="font-size:0.75rem; color:var(--accent-color); font-weight:700;"><i class="fa-solid fa-star"></i> Puanın ${item.personalRating.toFixed(1)}</span>` : ''}
          </div>
          <h4 class="profile-card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h4>
          <span style="font-size:0.75rem; color:var(--text-secondary);">${item.year || ''}</span>
          ${!isMovie && item.status === 'watching' ? `<span style="font-size:0.78rem; color:var(--info-color); font-weight:600;"><i class="fa-solid fa-bookmark"></i> Kaldığın Yer: S${item.currentSeason || 1}:B${item.currentEpisode || 1}</span>` : ''}
          <div class="profile-card-date">
            <i class="fa-solid fa-clock-rotate-left"></i> ${dateText}
          </div>
        </div>

        <div class="profile-card-actions">
          ${!isMovie ? `
            <button class="card-btn-episodes" onclick="closeProfilePage(); openEpisodeTrackerModal('${item._id}')" title="Bölüm & Sezon Takibi">
              <i class="fa-solid fa-list-ol"></i> Bölümler
            </button>
          ` : ''}
          <button class="card-btn-view" onclick="openDetailModal('${item._id}')" style="padding:4px 10px; font-size:0.75rem;">Detaylar</button>
          <button class="card-icon-btn" onclick="openEditModal('${item._id}', event)" title="Düzenle" style="width:28px; height:28px; font-size:0.75rem;">
            <i class="fa-solid fa-pen"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

function getProfileAllReviews() {
  const reviews = [];
  profileState.items.forEach(item => {
    // 1. Personal notes on media
    if (item.personalNotes && item.personalNotes.trim()) {
      reviews.push({
        type: 'media',
        item: item,
        title: item.title,
        badgeText: item.type === 'series' ? 'Dizi İncelemesi' : 'Film Notu',
        rating: item.personalRating || null,
        text: item.personalNotes.trim(),
        date: item.updatedAt || item.createdAt,
        season: null,
        episode: null
      });
    }

    // 2. Episode reviews
    if (item.episodeTrack) {
      for (const [key, epData] of Object.entries(item.episodeTrack)) {
        if (epData && ((epData.note && epData.note.trim()) || epData.rating)) {
          const match = key.match(/S(\d+):E(\d+)/i);
          const seasonNum = match ? match[1] : 1;
          const epNum = match ? match[2] : 1;

          reviews.push({
            type: 'episode',
            item: item,
            title: item.title,
            badgeText: `Sezon ${seasonNum}, Bölüm ${epNum}`,
            rating: epData.rating || null,
            text: epData.note ? epData.note.trim() : 'Bölüm puanlandı.',
            date: epData.updatedAt || item.updatedAt || item.createdAt,
            season: seasonNum,
            episode: epNum
          });
        }
      }
    }
  });

  return reviews.sort((a, b) => new Date(b.date) - new Date(a.date));
}

function renderProfileReviewCard(rev) {
  const item = rev.item;
  const isEpisode = rev.type === 'episode';
  const badgeColor = isEpisode ? '#818cf8' : 'var(--accent-color)';

  const posterHtml = item.posterUrl
    ? `<img src="${escapeHtml(item.posterUrl)}" alt="${escapeHtml(item.title)}" class="profile-review-thumb" onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\\'profile-review-thumb\\' style=\\'display:flex;align-items:center;justify-content:center;background:#222;color:#666;\\'><i class=\\'fa-solid fa-film\\'></i></div>';">`
    : `<div class="profile-review-thumb" style="display:flex;align-items:center;justify-content:center;background:#222;color:#666;"><i class="fa-solid fa-film"></i></div>`;

  return `
    <div class="profile-review-card">
      ${posterHtml}
      <div class="profile-review-main">
        <div class="profile-review-header">
          <div class="profile-review-title">
            <span>${escapeHtml(rev.title)}</span>
            <span class="genre-pill" style="border-color:${badgeColor}; color:${badgeColor}; font-size:0.75rem;">
              <i class="fa-solid ${isEpisode ? 'fa-list-ol' : 'fa-film'}"></i> ${escapeHtml(rev.badgeText)}
            </span>
          </div>
          ${rev.rating ? `<span style="font-weight:700; color:var(--accent-color); font-size:0.85rem;"><i class="fa-solid fa-star"></i> Puan: ${Number(rev.rating).toFixed(1)}/10</span>` : ''}
        </div>

        <div class="profile-review-bubble">
          <i class="fa-solid fa-quote-left" style="opacity:0.6; margin-right:8px; color:var(--accent-color);"></i>
          <span>${escapeHtml(rev.text)}</span>
        </div>

        <div class="profile-review-footer">
          <span><i class="fa-solid fa-calendar-days"></i> ${formatProfileDate(rev.date)}</span>
          <div style="display:flex; gap:8px;">
            ${isEpisode ? `
              <button class="card-btn-episodes" onclick="closeProfilePage(); openEpisodeTrackerModal('${item._id}', ${rev.season})">
                <i class="fa-solid fa-list-ol"></i> Bölüme Git
              </button>
            ` : ''}
            <button class="card-btn-view" onclick="openDetailModal('${item._id}')" style="padding:4px 10px; font-size:0.75rem;">
              <i class="fa-solid fa-arrow-up-right-from-square"></i> Yapımı Aç
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderProfileWatching() {
  const container = document.getElementById('profileWatchingList');
  if (!container) return;

  const searchVal = (document.getElementById('profileWatchingSearch')?.value || '').toLowerCase().trim();
  const filter = profileState.watchingFilter || 'all';

  let list = profileState.items.filter(i => i.status === 'watching');
  if (filter === 'series') list = list.filter(i => i.type === 'series');
  if (filter === 'movie') list = list.filter(i => i.type === 'movie');
  if (searchVal) list = list.filter(i => (i.title || '').toLowerCase().includes(searchVal));

  if (list.length === 0) {
    container.innerHTML = `<div class="profile-empty-state" style="grid-column: 1/-1;"><i class="fa-solid fa-tv"></i><p>Şu an izlemekte olduğunuz yapım bulunmuyor.</p></div>`;
  } else {
    container.innerHTML = list.map(item => renderProfileItemCard(item)).join('');
  }
}

function filterProfileWatching() {
  renderProfileWatching();
}

function setProfileWatchingFilter(type, btn) {
  profileState.watchingFilter = type;
  document.querySelectorAll('#pane_watching .profile-chip-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderProfileWatching();
}

function renderProfileWatched() {
  const container = document.getElementById('profileWatchedList');
  if (!container) return;

  const searchVal = (document.getElementById('profileWatchedSearch')?.value || '').toLowerCase().trim();
  const filter = profileState.watchedFilter || 'all';

  let list = profileState.items.filter(i => i.status === 'watched');
  if (filter === 'series') list = list.filter(i => i.type === 'series');
  if (filter === 'movie') list = list.filter(i => i.type === 'movie');
  if (searchVal) list = list.filter(i => (i.title || '').toLowerCase().includes(searchVal));

  if (list.length === 0) {
    container.innerHTML = `<div class="profile-empty-state" style="grid-column: 1/-1;"><i class="fa-solid fa-circle-check"></i><p>Henüz tamamlanmış/izlenmiş bir yapım bulunmuyor.</p></div>`;
  } else {
    container.innerHTML = list.map(item => renderProfileItemCard(item)).join('');
  }
}

function filterProfileWatched() {
  renderProfileWatched();
}

function setProfileWatchedFilter(type, btn) {
  profileState.watchedFilter = type;
  document.querySelectorAll('#pane_watched .profile-chip-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderProfileWatched();
}

function renderProfileReviews() {
  const container = document.getElementById('profileReviewsList');
  if (!container) return;

  const searchVal = (document.getElementById('profileReviewsSearch')?.value || '').toLowerCase().trim();
  const filter = profileState.reviewsFilter || 'all';

  let list = getProfileAllReviews();
  if (filter === 'media') list = list.filter(r => r.type === 'media');
  if (filter === 'episodes') list = list.filter(r => r.type === 'episode');
  if (searchVal) {
    list = list.filter(r => (r.title || '').toLowerCase().includes(searchVal) || (r.text || '').toLowerCase().includes(searchVal));
  }

  if (list.length === 0) {
    container.innerHTML = `<div class="profile-empty-state"><i class="fa-solid fa-comments"></i><p>Arama kriterinize uygun bir yorum veya not bulunamadı.</p></div>`;
  } else {
    container.innerHTML = list.map(r => renderProfileReviewCard(r)).join('');
  }
}

function filterProfileReviews() {
  renderProfileReviews();
}

function setProfileReviewsFilter(type, btn) {
  profileState.reviewsFilter = type;
  document.querySelectorAll('#pane_reviews .profile-chip-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderProfileReviews();
}

function renderProfileWatchlist() {
  const container = document.getElementById('profileWatchlistList');
  if (!container) return;

  const searchVal = (document.getElementById('profileWatchlistSearch')?.value || '').toLowerCase().trim();
  const filter = profileState.watchlistFilter || 'all';

  let list = profileState.items.filter(i => i.status === 'plan_to_watch');
  if (filter === 'series') list = list.filter(i => i.type === 'series');
  if (filter === 'movie') list = list.filter(i => i.type === 'movie');
  if (searchVal) list = list.filter(i => (i.title || '').toLowerCase().includes(searchVal));

  if (list.length === 0) {
    container.innerHTML = `<div class="profile-empty-state" style="grid-column: 1/-1;"><i class="fa-solid fa-bookmark"></i><p>İzleme listeniz şu anda boş.</p></div>`;
  } else {
    container.innerHTML = list.map(item => renderProfileItemCard(item)).join('');
  }
}

function filterProfileWatchlist() {
  renderProfileWatchlist();
}

function setProfileWatchlistFilter(type, btn) {
  profileState.watchlistFilter = type;
  document.querySelectorAll('#pane_watchlist .profile-chip-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderProfileWatchlist();
}

function renderProfileFavorites() {
  const container = document.getElementById('profileFavoritesList');
  if (!container) return;

  const list = profileState.items.filter(i => i.favorite);
  if (list.length === 0) {
    container.innerHTML = `<div class="profile-empty-state" style="grid-column: 1/-1;"><i class="fa-solid fa-heart-crack"></i><p>Henüz favorilere eklediğiniz bir yapım yok.</p></div>`;
  } else {
    container.innerHTML = list.map(item => renderProfileItemCard(item)).join('');
  }
}

function closeProfilePage() {
  document.getElementById('profilePage').style.display = 'none';
  document.getElementById('statsBar').style.display = 'flex';
  document.querySelector('.controls-section').style.display = 'flex';
  document.querySelector('.content-header').style.display = 'flex';
  DOM.mediaGrid.style.display = 'grid';
  fetchMedia();
}

async function saveProfilePageEdit() {
  const password = document.getElementById('pageEditProfilePassword').value.trim();
  const avatarUrl = document.getElementById('pageEditProfileAvatar').value.trim();

  const payload = {};
  if (password) payload.password = password;
  if (avatarUrl) payload.avatarUrl = avatarUrl;

  try {
    const res = await apiFetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      showToast('Profil başarıyla güncellendi.', 'success');
      localStorage.setItem('cinelog_user', JSON.stringify(data.user));
      state.currentUser = data.user;

      document.getElementById('profilePageAvatar').src = data.user.avatarUrl || 'https://ui-avatars.com/api/?name=User';
      DOM.navAvatar.src = data.user.avatarUrl || 'https://ui-avatars.com/api/?name=User';
      document.getElementById('pageEditProfilePassword').value = '';
    } else {
      showToast(data.message, 'error');
    }
  } catch (error) {
    showToast('Bağlantı hatası.', 'error');
  }
}
