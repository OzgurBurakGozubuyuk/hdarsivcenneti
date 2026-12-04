import React, { useState, useEffect } from 'react';
import { Film, Tv } from 'lucide-react';
import { hiResPoster, formatRating } from '../utils/poster';

const HeroSection = ({ featured, label, inArchive, onOpenDetail, onAddToList }) => {
  const [bgError, setBgError] = useState(false);
  const [posterError, setPosterError] = useState(false);

  useEffect(() => {
    setBgError(false);
    setPosterError(false);
  }, [featured?._id, featured?.title, featured?.posterUrl, featured?.backdropUrl]);

  if (!featured) return null;

  const posterSrc = featured.posterUrl ? hiResPoster(featured.posterUrl, 'w780') : '';
  const preferredBg = featured.backdropUrl || posterSrc;
  const bgSrc = !bgError && preferredBg ? preferredBg : (!posterError && posterSrc ? posterSrc : '');
  const imdb = formatRating(featured.imdbRating);
  const genres = (featured.genre || []).slice(0, 3);

  return (
    <section className="cine-hero">
      <div className="cine-hero-media" aria-hidden="true">
        {bgSrc && (
          <img
            src={bgSrc}
            alt=""
            className="cine-hero-bg is-loaded"
            onError={() => {
              if (featured.backdropUrl && !bgError) setBgError(true);
              else setPosterError(true);
            }}
          />
        )}
        <div className="cine-hero-fade" />
      </div>

      <div className="cine-hero-content">
        <div className="cine-hero-text">
          <span className="cine-eyebrow">{label}</span>

          <h1 className="cine-hero-title">{featured.title}</h1>

          <div className="cine-hero-meta mono">
            {featured.director && <span>{featured.director}</span>}
            {featured.year && <span>{featured.year}</span>}
            <span>{featured.type === 'series' ? 'Dizi' : 'Film'}</span>
            {imdb && (
              <span className="cine-hero-imdb">
                IMDb <strong>{imdb}</strong>
              </span>
            )}
          </div>

          {genres.length > 0 && (
            <div className="cine-hero-genres">
              {genres.map((g) => (
                <span key={g}>{g}</span>
              ))}
            </div>
          )}

          {featured.summary && <p className="cine-hero-summary">{featured.summary}</p>}

          {featured.quote && (
            <blockquote className="cine-hero-quote">
              “{featured.quote}”
              {featured.quoteAuthor && <cite>— {featured.quoteAuthor}</cite>}
            </blockquote>
          )}

          <div className="cine-hero-actions">
            <button type="button" className="cine-btn cine-btn-primary" onClick={() => onOpenDetail(featured)}>
              <i className="fa-solid fa-play"></i> Detayları Gör
            </button>
            <button
              type="button"
              className={`cine-btn cine-btn-ghost ${inArchive ? 'is-done' : ''}`}
              onClick={() => !inArchive && onAddToList(featured)}
              disabled={inArchive}
            >
              <i className={`fa-solid ${inArchive ? 'fa-check' : 'fa-plus'}`}></i>
              {inArchive ? 'Listende' : 'Listeme Ekle'}
            </button>
          </div>
        </div>

        <div className="cine-hero-poster" onClick={() => onOpenDetail(featured)}>
          {posterSrc && !posterError ? (
            <img
              src={posterSrc}
              alt={featured.title}
              onError={() => setPosterError(true)}
            />
          ) : (
            <div className="poster-safe-fallback">
              {featured.type === 'series' ? <Tv size={28} strokeWidth={1.4} /> : <Film size={28} strokeWidth={1.4} />}
              <span>{featured.title}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
