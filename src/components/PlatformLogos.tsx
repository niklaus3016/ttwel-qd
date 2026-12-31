import React from 'react';
import type { CpsPlatformKey } from '../data/cpsProducts';
import douyinLogo from '../assets/logos/douyin.png';
import taobaoLogo from '../assets/logos/taobao.png';
import pinduoduoLogo from '../assets/logos/pinduoduo.png';
import jdLogo from '../assets/logos/jd.png';

export type PlatformBadgeSize = 'inline' | 'sm' | 'tile' | 'md';

export const PLATFORM_LOGO_SRC: Record<CpsPlatformKey, string> = {
  douyin: douyinLogo,
  taobao: taobaoLogo,
  pinduoduo: pinduoduoLogo,
  jd: jdLogo,
};

const PLATFORM_LOGO_ALT: Record<CpsPlatformKey, string> = {
  douyin: '抖音',
  taobao: '淘宝',
  pinduoduo: '拼多多',
  jd: '京东',
};

const SIZE_CLASSES: Record<PlatformBadgeSize, string> = {
  inline: 'inline-block w-[15px] h-[15px] rounded-[3.5px] align-[-2.5px] mr-1 shrink-0',
  sm: 'inline-block w-[16px] h-[16px] rounded-[4px] shrink-0',
  tile: 'inline-block w-[20px] h-[20px] rounded-[5.5px] shrink-0 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.32)]',
  md: 'inline-block w-[24px] h-[24px] rounded-[6.5px] shrink-0 shadow-[0_4px_10px_-3px_rgba(0,0,0,0.28)]',
};

/**
 * Official processed platform brand badge (128×128 transparent PNGs, tight-cropped & edge-matched)
 */
export const PlatformBrandBadge: React.FC<{
  platform: CpsPlatformKey;
  size?: PlatformBadgeSize;
  className?: string;
}> = ({ platform, size = 'inline', className = '' }) => (
  <img
    src={PLATFORM_LOGO_SRC[platform]}
    alt={PLATFORM_LOGO_ALT[platform]}
    draggable={false}
    decoding="async"
    className={`${SIZE_CLASSES[size]} object-contain select-none ${className}`}
  />
);

/**
 * Bottom navigation bar official platform icon (17×17px refined squircle):
 * - Active: vibrant full-color official logo with delicate elevation
 * - Inactive: cohesive monochrome treatment of the exact same official logo
 */
export const PlatformTabIcon: React.FC<{
  platform: CpsPlatformKey;
  active: boolean;
}> = ({ platform, active }) => (
  <img
    src={PLATFORM_LOGO_SRC[platform]}
    alt=""
    aria-hidden="true"
    draggable={false}
    decoding="async"
    className={`w-[17px] h-[17px] rounded-[4.5px] object-contain select-none pointer-events-none transition-all duration-200 ${
      active
        ? 'opacity-100 grayscale-0 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.28)]'
        : 'opacity-[0.5] grayscale contrast-[0.95]'
    }`}
  />
);

export const COINS_PER_YUAN = 1000;

export function calcRebateCoins(commissionYuan: number): number {
  return Math.round(commissionYuan * COINS_PER_YUAN);
}

/** Crisp Miniature 3D Gold Coin Icon for CPS Gold Rebates */
export const GoldCoinMicroIcon: React.FC<{ className?: string }> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
    <defs>
      <linearGradient id="cpsGoldOuter" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE985" />
        <stop offset="52%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
      <linearGradient id="cpsGoldInner" x1="6" y1="5" x2="18" y2="19" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="12" r="10.5" fill="url(#cpsGoldOuter)" />
    <circle
      cx="12"
      cy="12"
      r="7.8"
      fill="url(#cpsGoldInner)"
      stroke="#FFFBEB"
      strokeWidth="1"
      strokeOpacity="0.65"
    />
    <path
      d="M9.4 8.5 12 11.4l2.6-2.9M9.2 12.1h5.6M9.2 14.3h5.6M12 11.4v4.7"
      fill="none"
      stroke="#92400E"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
