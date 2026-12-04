import React from 'react';

const StatsBar = ({ stats }) => {
  return (
    <section className="stats-bar" id="statsBar">
      <div className="stat-card">
        <span className="stat-label">Toplam İçerik</span>
        <span className="stat-value">{stats?.total || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Filmler</span>
        <span className="stat-value">{stats?.movies || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Diziler</span>
        <span className="stat-value">{stats?.series || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">İzlenenler</span>
        <span className="stat-value">{stats?.watched || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Ort. Puan</span>
        <span className="stat-value" style={{ color: 'var(--gold-color)' }}>
          {stats?.avgRating ? Number(stats.avgRating).toFixed(1) : '0.0'}
        </span>
      </div>
    </section>
  );
};

export default StatsBar;
