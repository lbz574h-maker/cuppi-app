import React, { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  color = '#FF4D8D',
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const initials = (name || 'C')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${SIZE_MAP[size]} rounded-full object-cover shrink-0 border-2 border-white shadow-sm ${className}`}
      />
    );
  }

  return (
    <div
      style={{ backgroundColor: color }}
      aria-label={name}
      className={`${SIZE_MAP[size]} rounded-full shrink-0 border-2 border-white shadow-sm flex items-center justify-center font-bold text-white select-none ${className}`}
    >
      {initials}
    </div>
  );
};
