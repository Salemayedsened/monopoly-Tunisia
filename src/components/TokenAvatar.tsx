import React, { useState } from 'react';
import { Anchor, Compass, Crown, Feather, Palette, Sun } from 'lucide-react';
import { TOKEN_META } from '../data/translations';
import { Language, TokenId } from '../types/game';

interface TokenAvatarProps {
  token: TokenId;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  language?: Language;
  className?: string;
  active?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<TokenAvatarProps['size']>, string> = {
  xs: 'w-4 h-4',
  sm: 'w-6 h-6',
  md: 'w-9 h-9',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
};

export const TokenAvatar: React.FC<TokenAvatarProps> = ({
  token,
  size = 'md',
  language = 'en',
  className = '',
  active = false,
}) => {
  const [imgError, setImgError] = useState(false);
  const meta = TOKEN_META[token] || TOKEN_META.carthage;
  const hasImage = Boolean(meta.image) && !imgError;

  const FallbackIcon =
    token === 'chechia'
      ? Crown
      : token === 'fennec'
      ? Compass
      : token === 'carthage'
      ? Anchor
      : token === 'nomad'
      ? Sun
      : token === 'artist'
      ? Palette
      : Feather;

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 flex items-center justify-center shadow-sm transition-transform duration-200 ${
        SIZE_CLASSES[size]
      } ${active ? 'ring-2 ring-offset-1 ring-[#C8102E] scale-105' : 'ring-1 ring-black/15'} ${className}`}
      style={{ backgroundColor: meta.color }}
    >
      {hasImage ? (
        <img
          src={meta.image}
          alt={meta.name[language]}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <FallbackIcon className="w-1/2 h-1/2 text-amber-200" />
      )}
    </div>
  );
};
