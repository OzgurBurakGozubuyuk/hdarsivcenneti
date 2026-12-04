import React, { useEffect, useState } from 'react';
import { communityAPI } from '../services/api';

const SpotlightBar = ({ onGoToCommunity, onOpenDetail }) => {
  const [spotlight, setSpotlight] = useState(null);

  useEffect(() => {
    communityAPI
      .getSpotlight()
      .then((res) => {
        if (res.success && res.spotlight) {
          setSpotlight(res.spotlight);
        }
      })
      .catch(() => {});
  }, []);

  if (!spotlight) return null;

  return (
    <div className="spotlight-bar-card">
      <div className="spotlight-badge">
        <i className="fa-solid fa-trophy"></i> HAFTANIN İNCELEMESİ
      </div>

      <div className="spotlight-body">
        {spotlight.posterUrl && (
          <img
            src={spotlight.posterUrl}
            alt={spotlight.title}
            className="spotlight-thumb"
            onClick={() => onOpenDetail(spotlight)}
          />
        )}

        <div className="spotlight-info">
          <div className="spotlight-meta">
            <span className="spotlight-author">
              <i className="fa-solid fa-user-pen" style={{ color: 'var(--accent-color)' }}></i>{' '}
              {spotlight.user?.username || 'Sinefil'}
            </span>
            <span style={{ color: 'var(--text-tertiary)' }}>•</span>
            <span className="spotlight-title" onClick={() => onOpenDetail(spotlight)}>
              {spotlight.title} ({spotlight.year || ''})
            </span>
            {spotlight.personalRating > 0 && (
              <span className="spotlight-rating">
                ★ {spotlight.personalRating.toFixed(1)}
              </span>
            )}
            <span className="spotlight-likes">
              ❤️ {spotlight.likesCount || 0} beğeni
            </span>
          </div>

          <p className="spotlight-quote">
            "{spotlight.text}"
          </p>
        </div>
      </div>

      <button
        className="btn btn-secondary spotlight-cta-btn"
        onClick={onGoToCommunity}
        title="Topluluğun diğer yorumlarını ve popüler yorumcuları gör"
      >
        <span>Tüm Yorumları Gör</span>
        <i className="fa-solid fa-arrow-right"></i>
      </button>
    </div>
  );
};

export default SpotlightBar;

