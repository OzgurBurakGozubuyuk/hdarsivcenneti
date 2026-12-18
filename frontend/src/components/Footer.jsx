import React from 'react';
import { Clapperboard, Database } from 'lucide-react';

const Footer = ({ onNavigate }) => {
  const year = new Date().getFullYear();

  const links = [
    { label: 'Ana Sayfa', view: 'home' },
    { label: 'Topluluk', view: 'community' },
    { label: 'Arşivim', view: 'archive' },
    { label: 'İzleme Listem', view: 'watchlist' },
    { label: 'Koleksiyonlar', view: 'collections' },
    { label: 'Günlük', view: 'diary' },
  ];

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-grid">
          {/* Left: Brand & Description */}
          <div className="site-footer-brand">
            <button
              type="button"
              className="site-footer-logo"
              onClick={() => onNavigate && onNavigate('home')}
            >
              <span className="site-footer-logo-mark" aria-hidden="true">
                <Clapperboard size={16} strokeWidth={2.2} />
              </span>
              <span className="site-footer-logo-text">
                hdarsiv<em>cenneti</em>
              </span>
            </button>
            <p className="site-footer-desc">
              Kişisel film ve dizi arşivini düzenle, sezon takibini yap, toplulukla incelemelerini paylaş ve Film Robotu ile yeni başyapıtlar keşfet.
            </p>
          </div>

          {/* Center: Quick Links */}
          <div className="site-footer-links-col">
            <span className="site-footer-col-title mono">HIZLI BAĞLANTILAR</span>
            <nav className="site-footer-links" aria-label="Alt bilgi navigasyonu">
              {links.map((item) => (
                <button
                  key={item.view}
                  type="button"
                  className="site-footer-link"
                  onClick={() => onNavigate && onNavigate(item.view)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Right: Data Sources */}
          <div className="site-footer-sources">
            <span className="site-footer-col-title mono">VERİ KAYNAKLARI</span>
            <p className="site-footer-source-note">
              <Database size={14} strokeWidth={1.7} className="site-footer-source-icon" />
              <span>
                <strong>TMDB</strong>, <strong>OMDb</strong> ve <strong>TVMaze</strong> verileriyle güçlendirilmiştir.
              </span>
            </p>
            <div className="site-footer-badges mono">
              <span>TMDB API</span>
              <span>OMDb</span>
              <span>TVMaze</span>
            </div>
          </div>
        </div>

        <div className="site-footer-bottom">
          <span className="mono">© {year} hdarsivcenneti · Kişisel Sinema & Dizi Arşiv Platformu</span>
          <span className="site-footer-bottom-sub">Film ve dizi tutkunları için tasarlandı.</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
