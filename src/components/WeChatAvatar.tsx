import React, { useState } from 'react';
import { getWeChatAvatarSrc } from '../utils/assets';

interface WeChatAvatarProps {
  uid: string;
  nickname: string;
  avatarText?: string;
  avatarColor?: string;
  src?: string;
  className?: string;
  textClassName?: string;
  title?: string;
}

/**
 * Circular WeChat-style photo avatar with deterministic UID image lookup
 * and graceful Zero-Broken-Image fallback to tinted initial circle.
 */
export const WeChatAvatar: React.FC<WeChatAvatarProps> = ({
  uid,
  nickname,
  avatarText,
  avatarColor = '#E11D48',
  src,
  className = 'w-10 h-10',
  textClassName = 'text-xs',
  title,
}) => {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = src || getWeChatAvatarSrc(uid);
  const fallbackChar = avatarText || nickname.slice(0, 1) || '友';

  return (
    <div
      title={title}
      className={`rounded-full overflow-hidden flex items-center justify-center shrink-0 select-none ${className}`}
      style={failed ? { backgroundColor: avatarColor } : { backgroundColor: '#F6EAEB' }}
    >
      {!failed ? (
        <img
          src={resolvedSrc}
          alt={nickname}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className={`text-white font-bold ${textClassName}`}>{fallbackChar}</span>
      )}
    </div>
  );
};
