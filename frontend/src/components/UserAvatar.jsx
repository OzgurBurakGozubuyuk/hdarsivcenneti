import React, { useState } from 'react';

export const UserAvatar = ({ user, size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);
  const initials = (user?.username || 'U').slice(0, 2).toUpperCase();
  const hasCustomUrl = user?.avatarUrl && !user.avatarUrl.includes('ui-avatars.com') && !imgError;

  if (hasCustomUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.username || 'Kullanıcı'}
        className={`cine-avatar-img size-${size} ${className}`}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div
      className={`cine-monogram-avatar size-${size} ${className}`}
      title={user?.username || 'Kullanıcı'}
      aria-label={user?.username || 'Kullanıcı'}
    >
      <span className="mono">{initials}</span>
    </div>
  );
};

export default UserAvatar;
