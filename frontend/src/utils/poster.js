// Upgrade poster URLs from known CDNs to higher resolution variants
export const hiResPoster = (url, size = 'original') => {
  if (!url) return '';
  // TMDB: /t/p/w500/... -> /t/p/original/...
  if (url.includes('image.tmdb.org/t/p/')) {
    return url.replace(/\/t\/p\/[a-z0-9]+\//i, `/t/p/${size}/`);
  }
  // OMDB / Amazon: ..._V1_SX300.jpg -> ..._V1_SX1200.jpg
  if (url.includes('media-amazon.com') || url.includes('ssl-images-amazon')) {
    return url.replace(/_V1_.*?\.(jpg|png)$/i, `_V1_SX${size === 'original' ? 1400 : 600}.$1`);
  }
  // TVMaze: medium_portrait -> original_untouched
  if (url.includes('tvmaze.com') && url.includes('medium_portrait')) {
    return url.replace('medium_portrait', 'original_untouched');
  }
  return url;
};

export const formatRating = (n) => (n && Number(n) > 0 ? Number(n).toFixed(1) : null);
