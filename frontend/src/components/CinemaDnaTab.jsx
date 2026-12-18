import React, { useMemo } from 'react';
import { Clock, BarChart3, Award, Film, Tv, Compass, Calendar } from 'lucide-react';

// Parse runtime string like "148 dk", "148 min", "2h 20m" into minutes
const parseRuntimeMinutes = (runtimeStr) => {
  if (!runtimeStr) return 115;
  const str = String(runtimeStr).toLowerCase();
  const hourMin = str.match(/(\d+)\s*h\s*(\d+)?/);
  if (hourMin) {
    return parseInt(hourMin[1], 10) * 60 + (hourMin[2] ? parseInt(hourMin[2], 10) : 0);
  }
  const num = str.match(/(\d+)/);
  if (num) {
    const val = parseInt(num[1], 10);
    if (val >= 20 && val <= 600) return val;
  }
  return 115;
};

const CinemaDnaTab = ({ items = [] }) => {
  const analytics = useMemo(() => {
    const watchedMovies = items.filter((i) => i.type === 'movie' && i.status === 'watched');
    const seriesItems = items.filter((i) => i.type === 'series');

    // 1. Total Screen Time (movies default 115 min, episodes default 45 min)
    let movieMinutes = 0;
    watchedMovies.forEach((m) => {
      const mins = parseRuntimeMinutes(m.runtime);
      const mult = Math.max(Number(m.rewatchCount) || 1, 1);
      movieMinutes += mins * mult;
    });

    let totalWatchedEpisodes = 0;
    seriesItems.forEach((s) => {
      let epTrackedWatched = 0;
      if (s.episodeTrack) {
        epTrackedWatched = Object.values(s.episodeTrack).filter((e) => e && e.watched).length;
      }
      if (epTrackedWatched > 0) {
        totalWatchedEpisodes += epTrackedWatched;
      } else if (s.status === 'watched') {
        totalWatchedEpisodes += Math.max(Number(s.episodes) || Number(s.seasons) * 8 || 8, 1);
      }
    });

    const seriesMinutes = totalWatchedEpisodes * 45;
    const totalMinutes = movieMinutes + seriesMinutes;
    const totalHours = Math.floor(totalMinutes / 60);
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;

    const watchedAll = items.filter((i) => i.status === 'watched');

    // 2. Rating Character (1-10 distribution + dynamic persona title)
    const ratingBuckets = Array.from({ length: 10 }, (_, idx) => ({
      score: idx + 1,
      count: 0,
    }));
    let ratingSum = 0;
    let ratedCount = 0;

    items.forEach((i) => {
      const r = Math.round(Number(i.personalRating) || 0);
      if (r >= 1 && r <= 10) {
        ratingBuckets[r - 1].count += 1;
        ratingSum += Number(i.personalRating);
        ratedCount += 1;
      }
    });

    const maxBucketCount = Math.max(...ratingBuckets.map((b) => b.count), 1);
    const avgRating = ratedCount > 0 ? ratingSum / ratedCount : 0;

    let personaTitle = 'Henüz Belirlenmedi';
    let personaDesc = 'Puan verdikçe eleştirmen karakterin burada şekillenir.';
    if (ratedCount > 0) {
      if (avgRating >= 8.5) {
        personaTitle = 'Cömert İzleyici';
        personaDesc = 'İzlediğin yapımlarda güzelliği yakalamayı biliyorsun; yüksek puanlarınla cömertsin.';
      } else if (avgRating >= 7.0) {
        personaTitle = 'Dengeli İzleyici';
        personaDesc = 'Ne fazla katı ne fazla yumuşak — hak eden yapıma hakkını veren ölçülü bir zevkin var.';
      } else if (avgRating >= 5.5) {
        personaTitle = 'Seçici Gurme';
        personaDesc = 'Sıradan yapımlarla kolay kolay tatmin olmuyorsun; yüksek puanı sadece özel eserlere saklıyorsun.';
      } else {
        personaTitle = 'Acımasız Eleştirmen';
        personaDesc = 'Standartların oldukça yüksek; senden yüksek not almak gerçek bir başyapıt gerektirir.';
      }
    }

    // 3. Top 5 Genres (from watched items, or all items if watched is empty)
    const genrePool = watchedAll.length > 0 ? watchedAll : items;
    const genreCounts = new Map();
    let totalGenreTags = 0;
    genrePool.forEach((item) => {
      (item.genre || []).forEach((g) => {
        const clean = (g || '').trim();
        if (clean) {
          genreCounts.set(clean, (genreCounts.get(clean) || 0) + 1);
          totalGenreTags += 1;
        }
      });
    });

    const topGenres = Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        count,
        pct: totalGenreTags > 0 ? Math.round((count / totalGenreTags) * 100) : 0,
      }));

    // 4. Era / Decade Distribution
    const decades = [
      { key: 'pre90', label: "90'lar Öncesi", count: 0 },
      { key: '1990s', label: "90'lar", count: 0 },
      { key: '2000s', label: "2000'ler", count: 0 },
      { key: '2010s', label: "2010'lar", count: 0 },
      { key: '2020s', label: "2020'ler", count: 0 },
    ];

    genrePool.forEach((item) => {
      const y = Number(item.year);
      if (!y) return;
      if (y < 1990) decades[0].count += 1;
      else if (y < 2000) decades[1].count += 1;
      else if (y < 2010) decades[2].count += 1;
      else if (y < 2020) decades[3].count += 1;
      else decades[4].count += 1;
    });

    const maxDecadeCount = Math.max(...decades.map((d) => d.count), 1);

    return {
      hasData: watchedMovies.length > 0 || totalWatchedEpisodes > 0,
      watchedMoviesCount: watchedMovies.length,
      totalWatchedEpisodes,
      days,
      hours,
      totalHours,
      movieHours: Math.round(movieMinutes / 60),
      seriesHours: Math.round(seriesMinutes / 60),
      ratingBuckets,
      maxBucketCount,
      avgRating,
      ratedCount,
      personaTitle,
      personaDesc,
      topGenres,
      decades,
      maxDecadeCount,
    };
  }, [items]);

  if (!analytics.hasData) {
    return (
      <div className="dna-empty-state">
        <Compass size={34} strokeWidth={1.4} className="dna-empty-icon" />
        <h3>Sinema DNA&apos;n henüz oluşmadı</h3>
        <p>
          İzlediğin film ve dizileri <strong>İzlendi</strong> olarak işaretleyip puan verdikçe toplam ekran süren,
          eleştirmen karakterin, favori türlerin ve dönem dağılımın burada otomatik analiz edilecek.
        </p>
      </div>
    );
  }

  return (
    <div className="dna-container">
      {/* 1. TOPLAM EKRAN SÜRESİ HERO STRIP */}
      <section className="dna-hero-strip">
        <div className="dna-hero-left">
          <span className="dna-eyebrow mono">
            <Clock size={12} strokeWidth={1.75} /> TOPLAM EKRAN SÜRESİ
          </span>
          <div className="dna-big-time mono">
            <strong>{analytics.days}</strong> <span>Gün</span>{' '}
            <strong>{analytics.hours}</strong> <span>Saat</span>
          </div>
          <p className="dna-hero-sub">
            Toplam <strong className="mono">{analytics.totalHours} saat</strong> sinema ve dizi deneyimi
          </p>
        </div>

        <div className="dna-hero-breakdown">
          <div className="dna-break-item">
            <Film size={16} strokeWidth={1.6} className="dna-orange-icon" />
            <div>
              <strong className="mono">{analytics.watchedMoviesCount} Film</strong>
              <span className="mono">{analytics.movieHours} saat</span>
            </div>
          </div>
          <div className="dna-break-item">
            <Tv size={16} strokeWidth={1.6} className="dna-orange-icon" />
            <div>
              <strong className="mono">{analytics.totalWatchedEpisodes} Bölüm</strong>
              <span className="mono">{analytics.seriesHours} saat</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PUANLAMA KARAKTERİ & 1-10 BAR CHART */}
      <section className="dna-section">
        <div className="home-section-head">
          <h3 className="home-section-title">Puanlama Karakteri</h3>
          <span className="mono" style={{ fontSize: '0.74rem', color: '#94A3B8' }}>
            {analytics.ratedCount} değerlendirme · Ort.{' '}
            <strong style={{ color: '#F97316' }}>
              {analytics.ratedCount > 0 ? analytics.avgRating.toFixed(1) : '—'}
            </strong>
          </span>
        </div>

        <div className="dna-rating-grid">
          <div className="dna-persona-box">
            <div className="dna-persona-badge mono">
              <Award size={14} strokeWidth={1.75} /> ELEŞTİRMEN UNVANIN
            </div>
            <h4 className="dna-persona-title">{analytics.personaTitle}</h4>
            <p className="dna-persona-desc">{analytics.personaDesc}</p>
          </div>

          <div className="dna-bar-chart" aria-label="1-10 Puan Dağılımı">
            {analytics.ratingBuckets.map((b) => {
              const heightPct = b.count > 0 ? Math.max(Math.round((b.count / analytics.maxBucketCount) * 100), 10) : 3;
              return (
                <div key={b.score} className="dna-bar-col" title={`${b.score} Puan: ${b.count} yapım`}>
                  <span className="dna-bar-val mono">{b.count > 0 ? b.count : ''}</span>
                  <div className="dna-bar-track">
                    <div
                      className={`dna-bar-fill ${b.count > 0 ? 'has-val' : ''}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="dna-bar-label mono">{b.score}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. TÜR & DÖNEM DAĞILIMI */}
      <div className="dna-split-grid">
        {/* Top 5 Genres */}
        <section className="dna-section">
          <div className="home-section-head">
            <h3 className="home-section-title">En Çok İzlenen İlk 5 Tür</h3>
            <BarChart3 size={14} strokeWidth={1.6} style={{ color: '#94A3B8' }} />
          </div>

          {analytics.topGenres.length === 0 ? (
            <p className="dna-muted">Tür verisi bulunamadı.</p>
          ) : (
            <div className="dna-horiz-bars">
              {analytics.topGenres.map((g) => (
                <div key={g.name} className="dna-hbar-row">
                  <div className="dna-hbar-head">
                    <span className="dna-hbar-name">{g.name}</span>
                    <span className="dna-hbar-meta mono">
                      %{g.pct} <small>({g.count})</small>
                    </span>
                  </div>
                  <div className="dna-hbar-track">
                    <div className="dna-hbar-fill" style={{ width: `${Math.max(g.pct, 4)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Decades */}
        <section className="dna-section">
          <div className="home-section-head">
            <h3 className="home-section-title">Dönem Dağılımı (Onyıllar)</h3>
            <Calendar size={14} strokeWidth={1.6} style={{ color: '#94A3B8' }} />
          </div>

          <div className="dna-horiz-bars">
            {analytics.decades.map((d) => {
              const pct = d.count > 0 ? Math.max(Math.round((d.count / analytics.maxDecadeCount) * 100), 6) : 0;
              return (
                <div key={d.key} className="dna-hbar-row">
                  <div className="dna-hbar-head">
                    <span className="dna-hbar-name">{d.label}</span>
                    <span className="dna-hbar-meta mono">{d.count} yapım</span>
                  </div>
                  <div className="dna-hbar-track">
                    <div className="dna-hbar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

export default CinemaDnaTab;
