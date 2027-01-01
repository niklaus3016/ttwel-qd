import React, { useEffect, useState } from 'react';

interface WeChatAvatarProps {
  uid: string;
  nickname: string;
  avatarText?: string;
  avatarColor?: string;
  /** 用户真实微信头像 URL；缺失或加载失败时显示昵称首字，不使用模拟头像 */
  src?: string | null;
  className?: string;
  textClassName?: string;
  title?: string;
}

/**
 * Circular WeChat-style photo avatar.
 * Only renders a real avatar URL from backend; falls back to a tinted initial circle
 * when no URL is available so users never see another person's simulated photo.
 */
export const WeChatAvatar: React.FC<WeChatAvatarProps> = ({
  nickname,
  avatarText,
  avatarColor = '#E11D48',
  src,
  className = 'w-10 h-10',
  textClassName = 'text-xs',
  title,
}) => {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = (src || '').trim();
  const fallbackChar = avatarText || nickname.slice(0, 1) || '友';

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  const showImage = Boolean(resolvedSrc) && !failed;

  return (
    <div
      title={title}
      className={`rounded-full overflow-hidden flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ backgroundColor: showImage ? '#F6EAEB' : avatarColor }}
    >
      {showImage ? (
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
