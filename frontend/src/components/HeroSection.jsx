import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Film, Tv, Play, Plus, Check, Star } from 'lucide-react';
import { hiResPoster, formatRating } from '../utils/poster';

const AUTOPLAY_MS = 7000;

const HeroSection = ({
  slides = [],
  featured = null,
  label = 'Haftanın Trendleri',
  inArchive = false,
  isInArchive = null,
  onOpenDetail,
  onAddToList,
  loading = false,
  topOverlay = null,
}) => {
  const slideList = useMemo(() => {
    const valid = (Array.isArray(slides) ? slides : []).filter(
      (s) => s && s.title && s.posterUrl && s.backdropUrl
    );
    if (valid.length > 0) return valid.slice(0, 5);
    if (featured && featured.posterUrl) return [featured];
    return [];
  }, [slides, featured]);

  const slidesSignature = useMemo(
    () => slideList.map((s) => s.imdbId || s._id || s.title).join('|'),
    [slideList]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [bgErrorMap, setBgErrorMap] = useState({});
  const [posterErrorMap, setPosterErrorMap] = useState({});

  useEffect(() => {
    setActiveIndex(0);
    setBgErrorMap({});
    setPosterErrorMap({});
  }, [slidesSignature]);

  useEffect(() => {
    if (slideList.length <= 1 || isPaused) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideList.length);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [slideList.length, isPaused]);

  if (loading && slideList.length === 0) {
    return (
      <section className="cine-hero cine-hero-slider is-loading" aria-busy="true">
        {topOverlay && <div className="cine-hero-top-overlay">{topOverlay}</div>}
        <div className="cine-hero-content">
          <div className="cine-hero-text">
            <div className="cine-shimmer" style={{ width: 160, height: 14, borderRadius: 6, marginBottom: 14 }} />
            <div className="cine-shimmer" style={{ width: 420, maxWidth: '90%', height: 52, borderRadius: 10, marginBottom: 16 }} />
            <div className="cine-shimmer" style={{ width: 520, maxWidth: '100%', height: 64, borderRadius: 8 }} />
          </div>
          <div className="cine-hero-poster cine-shimmer" />
        </div>
      </section>
    );
  }

  if (slideList.length === 0) {
    return topOverlay ? (
      <div className="cine-hero-top-overlay is-standalone">{topOverlay}</div>
    ) : null;
  }

  const safeIndex = activeIndex < slideList.length ? activeIndex : 0;
  const activeItem = slideList[safeIndex];
  const itemKey = activeItem.imdbId || activeItem._id || activeItem.title || String(safeIndex);

  const posterSrc = activeItem.posterUrl ? hiResPoster(activeItem.posterUrl, 'w500') : '';
  const backdropSrc = activeItem.backdropUrl
    ? hiResPoster(activeItem.backdropUrl, 'w1280')
    : posterSrc;

  const bgFailed = Boolean(bgErrorMap[itemKey]);
  const posterFailed = Boolean(posterErrorMap[itemKey]);
  const finalBgSrc = !bgFailed && backdropSrc ? backdropSrc : !posterFailed && posterSrc ? posterSrc : '';

  const imdb = formatRating(activeItem.imdbRating);
  const genres = (activeItem.genre || []).slice(0, 3);
  const saved = typeof isInArchive === 'function' ? isInArchive(activeItem) : Boolean(inArchive);
  const canNavigate = slideList.length > 1;

  const handlePrev = () => {
    if (!canNavigate) return;
    setActiveIndex((prev) => (prev - 1 + slideList.length) % slideList.length);
  };

  const handleNext = () => {
    if (!canNavigate) return;
    setActiveIndex((prev) => (prev + 1) % slideList.length);
  };

  return (
    <section
      className="cine-hero cine-hero-slider"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Öne çıkan yapımlar vitrini"
    >
      <div className="cine-hero-media" aria-hidden="true">
        {finalBgSrc && (
          <img
            key={finalBgSrc}
            src={finalBgSrc}
            alt=""
            className="cine-hero-bg cine-hero-bg-crisp is-loaded"
            onError={() => {
              if (!bgFailed && backdropSrc) {
                setBgErrorMap((prev) => ({ ...prev, [itemKey]: true }));
              } else {
                setPosterErrorMap((prev) => ({ ...prev, [itemKey]: true }));
              }
            }}
          />
        )}
        <div className="cine-hero-fade cine-hero-fade-cinematic" />
      </div>

      {topOverlay && <div className="cine-hero-top-overlay">{topOverlay}</div>}

      {canNavigate && (
        <>
          <button
            type="button"
            className="cine-hero-nav cine-hero-nav-prev"
            onClick={handlePrev}
            aria-label="Önceki yapım"
          >
            <ChevronLeft size={22} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            className="cine-hero-nav cine-hero-nav-next"
            onClick={handleNext}
            aria-label="Sonraki yapım"
          >
            <ChevronRight size={22} strokeWidth={1.8} />
          </button>
        </>
      )}

      <div className="cine-hero-content" key={itemKey}>
        <div className="cine-hero-text">
          <div className="cine-hero-eyebrow-row">
            <span className="cine-eyebrow">{activeItem.__label || label}</span>
            {canNavigate && (
              <span className="cine-hero-counter mono">
                {String(safeIndex + 1).padStart(2, '0')} / {String(slideList.length).padStart(2, '0')}
              </span>
            )}
          </div>

          <h1 className="cine-hero-title">{activeItem.title}</h1>

          <div className="cine-hero-meta mono">
            {activeItem.director && <span>{activeItem.director}</span>}
            {activeItem.year && <span>{activeItem.year}</span>}
            <span>{activeItem.type === 'series' ? 'Dizi' : 'Film'}</span>
            {imdb && (
              <span className="cine-hero-imdb">
                <Star size={12} fill="currentColor" strokeWidth={0} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 4 }} />
                <strong>{imdb}</strong>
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

          {activeItem.summary && <p className="cine-hero-summary">{activeItem.summary}</p>}

          <div className="cine-hero-actions">
            <button
              type="button"
              className="cine-btn cine-btn-primary"
              onClick={() => onOpenDetail && onOpenDetail(activeItem)}
            >
              <Play size={15} fill="currentColor" strokeWidth={0} />
              <span>Detayları Gör</span>
            </button>
            <button
              type="button"
              className={`cine-btn cine-btn-ghost ${saved ? 'is-done' : ''}`}
              onClick={() => !saved && onAddToList && onAddToList(activeItem)}
              disabled={saved}
            >
              {saved ? <Check size={15} strokeWidth={2.2} /> : <Plus size={15} strokeWidth={2.2} />}
              <span>{saved ? 'Listende' : 'Listeme Ekle'}</span>
            </button>
          </div>
        </div>

        <div
          className="cine-hero-poster"
          onClick={() => onOpenDetail && onOpenDetail(activeItem)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onOpenDetail && onOpenDetail(activeItem)}
          aria-label={`${activeItem.title} detaylarını aç`}
        >
          {posterSrc && !posterFailed ? (
            <img
              src={posterSrc}
              alt={activeItem.title}
              onError={() => setPosterErrorMap((prev) => ({ ...prev, [itemKey]: true }))}
            />
          ) : (
            <div className="poster-safe-fallback">
              {activeItem.type === 'series' ? (
                <Tv size={28} strokeWidth={1.4} />
              ) : (
                <Film size={28} strokeWidth={1.4} />
              )}
              <span>{activeItem.title}</span>
            </div>
          )}
        </div>
      </div>

      {canNavigate && (
        <div className="cine-hero-dots" role="tablist" aria-label="Vitrin slayt göstergeleri">
          {slideList.map((slide, idx) => (
            <button
              key={slide.imdbId || slide._id || slide.title || idx}
              type="button"
              role="tab"
              aria-selected={idx === safeIndex}
              aria-label={`${idx + 1}. yapım: ${slide.title}`}
              className={`cine-hero-dot ${idx === safeIndex ? 'is-active' : ''}`}
              onClick={() => setActiveIndex(idx)}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default HeroSection;
