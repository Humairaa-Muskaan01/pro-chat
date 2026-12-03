import { useState, useEffect } from 'react';

const GRADIENTS = [
  'linear-gradient(135deg, #2563eb, #1d4ed8)',
  'linear-gradient(135deg, #0284c7, #2563eb)',
  'linear-gradient(135deg, #0ea5e9, #0284c7)',
  'linear-gradient(135deg, #3b82f6, #1e40af)',
  'linear-gradient(135deg, #0d9488, #0284c7)',
  'linear-gradient(135deg, #475569, #334155)',
];

function getGradientForName(name) {
  if (!name) return GRADIENTS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function Avatar({ src, name, size = 'md', online, isSelf = false }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const showImg = Boolean(src && !imgError);

  return (
    <div className={`cp-avatar-wrap cp-avatar-wrap--${size}`}>
      <div
        className={`cp-avatar cp-avatar--${size} ${isSelf ? 'cp-avatar--self' : ''}`}
        style={!showImg ? { background: getGradientForName(name) } : undefined}
      >
        {showImg ? (
          <img src={src} alt={name || 'User'} onError={() => setImgError(true)} />
        ) : (
          <span>{getInitials(name)}</span>
        )}
      </div>
      {typeof online === 'boolean' && (
        <span
          className={`cp-status-dot ${online ? 'cp-status-dot--on' : 'cp-status-dot--off'}`}
          title={online ? 'Online' : 'Offline'}
        />
      )}
    </div>
  );
}
