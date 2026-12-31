import React, { useEffect, useMemo, useState } from 'react';
import { Copy, ExternalLink, Search, Ticket, X } from 'lucide-react';
import {
  CPS_PLATFORMS,
  CPS_PRODUCTS,
  type CpsPlatformKey,
  type CpsProductItem,
} from '../data/cpsProducts';
import {
  calcRebateCoins,
  COINS_PER_YUAN,
  GoldCoinMicroIcon,
  PlatformBrandBadge,
} from './PlatformLogos';
import { CpsSearchOverlay } from './CpsSearchOverlay';

export { calcRebateCoins, COINS_PER_YUAN, GoldCoinMicroIcon };

interface CpsMallPageProps {
  platform: CpsPlatformKey;
  onCopyText: (text: string, label: string) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  onDouyinDirectBuy?: (item: CpsProductItem, coins: number) => void;
  onGoMyCoins?: () => void;
  onSearchModeChange?: (open: boolean) => void;
}

/** Bespoke Glossy 3D Category Icon Tiles inspired by Flagship Douyin Mall King-Kong Grid */
interface DouyinCategoryTile {
  key: string;
  label: string;
  badge?: string;
  badgeTone?: 'rose' | 'orange';
  icon: React.ReactNode;
}

const DOUYIN_CATEGORY_TILES: DouyinCategoryTile[] = [
  {
    key: '全部',
    label: '全部',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatAllBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5F7E" />
            <stop offset="52%" stopColor="#FE2C55" />
            <stop offset="100%" stopColor="#D61340" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatAllBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.18" />
        <rect x="13" y="13" width="9.5" height="9.5" rx="3" fill="#FFFFFF" />
        <rect x="25.5" y="13" width="9.5" height="9.5" rx="3" fill="#FFE2EA" />
        <rect x="13" y="25.5" width="9.5" height="9.5" rx="3" fill="#FFE2EA" />
        <rect x="25.5" y="25.5" width="9.5" height="9.5" rx="3" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    key: '美妆',
    label: '美妆护肤',
    badge: '热榜',
    badgeTone: 'rose',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatBeautyBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF7AA8" />
            <stop offset="52%" stopColor="#F42E73" />
            <stop offset="100%" stopColor="#CE1456" />
          </linearGradient>
          <linearGradient id="dyCatBeautyGlass" x1="16" y1="14" x2="32" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#FFDCE7" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatBeautyBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.16" />
        <rect x="20.5" y="10.5" width="7" height="4.2" rx="1.5" fill="#FFE6EE" />
        <rect x="22" y="14.5" width="4" height="3" rx="1" fill="#FFF7FA" />
        <rect x="15.5" y="17.5" width="17" height="19.5" rx="6" fill="url(#dyCatBeautyGlass)" />
        <rect x="19" y="23" width="10" height="7" rx="2.4" fill="#FE2C66" fillOpacity="0.16" />
        <path d="M24 24.4l.8 1.6 1.7.25-1.25 1.2.3 1.7L24 28.3l-1.55.85.3-1.7-1.25-1.2 1.7-.25.8-1.6Z" fill="#FE2C55" />
      </svg>
    ),
  },
  {
    key: '数码',
    label: '数码影音',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatTechBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#52CCFF" />
            <stop offset="52%" stopColor="#2F7BFF" />
            <stop offset="100%" stopColor="#254EDB" />
          </linearGradient>
          <linearGradient id="dyCatTechIcon" x1="14" y1="12" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#DCEBFF" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatTechBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.18" />
        <path
          d="M14 25.5v-2a10 10 0 0 1 20 0v2"
          fill="none"
          stroke="url(#dyCatTechIcon)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <rect x="11.5" y="23.5" width="6.2" height="11.5" rx="3.1" fill="url(#dyCatTechIcon)" />
        <rect x="30.3" y="23.5" width="6.2" height="11.5" rx="3.1" fill="url(#dyCatTechIcon)" />
        <rect x="13.5" y="26.5" width="2.2" height="5.5" rx="1.1" fill="#2F7BFF" fillOpacity="0.35" />
        <rect x="32.3" y="26.5" width="2.2" height="5.5" rx="1.1" fill="#2F7BFF" fillOpacity="0.35" />
      </svg>
    ),
  },
  {
    key: '家居',
    label: '品质家居',
    badge: '热卖',
    badgeTone: 'orange',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatHomeBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFC745" />
            <stop offset="52%" stopColor="#FF8A1F" />
            <stop offset="100%" stopColor="#F15B1B" />
          </linearGradient>
          <linearGradient id="dyCatHomeIcon" x1="14" y1="13" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#FFF0DC" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatHomeBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.18" />
        <path
          d="M12.5 22.8 24 13.2l11.5 9.6v11.7a2.5 2.5 0 0 1-2.5 2.5H15a2.5 2.5 0 0 1-2.5-2.5V22.8Z"
          fill="url(#dyCatHomeIcon)"
        />
        <rect x="20.5" y="26" width="7" height="11" rx="3.2" fill="#FF7D1A" fillOpacity="0.26" />
        <circle cx="24" cy="21" r="2.2" fill="#FF7D1A" />
      </svg>
    ),
  },
  {
    key: '零食',
    label: '零食美食',
    badge: '直播价',
    badgeTone: 'rose',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatSnackBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF9663" />
            <stop offset="52%" stopColor="#FF4F4B" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
          <linearGradient id="dyCatSnackIcon" x1="15" y1="14" x2="33" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#FFE5E0" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatSnackBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.17" />
        <path d="M16 18.5c0-3.8 3.6-6.8 8-6.8s8 3 8 6.8" fill="#FFF7F4" />
        <rect x="13.5" y="18.5" width="21" height="4.2" rx="2.1" fill="#FFFFFF" />
        <path d="M15.8 23.2h16.4l-1.9 11.4a2.8 2.8 0 0 1-2.75 2.4h-7.1a2.8 2.8 0 0 1-2.75-2.4l-1.9-11.4Z" fill="url(#dyCatSnackIcon)" />
        <path d="M24 26.8c.95-1.15 2.9-.8 2.9.85 0 1.45-1.9 2.75-2.9 3.45-1-.7-2.9-2-2.9-3.45 0-1.65 1.95-2 2.9-.85Z" fill="#FE2C55" />
      </svg>
    ),
  },
  {
    key: '穿搭',
    label: '时尚穿搭',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatFashionBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#BD87FF" />
            <stop offset="52%" stopColor="#8B4CF6" />
            <stop offset="100%" stopColor="#6528D7" />
          </linearGradient>
          <linearGradient id="dyCatFashionIcon" x1="14" y1="15" x2="34" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#EFE5FF" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatFashionBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.18" />
        <path
          d="M19 19v-2.2a5 5 0 0 1 10 0V19"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <rect x="13" y="18.5" width="22" height="18" rx="5.5" fill="url(#dyCatFashionIcon)" />
        <path d="M20.2 24.5h7.6" stroke="#8B4CF6" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.45" />
      </svg>
    ),
  },
  {
    key: '运动',
    label: '运动户外',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatSportBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="52%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatSportBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.18" />
        <path
          d="M26.5 11.5 14.8 25.4h8.3l-1.6 11.1 11.7-13.9h-8.3l1.6-11.1Z"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    key: '百货',
    label: '日用百货',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatDailyBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="52%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#0E7490" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatDailyBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.18" />
        <rect x="13" y="19" width="22" height="16.5" rx="4.5" fill="#FFFFFF" />
        <path d="M18 19v-2.5a6 6 0 0 1 12 0V19" fill="none" stroke="#E0F7FA" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="24" cy="27.2" r="3" fill="#06B6D4" fillOpacity="0.35" />
      </svg>
    ),
  },
  {
    key: '母婴',
    label: '母婴好物',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatBabyBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDA4AF" />
            <stop offset="52%" stopColor="#FB7185" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatBabyBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.18" />
        <path
          d="M24 35.5c-5.4-3.7-11-8.2-11-13.6a6.4 6.4 0 0 1 11-4.3 6.4 6.4 0 0 1 11 4.3c0 5.4-5.6 9.9-11 13.6Z"
          fill="#FFFFFF"
        />
      </svg>
    ),
  },
  {
    key: '生鲜',
    label: '生鲜果蔬',
    icon: (
      <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
        <defs>
          <linearGradient id="dyCatFreshBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A3E635" />
            <stop offset="52%" stopColor="#65A30D" />
            <stop offset="100%" stopColor="#3F6212" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#dyCatFreshBg)" />
        <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.18" />
        <path
          d="M34 14c-10.5.5-18.5 7-19.5 18 4.2.5 8.6-.4 12.2-3 4.8-3.4 7.3-8.8 7.3-15Z"
          fill="#FFFFFF"
        />
        <path
          d="M15.5 32.5c3.5-4.5 7.8-8.2 13-11.2"
          fill="none"
          stroke="#65A30D"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
];

const TAOBAO_ALL_TILE: DouyinCategoryTile = {
  key: '全部',
  label: '全部',
  icon: (
    <svg viewBox="0 0 48 48" className="w-[40px] h-[40px]" aria-hidden="true">
      <defs>
        <linearGradient id="tbCatAllBg" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF9626" />
          <stop offset="52%" stopColor="#FF5500" />
          <stop offset="100%" stopColor="#E63600" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="42" height="42" rx="14" fill="url(#tbCatAllBg)" />
      <rect x="4.2" y="4.2" width="39.6" height="19" rx="12" fill="white" fillOpacity="0.2" />
      <rect x="13" y="13" width="9.5" height="9.5" rx="3" fill="#FFFFFF" />
      <rect x="25.5" y="13" width="9.5" height="9.5" rx="3" fill="#FFE8D6" />
      <rect x="13" y="25.5" width="9.5" height="9.5" rx="3" fill="#FFE8D6" />
      <rect x="25.5" y="25.5" width="9.5" height="9.5" rx="3" fill="#FFFFFF" />
    </svg>
  ),
};

const TAOBAO_CATEGORY_TILES: DouyinCategoryTile[] = [
  TAOBAO_ALL_TILE,
  ...DOUYIN_CATEGORY_TILES.slice(1).map((tile) => {
    if (tile.key === '美妆') {
      return { ...tile, badge: '天猫', badgeTone: 'rose' as const };
    }
    if (tile.key === '数码') {
      return { ...tile, badge: '百亿补', badgeTone: 'orange' as const };
    }
    if (tile.key === '家居') {
      return { ...tile, badge: undefined };
    }
    if (tile.key === '零食') {
      return { ...tile, badge: '热卖', badgeTone: 'orange' as const };
    }
    return tile;
  }),
];

const ProductCardImage: React.FC<{
  src: string;
  alt: string;
  tag?: string;
  dotClassName?: string;
}> = ({ src, alt, tag, dotClassName = 'from-[#FF2A5F] to-[#FF6A45]' }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className="aspect-square w-full bg-[#F6F3F3] overflow-hidden relative">
      {!failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#F7EFEF] to-[#EFE5E5] text-[#9A8F92] text-xs font-semibold">
          精选好物
        </div>
      )}
      {/* Whisper-soft bottom inner vignette bridging photo to crisp white card body */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/[0.035] to-transparent"
      />
      {tag && (
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-[3px] rounded-full bg-white/88 backdrop-blur-md border border-white/95 text-[#2C1E22] text-[9.5px] font-bold leading-none tracking-[0.01em] shadow-[0_4px_10px_-3px_rgba(22,24,35,0.18)]">
          <span
            aria-hidden="true"
            className={`w-[4.5px] h-[4.5px] rounded-full bg-gradient-to-br ${dotClassName} shrink-0`}
          />
          {tag}
        </span>
      )}
    </div>
  );
};

/** Format split price (e.g. 49.9 -> int '49', dec '.9') for authentic Douyin Mall typography */
function splitPrice(price: number): { intPart: string; decPart: string } {
  const raw = Number.isInteger(price) ? String(price) : price.toFixed(1);
  const [intPart, dec] = raw.split('.');
  return { intPart, decPart: dec ? `.${dec}` : '' };
}

export const CpsMallPage: React.FC<CpsMallPageProps> = ({
  platform,
  onCopyText,
  onToast,
  onDouyinDirectBuy,
  onSearchModeChange,
}) => {
  const meta = CPS_PLATFORMS[platform];
  const isTaobao = platform === 'taobao';
  const isPdd = platform === 'pinduoduo';
  const isJd = platform === 'jd';
  const categoryTiles = isTaobao ? TAOBAO_CATEGORY_TILES : DOUYIN_CATEGORY_TILES;
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [activeCategory, setActiveCategory] = useState('全部');
  const [selectedProduct, setSelectedProduct] = useState<CpsProductItem | null>(null);

  useEffect(() => {
    onSearchModeChange?.(isSearchMode);
    return () => {
      onSearchModeChange?.(false);
    };
  }, [isSearchMode, onSearchModeChange]);

  const items = useMemo(() => {
    return CPS_PRODUCTS.filter((p) => {
      if (p.platform !== platform) return false;
      if (activeCategory !== '全部' && p.category !== activeCategory) return false;
      return true;
    });
  }, [activeCategory, platform]);

  const jdBentoGroups = useMemo(() => {
    if (!isJd) return null;
    const allJd = CPS_PRODUCTS.filter((p) => p.platform === 'jd');
    return {
      subsidy: allJd.filter((p) => p.couponAmount > 0).slice(0, 2),
      nextDay: allJd.filter((p) => p.couponAmount === 0).slice(0, 2),
    };
  }, [isJd]);

  return (
    <div
      className={`min-h-full ${isSearchMode ? 'bg-[#F5F4F6]' : 'pb-[96px]'} ${
        !isSearchMode
          ? isJd
            ? 'bg-[#F4F5F7]'
            : isPdd
              ? 'bg-[#F5F4F4]'
              : isTaobao
                ? 'bg-[#F6F5F4]'
                : 'bg-[#F5F5F7]'
          : ''
      }`}
    >
      {isSearchMode ? (
        <CpsSearchOverlay
          initialPlatform={platform}
          onClose={() => setIsSearchMode(false)}
          onSelectProduct={(prod) => setSelectedProduct(prod)}
          onToast={onToast}
        />
      ) : (
        <>
        {/* Flagship Luminous Top Atmosphere (Douyin Rose / Taobao Apricot / PDD Scarlet / JD Cool Pearl-Crimson) */}
        <div
          className={`relative overflow-hidden px-3.5 pt-4 ${isPdd || isJd ? 'pb-2.5' : 'pb-3'} ${
            isJd
              ? 'bg-gradient-to-b from-[#FFE2E0] via-[#FFF4F3] to-[#F4F5F7]'
              : isPdd
                ? 'bg-gradient-to-b from-[#FFD8D6] via-[#FFECEB] to-[#F5F4F4]'
                : isTaobao
                  ? 'bg-gradient-to-b from-[#FFDCC6] via-[#FFF0E5] to-[#F6F5F4]'
                  : 'bg-gradient-to-b from-[#FFD4E0] via-[#FFE9EF] to-[#F5F5F7]'
          }`}
        >
          {/* Subtle Ambient Radial Glow */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full blur-xl ${
              isJd
                ? 'bg-[radial-gradient(circle,rgba(225,37,27,0.16),transparent_70%)]'
                : isPdd
                  ? 'bg-[radial-gradient(circle,rgba(224,46,36,0.2),transparent_70%)]'
                  : isTaobao
                    ? 'bg-[radial-gradient(circle,rgba(255,112,24,0.22),transparent_70%)]'
                    : 'bg-[radial-gradient(circle,rgba(255,95,135,0.22),transparent_70%)]'
            }`}
          />

          {/* Pure Clean Brand Header */}
          <div className="relative z-10 flex items-center gap-2 mb-3 px-0.5">
            <PlatformBrandBadge platform={platform} size="md" />
            <h1 className="text-[19px] font-black text-[#14171F] tracking-tight leading-none">
              {meta.name}
            </h1>
          </div>

          {/* Signature Brand-Bordered Search Entry Pill (Opens Dedicated Cross-Mall Search) */}
          <button
            type="button"
            onClick={() => setIsSearchMode(true)}
            aria-label={`进入${meta.name}搜索`}
            className={`relative z-10 w-full h-[40px] rounded-full bg-white border-[1.5px] pl-3.5 pr-1 flex items-center gap-2 text-left cursor-pointer active:scale-[0.99] transition-transform ${
              isJd
                ? 'border-[#E1251B] shadow-[0_6px_18px_-10px_rgba(225,37,27,0.24)]'
                : isPdd
                  ? 'border-[#E02E24] shadow-[0_6px_18px_-10px_rgba(224,46,36,0.28)]'
                  : isTaobao
                    ? 'border-[#FF5000] shadow-[0_6px_18px_-10px_rgba(255,80,0,0.26)]'
                    : 'border-[#FE2C55] shadow-[0_6px_18px_-10px_rgba(254,44,85,0.28)]'
            }`}
          >
            <Search className="w-[15px] h-[15px] text-[#8E7A80] shrink-0" strokeWidth={2.2} />
            <span className="flex-1 min-w-0 text-[12px] text-[#9C8B90] truncate">
              {meta.searchPlaceholder}
            </span>
            <span
              className={`h-[30px] px-4 rounded-full text-white text-[12px] font-bold tracking-[0.02em] whitespace-nowrap shrink-0 inline-flex items-center justify-center ${
                isJd
                  ? 'bg-gradient-to-r from-[#F02E24] to-[#D4180F] shadow-[0_4px_10px_-3px_rgba(225,37,27,0.5)]'
                  : isPdd
                    ? 'bg-gradient-to-r from-[#F0382E] to-[#D61E15] shadow-[0_4px_10px_-3px_rgba(224,46,36,0.52)]'
                    : isTaobao
                      ? 'bg-gradient-to-r from-[#FF7A00] to-[#FF4800] shadow-[0_4px_10px_-3px_rgba(255,80,0,0.5)]'
                      : 'bg-gradient-to-r from-[#FF2A5B] to-[#FE414D] shadow-[0_4px_10px_-3px_rgba(254,44,85,0.5)]'
              }`}
            >
              搜索
            </span>
          </button>

          {/* Category Navigation: JD Underlined Tabs | PDD Capsule Strip | Douyin & Taobao 2×5 3D Icon Grid */}
          {isJd ? (
            <div className="relative z-10 mt-3 -mx-0.5 px-1 flex items-center gap-4 overflow-x-auto no-scrollbar">
              {meta.categories.map((cat) => {
                const isSelected = activeCategory === cat;
                const displayLabel = cat === '全部' ? '推荐' : cat;
                const isHighlightGreen = cat === '数码' && !isSelected;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className="relative pb-2 pt-0.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <span
                      className={`text-[13px] leading-none transition-colors ${
                        isSelected
                          ? 'font-black text-[#E1251B]'
                          : isHighlightGreen
                            ? 'font-bold text-[#0A8A4B] hover:text-[#E1251B]'
                            : 'font-medium text-[#2A2F38] hover:text-[#E1251B]'
                      }`}
                    >
                      {displayLabel}
                    </span>
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-[3px] rounded-full bg-gradient-to-r from-[#FF4D42] to-[#E1251B]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ) : isPdd ? (
            <div className="relative z-10 mt-3 rounded-full bg-white/92 backdrop-blur-sm border border-white shadow-[0_8px_20px_-14px_rgba(224,46,36,0.2)] px-1.5 py-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
              {meta.categories.map((cat) => {
                const isSelected = activeCategory === cat;
                const displayLabel = cat === '全部' ? '精选' : cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`h-[28px] px-3.5 rounded-full text-[12px] whitespace-nowrap shrink-0 transition-all cursor-pointer active:scale-95 ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#F0382E] to-[#D81F16] text-white font-extrabold shadow-[0_4px_10px_-3px_rgba(224,46,36,0.48)]'
                        : 'text-[#2D2424] hover:text-[#E02E24] font-medium'
                    }`}
                  >
                    {displayLabel}
                  </button>
                );
              })}
            </div>
          ) : (
            /* Flagship 10-Category (2x5) 3D 品类导购栏 (First: 全部 + 9 Categories) */
            <div
              className={`relative z-10 mt-3 rounded-[20px] bg-white border border-white px-2.5 py-3.5 ${
                isTaobao
                  ? 'shadow-[0_10px_28px_-16px_rgba(31,22,20,0.14),0_2px_8px_-4px_rgba(255,80,0,0.08)]'
                  : 'shadow-[0_10px_28px_-16px_rgba(31,22,24,0.14),0_2px_8px_-4px_rgba(254,44,85,0.06)]'
              }`}
            >
              <div className="grid grid-cols-5 gap-x-1 gap-y-3">
                {categoryTiles.map((tile) => {
                  const isSelected = activeCategory === tile.key;
                  return (
                    <button
                      key={tile.key}
                      type="button"
                      onClick={() => setActiveCategory(tile.key)}
                      className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
                    >
                      <div className="relative">
                        <div
                          className={`rounded-[14px] p-[1.5px] transition-all ${
                            isSelected
                              ? isTaobao
                                ? 'ring-2 ring-[#FF5000] ring-offset-1 shadow-[0_8px_16px_-6px_rgba(255,80,0,0.38)] -translate-y-0.5'
                                : 'ring-2 ring-[#FE2C55] ring-offset-1 shadow-[0_8px_16px_-6px_rgba(254,44,85,0.38)] -translate-y-0.5'
                              : 'shadow-[0_6px_12px_-6px_rgba(31,22,24,0.18)] group-hover:-translate-y-0.5'
                          }`}
                        >
                          {tile.icon}
                        </div>
                        {tile.badge && (
                          <span
                            className={`absolute -top-1.5 -right-2 px-1.5 py-[1.5px] rounded-full text-[8.5px] font-extrabold text-white leading-none whitespace-nowrap ring-[1.5px] ring-white shadow-sm ${
                              tile.badgeTone === 'orange'
                                ? 'bg-gradient-to-r from-[#FF7D1A] to-[#FF4B2B]'
                                : 'bg-gradient-to-r from-[#FF2A5F] to-[#FF5647]'
                            }`}
                          >
                            {tile.badge}
                          </span>
                        )}
                      </div>
                      <span
                        className={`mt-1.5 text-[10.5px] leading-tight whitespace-nowrap transition-colors ${
                          isSelected
                            ? isTaobao
                              ? 'font-extrabold text-[#FF5000]'
                              : 'font-extrabold text-[#FE2C55]'
                            : isTaobao
                              ? 'font-medium text-[#2B2422] group-hover:text-[#FF5000]'
                              : 'font-medium text-[#2B2427] group-hover:text-[#FE2C55]'
                        }`}
                      >
                        {tile.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Product Feed: JD (Bento + Precision 2-Col) | PDD (Lightning 2-Col) | Taobao (1-Col Slanted) | Douyin (2-Col Editorial) */}
        {isJd ? (
          <>
            {/* Signature JD 2-Column Bento Spotlight (国家补贴 × 超级补贴 + 自营精选 · 次日达) */}
            {jdBentoGroups && activeCategory === '全部' && (
              <div className="px-3 pt-0.5 pb-2.5 grid grid-cols-2 gap-2.5">
                {/* Left Bento: National Subsidy */}
                <div className="rounded-[18px] bg-white border border-[#E8ECEF] p-2.5 shadow-[0_8px_22px_-16px_rgba(20,23,31,0.14)]">
                  <div className="flex items-baseline justify-between gap-1 px-0.5">
                    <span className="text-[12.5px] font-black text-[#14171F] tracking-tight truncate">
                      国家补贴
                    </span>
                    <span className="text-[9.5px] font-extrabold text-[#0A8A4B] whitespace-nowrap">
                      超级补贴
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {jdBentoGroups.subsidy.map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => setSelectedProduct(prod)}
                        className="group flex flex-col items-center text-center cursor-pointer active:scale-95 transition-transform"
                      >
                        <div className="w-full aspect-square rounded-[10px] overflow-hidden bg-[#F5F6F8] ring-1 ring-black/[0.04]">
                          <img
                            src={prod.image}
                            alt={prod.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-center text-[#E1251B] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] leading-none">
                          <span className="text-[9px] font-extrabold">¥</span>
                          <span className="text-[12.5px] font-black tracking-tight">
                            {prod.priceAfterCoupon}
                          </span>
                        </div>
                        <span className="mt-0.5 text-[8.5px] font-bold text-[#0A8A4B] leading-none">
                          补贴立减¥{prod.couponAmount}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right Bento: JD Self-Operated Next-Day */}
                <div className="rounded-[18px] bg-white border border-[#E8ECEF] p-2.5 shadow-[0_8px_22px_-16px_rgba(20,23,31,0.14)]">
                  <div className="flex items-baseline justify-between gap-1 px-0.5">
                    <span className="text-[12.5px] font-black text-[#14171F] tracking-tight truncate">
                      自营爆款
                    </span>
                    <span className="text-[9.5px] font-extrabold text-[#E1251B] whitespace-nowrap">
                      京东次日达
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {jdBentoGroups.nextDay.map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => setSelectedProduct(prod)}
                        className="group flex flex-col items-center text-center cursor-pointer active:scale-95 transition-transform"
                      >
                        <div className="w-full aspect-square rounded-[10px] overflow-hidden bg-[#F5F6F8] ring-1 ring-black/[0.04]">
                          <img
                            src={prod.image}
                            alt={prod.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-center text-[#E1251B] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] leading-none">
                          <span className="text-[9px] font-extrabold">¥</span>
                          <span className="text-[12.5px] font-black tracking-tight">
                            {prod.originalPrice}
                          </span>
                        </div>
                        <span className="mt-0.5 text-[8.5px] font-semibold text-[#6F7885] leading-none">
                          自营好价
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* JD Precision-Retail 2-Column Product Grid */}
            <div className="px-3 pt-0.5 grid grid-cols-2 gap-2.5">
              {items.length === 0 ? (
                <div className="col-span-2 py-16 text-center text-xs text-[#8A929E]">
                  当前筛选下暂无自营商品，试试切换分类或清空搜索词
                </div>
              ) : (
                items.map((item) => {
                  const hasCoupon = item.couponAmount > 0;
                  const displayPrice = hasCoupon ? item.priceAfterCoupon : item.originalPrice;
                  const { intPart, decPart } = splitPrice(displayPrice);
                  const rebateCoins = calcRebateCoins(item.commissionYuan);
                  const [firstPromise, secondPromise] = item.salesText.split(' · ');
                  const isNationalSubsidy = firstPromise === '国家补贴';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedProduct(item)}
                      className="group bg-white rounded-[16px] overflow-hidden text-left border border-[#E8ECEF] ring-1 ring-white shadow-[0_10px_24px_-16px_rgba(20,23,31,0.14),0_2px_6px_-2px_rgba(20,23,31,0.03)] hover:shadow-[0_14px_28px_-14px_rgba(225,37,27,0.18)] active:scale-[0.98] transition-all cursor-pointer flex flex-col"
                    >
                      <ProductCardImage src={item.image} alt={item.title} />

                      <div className="px-2.5 pt-2 pb-2.5 flex-1 flex flex-col bg-gradient-to-b from-white to-[#FCFDFF]">
                        {/* Title with Authentic JD Joy Logo + Optional Self-Operated Badge */}
                        <h2 className="text-[12.5px] font-bold text-[#14171F] leading-[1.38] tracking-[-0.01em] line-clamp-2 min-h-[34px]">
                          <PlatformBrandBadge platform="jd" size="inline" />
                          {item.tag && (
                            <span
                              className={`inline-flex items-center px-1.5 py-[2px] rounded-[4px] text-[9px] font-black leading-none mr-1 align-[1px] ${
                                item.tag === '自营'
                                  ? 'bg-[#E1251B] text-white'
                                  : 'bg-[#1D232E] text-white'
                              }`}
                            >
                              {item.tag}
                            </span>
                          )}
                          {item.title}
                        </h2>

                        {/* JD Logistics / National Subsidy Trust Line */}
                        <div className="mt-1 flex items-center gap-1 text-[10px] leading-none truncate">
                          <span
                            className={`font-semibold shrink-0 ${
                              isNationalSubsidy ? 'text-[#0A8A4B]' : 'text-[#2B5BD7]'
                            }`}
                          >
                            {firstPromise}
                          </span>
                          {secondPromise && (
                            <>
                              <span className="text-[#CBD1D8]" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[#7A828E] truncate">{secondPromise}</span>
                            </>
                          )}
                        </div>

                        {/* Sculpted Champagne-Gold Coin Rebate Ticket */}
                        <div className="mt-1.5 flex items-center">
                          <span className="inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] bg-gradient-to-r from-[#FFF8E2] via-[#FFFBF0] to-[#FFF1CC] border border-[#F6D38C]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.88)] leading-none whitespace-nowrap">
                            <GoldCoinMicroIcon className="w-[12px] h-[12px]" />
                            <span className="text-[9.5px] font-semibold text-[#B86812]">返</span>
                            <span className="text-[10.5px] font-extrabold text-[#9A4904] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] tracking-tight">
                              {rebateCoins.toLocaleString()}
                            </span>
                            <span className="text-[9.5px] font-semibold text-[#B86812]">金币</span>
                          </span>
                        </div>

                        {/* JD Precision Adaptive Price Row */}
                        <div className="mt-auto pt-2 flex items-baseline justify-between gap-1">
                          <div className="flex items-baseline min-w-0">
                            <div className="flex items-baseline text-[#E1251B] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                              <span className="text-[11px] font-extrabold mr-[1px]">¥</span>
                              <span className="text-[19px] font-black leading-none tracking-[-0.02em]">
                                {intPart}
                              </span>
                              {decPart && (
                                <span className="text-[12.5px] font-extrabold leading-none">
                                  {decPart}
                                </span>
                              )}
                            </div>
                            {hasCoupon && (
                              <span className="ml-1 text-[10px] text-[#9AA1AC] line-through tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] truncate">
                                ¥{item.originalPrice}
                              </span>
                            )}
                          </div>
                          {hasCoupon ? (
                            <span className="px-1.5 py-[2px] rounded-[5px] bg-[#FFF2F1] border border-[#FFCAC7] text-[#D41910] text-[9.5px] font-bold leading-none shrink-0 whitespace-nowrap tabular-nums">
                              券¥{item.couponAmount}
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-[#7A828E] shrink-0 whitespace-nowrap">
                              自营价
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </>
        ) : isPdd ? (
            <div className="px-3 pt-1 grid grid-cols-2 gap-2.5">
              {items.length === 0 ? (
                <div className="col-span-2 py-16 text-center text-xs text-[#9A8F92]">
                  当前筛选下暂无补贴商品，试试切换分类或清空搜索词
                </div>
              ) : (
                items.map((item) => {
                  const hasCoupon = item.couponAmount > 0;
                  const displayPrice = hasCoupon ? item.priceAfterCoupon : item.originalPrice;
                  const { intPart, decPart } = splitPrice(displayPrice);
                  const rebateCoins = calcRebateCoins(item.commissionYuan);
                  const [firstPromise, secondPromise] = item.salesText.split(' · ');
                  const tagStyle =
                    item.tag === '旗舰店'
                      ? 'bg-[#2B221D] text-[#F5D693]'
                      : item.tag === '产地直发'
                        ? 'bg-[#179948] text-white'
                        : item.tag === '秒杀'
                          ? 'bg-gradient-to-r from-[#FF5630] to-[#E02E24] text-white'
                          : 'bg-gradient-to-r from-[#E8362B] to-[#C81B12] text-white';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedProduct(item)}
                      className="group bg-white rounded-[16px] overflow-hidden text-left border border-[#EFE7E7] ring-1 ring-white shadow-[0_10px_24px_-15px_rgba(38,20,20,0.16),0_2px_6px_-2px_rgba(38,20,20,0.03)] hover:shadow-[0_14px_28px_-14px_rgba(224,46,36,0.22)] active:scale-[0.98] transition-all cursor-pointer flex flex-col"
                    >
                      {/* Clean Full-Bleed Studio Image */}
                      <ProductCardImage src={item.image} alt={item.title} />

                      <div className="px-2.5 pt-2 pb-2.5 flex-1 flex flex-col bg-gradient-to-b from-white to-[#FFFCFC]">
                        {/* Title with Authentic Pinduoduo Heart Logo + Inline Channel Tag */}
                        <h2 className="text-[12.5px] font-bold text-[#1A1313] leading-[1.38] tracking-[-0.01em] line-clamp-2 min-h-[34px]">
                          <PlatformBrandBadge platform="pinduoduo" size="inline" />
                          {item.tag && (
                            <span
                              className={`inline-flex items-center px-1.5 py-[2px] rounded-[4px] text-[9px] font-black leading-none mr-1 align-[1px] ${tagStyle}`}
                            >
                              {item.tag}
                            </span>
                          )}
                          {item.title}
                        </h2>

                        {/* Authentic Pinduoduo Green/Muted Service Assurance Line */}
                        <div className="mt-1 flex items-center gap-1 text-[10px] leading-none truncate">
                          <span className="font-semibold text-[#18984C] shrink-0">
                            {firstPromise}
                          </span>
                          {secondPromise && (
                            <>
                              <span className="text-[#C8BEBE]" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[#8E8181] truncate">{secondPromise}</span>
                            </>
                          )}
                        </div>

                        {/* Sculpted Champagne-Gold Coin Rebate Ticket */}
                        <div className="mt-1.5 flex items-center">
                          <span className="inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] bg-gradient-to-r from-[#FFF8E2] via-[#FFFBF0] to-[#FFF1CC] border border-[#F6D38C]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.88)] leading-none whitespace-nowrap">
                            <GoldCoinMicroIcon className="w-[12px] h-[12px]" />
                            <span className="text-[9.5px] font-semibold text-[#B86812]">返</span>
                            <span className="text-[10.5px] font-extrabold text-[#9A4904] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] tracking-tight">
                              {rebateCoins.toLocaleString()}
                            </span>
                            <span className="text-[9.5px] font-semibold text-[#B86812]">金币</span>
                          </span>
                        </div>

                        {/* Iconic Pinduoduo Lightning-Bolt Split Subsidy Price Bar */}
                        <div className="mt-auto pt-2">
                          {hasCoupon ? (
                            <div className="flex items-stretch h-[38px] rounded-[9px] overflow-hidden bg-[#FFF0EE] shadow-[0_4px_12px_-8px_rgba(224,46,36,0.45)]">
                              {/* Left Crimson Price Zone */}
                              <div className="flex-1 min-w-0 bg-gradient-to-r from-[#F0382C] to-[#DE2118] text-white pl-2 pr-0.5 py-1 flex flex-col justify-center">
                                <span className="text-[8.5px] font-semibold text-white/90 leading-none">
                                  补贴价
                                </span>
                                <div className="mt-[2px] flex items-baseline tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                                  <span className="text-[10px] font-extrabold mr-[1px] leading-none">
                                    ¥
                                  </span>
                                  <span className="text-[15.5px] font-black leading-none tracking-[-0.02em]">
                                    {intPart}
                                  </span>
                                  {decPart && (
                                    <span className="text-[10.5px] font-extrabold leading-none">
                                      {decPart}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Crisp Vector Lightning Bolt Separator */}
                              <svg
                                viewBox="0 0 14 38"
                                preserveAspectRatio="none"
                                className="w-[13px] h-full shrink-0 -mx-[1px]"
                                aria-hidden="true"
                              >
                                <polygon points="0,0 11,0 5,18 12,18 2,38 0,38" fill="#DE2118" />
                                <polyline
                                  points="11,0 5,18 12,18 2,38"
                                  fill="none"
                                  stroke="#FFFFFF"
                                  strokeWidth="1.6"
                                  strokeLinejoin="round"
                                />
                              </svg>

                              {/* Right Blush Instant-Discount Zone */}
                              <div className="bg-[#FFF0EE] pl-1 pr-2 flex items-center justify-center shrink-0">
                                <span className="text-[10.5px] font-black text-[#D81F16] whitespace-nowrap leading-none tabular-nums">
                                  立减{item.couponAmount}元
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between h-[38px] rounded-[9px] px-2.5 bg-gradient-to-r from-[#FFF1EF] via-[#FFF6F5] to-[#FFFCFB] border border-[#FFD6D2]">
                              <div className="flex items-baseline text-[#E02E24] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                                <span className="text-[10.5px] font-extrabold mr-[1px]">¥</span>
                                <span className="text-[17.5px] font-black leading-none tracking-[-0.02em]">
                                  {intPart}
                                </span>
                                {decPart && (
                                  <span className="text-[11.5px] font-extrabold leading-none">
                                    {decPart}
                                  </span>
                                )}
                              </div>
                              <span className="text-[9.5px] font-bold text-[#C82017] whitespace-nowrap leading-none">
                                补贴直降
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          ) : isTaobao ? (
            <div className="px-3 pt-1 flex flex-col gap-2.5">
              {items.length === 0 ? (
                <div className="py-16 text-center text-xs text-[#9A8F92]">
                  当前筛选下暂无商品，试试切换品类或清空搜索词
                </div>
              ) : (
                items.map((item) => {
                  const hasCoupon = item.couponAmount > 0;
                  const displayPrice = hasCoupon ? item.priceAfterCoupon : item.originalPrice;
                  const { intPart, decPart } = splitPrice(displayPrice);
                  const rebateCoins = calcRebateCoins(item.commissionYuan);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedProduct(item)}
                      className="group bg-white rounded-[18px] p-2.5 text-left border border-[#F1E8E4] ring-1 ring-white shadow-[0_10px_24px_-16px_rgba(38,24,18,0.16),0_2px_6px_-2px_rgba(38,24,18,0.03)] hover:shadow-[0_14px_28px_-14px_rgba(255,80,0,0.2)] active:scale-[0.985] transition-all cursor-pointer flex items-stretch gap-3"
                    >
                      {/* Left Square Studio Thumbnail (118×118px) */}
                      <div className="w-[118px] h-[118px] rounded-[14px] overflow-hidden shrink-0 bg-[#F7F3F1] ring-1 ring-black/[0.04]">
                        <img
                          src={item.image}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                        />
                      </div>

                      {/* Right Structured Deal Stack (Locked to 118px Height) */}
                      <div className="min-w-0 flex-1 min-h-[118px] flex flex-col justify-between py-[1px]">
                        {/* Top: Inline Tag + Title + Trust Line */}
                        <div className="min-w-0">
                          <h2 className="text-[13.5px] font-bold text-[#1A1311] leading-[1.36] tracking-[-0.01em] line-clamp-2">
                            <PlatformBrandBadge platform="taobao" size="inline" />
                            {item.tag && (
                              <span className="text-[#FF4500] font-black mr-1">{item.tag}</span>
                            )}
                            {item.title}
                          </h2>
                          <div className="mt-1 flex items-center gap-1 text-[10.5px] text-[#7D6E68] leading-none">
                            <svg
                              viewBox="0 0 16 16"
                              className="w-[11.5px] h-[11.5px] text-[#536475] shrink-0"
                              aria-hidden="true"
                            >
                              <path
                                d="M8 1.5 2.5 3.6v4c0 3.3 2.3 5.8 5.5 6.9 3.2-1.1 5.5-3.6 5.5-6.9v-4L8 1.5Z"
                                fill="currentColor"
                                fillOpacity="0.16"
                                stroke="currentColor"
                                strokeWidth="1.3"
                                strokeLinejoin="round"
                              />
                              <path
                                d="m5.6 8 1.6 1.6 3.2-3.2"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.35"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span className="truncate">{item.shopName} · 极速退款</span>
                          </div>
                        </div>

                        {/* Bottom: Rebate & Split Coupon Row + Slanted Taobao Price Comparison Bar */}
                        <div className="mt-auto pt-1.5 flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Sculpted Champagne-Gold Coin Rebate Ticket */}
                            <span className="inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] bg-gradient-to-r from-[#FFF8E2] via-[#FFFBF0] to-[#FFF1CC] border border-[#F6D38C]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.88)] leading-none whitespace-nowrap">
                              <GoldCoinMicroIcon className="w-[12px] h-[12px]" />
                              <span className="text-[9.5px] font-semibold text-[#B86812]">返</span>
                              <span className="text-[10.5px] font-extrabold text-[#9A4904] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] tracking-tight">
                                {rebateCoins.toLocaleString()}
                              </span>
                              <span className="text-[9.5px] font-semibold text-[#B86812]">金币</span>
                            </span>

                            {/* Iconic Taobao Dark-Red Split Discount Badge (Only for Coupon Items) */}
                            {hasCoupon && (
                              <span className="inline-flex items-center h-[19px] rounded-[5px] overflow-hidden text-[9.5px] font-extrabold leading-none whitespace-nowrap tabular-nums shrink-0 shadow-[0_2px_6px_-2px_rgba(255,54,33,0.28)]">
                                <span className="h-full px-1.5 bg-[#1F1815] text-white flex items-center">
                                  立减
                                </span>
                                <span className="h-full px-1.5 bg-gradient-to-r from-[#FF4D1A] to-[#FF2E3B] text-white flex items-center font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                                  {item.couponAmount}元
                                </span>
                              </span>
                            )}
                          </div>

                          {/* Iconic Taobao Slanted Price Comparison Bar */}
                          {hasCoupon ? (
                            <div className="flex items-stretch h-[36px] rounded-[10px] overflow-hidden bg-gradient-to-r from-[#FFF1EB] via-[#FFF7F3] to-[#FFFCFA] border border-[#FFE0D4]/85">
                              {/* Left Muted Pre-Discount Zone */}
                              <div className="bg-[#F0EDEC] pl-2.5 pr-1 flex flex-col items-center justify-center shrink-0 min-w-[54px]">
                                <span className="text-[10.5px] font-bold text-[#8A807C] line-through leading-none tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                                  ¥{item.originalPrice}
                                </span>
                                <span className="text-[8.5px] font-medium text-[#9A908C] leading-none mt-[3px]">
                                  优惠前
                                </span>
                              </div>
                              {/* Crisp Anti-Aliased Diagonal Slant Divider */}
                              <svg
                                viewBox="0 0 12 36"
                                preserveAspectRatio="none"
                                className="w-[10px] h-full shrink-0 -ml-[1px]"
                                aria-hidden="true"
                              >
                                <polygon points="0,0 12,0 2,36 0,36" fill="#F0EDEC" />
                              </svg>
                              {/* Right Highlighted After-Coupon Zone */}
                              <div className="flex-1 min-w-0 flex items-baseline gap-1 pl-1.5 pr-2 self-center">
                                <div className="flex items-baseline text-[#FF3B1F] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                                  <span className="text-[11px] font-extrabold mr-[1px]">¥</span>
                                  <span className="text-[19px] font-black leading-none tracking-[-0.02em]">
                                    {intPart}
                                  </span>
                                  {decPart && (
                                    <span className="text-[12.5px] font-extrabold leading-none">
                                      {decPart}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10.5px] font-bold text-[#FF3B1F] whitespace-nowrap leading-none">
                                  券后价
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between h-[36px] rounded-[10px] px-2.5 bg-gradient-to-r from-[#FFF3EA] via-[#FFF8F2] to-[#FFFCFA] border border-[#FFE3D0]/85">
                              <div className="flex items-baseline gap-1.5">
                                <div className="flex items-baseline text-[#FF5000] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                                  <span className="text-[11px] font-extrabold mr-[1px]">¥</span>
                                  <span className="text-[19px] font-black leading-none tracking-[-0.02em]">
                                    {intPart}
                                  </span>
                                  {decPart && (
                                    <span className="text-[12.5px] font-extrabold leading-none">
                                      {decPart}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10.5px] font-semibold text-[#A8724F] whitespace-nowrap leading-none">
                                  淘宝现价
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          ) : (
            /* Ultra-Crisp 2-Column Pure CPS Douyin Waterfall Grid (Finalized) */
            <div className="px-3 pt-1 grid grid-cols-2 gap-2.5">
              {items.length === 0 ? (
                <div className="col-span-2 py-16 text-center text-xs text-[#9A8F92]">
                  当前筛选下暂无商品，试试切换品类或清空搜索词
                </div>
              ) : (
                items.map((item) => {
                  const hasCoupon = item.couponAmount > 0;
                  const displayPrice = hasCoupon ? item.priceAfterCoupon : item.originalPrice;
                  const { intPart, decPart } = splitPrice(displayPrice);
                  const rebateCoins = calcRebateCoins(item.commissionYuan);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedProduct(item)}
                      className="group bg-white rounded-[16px] overflow-hidden text-left border border-[#F0EAEB] ring-1 ring-white shadow-[0_10px_24px_-14px_rgba(31,22,24,0.16),0_2px_6px_-2px_rgba(31,22,24,0.04)] hover:shadow-[0_14px_28px_-14px_rgba(254,44,85,0.2)] active:scale-[0.98] transition-all cursor-pointer flex flex-col"
                    >
                      <ProductCardImage
                        src={item.image}
                        alt={item.title}
                        tag={item.tag}
                        dotClassName="from-[#FF2A5F] to-[#FF6A45]"
                      />
                      <div className="px-2.5 pt-2.5 pb-2.5 flex-1 flex flex-col bg-gradient-to-b from-white to-[#FFFCFD]">
                        <h2 className="text-[12.5px] font-semibold text-[#1E171A] leading-[1.42] tracking-[-0.01em] line-clamp-2 min-h-[35px]">
                          <PlatformBrandBadge platform="douyin" size="inline" />
                          {item.title}
                        </h2>

                        {/* Sculpted Champagne-Gold Coin Rebate Ticket Badge */}
                        <div className="mt-2 flex items-center">
                          <span className="inline-flex items-center gap-1 px-2 py-[3px] rounded-[7px] bg-gradient-to-r from-[#FFF8E2] via-[#FFFBF0] to-[#FFF1CC] border border-[#F6D38C]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.88)] leading-none whitespace-nowrap">
                            <GoldCoinMicroIcon className="w-[12.5px] h-[12.5px]" />
                            <span className="text-[9.5px] font-semibold text-[#B86812]">返</span>
                            <span className="text-[10.5px] font-extrabold text-[#9A4904] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] tracking-tight">
                              {rebateCoins.toLocaleString()}
                            </span>
                            <span className="text-[9.5px] font-semibold text-[#B86812]">金币</span>
                          </span>
                        </div>

                        {/* Adaptive Price Row: Coupon (After-Coupon + Original + Soft Coupon Tag) vs No-Coupon (Clean Price Only) */}
                        <div className="mt-auto pt-2.5 flex items-baseline justify-between gap-1.5">
                          <div className="flex items-baseline min-w-0">
                            <div className="flex items-baseline text-[#FE2C55] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                              <span className="text-[11px] font-extrabold mr-[1px]">¥</span>
                              <span className="text-[19px] font-black leading-none tracking-[-0.02em]">
                                {intPart}
                              </span>
                              {decPart && (
                                <span className="text-[12.5px] font-extrabold leading-none">
                                  {decPart}
                                </span>
                              )}
                            </div>
                            {hasCoupon && (
                              <span className="ml-1 text-[10px] text-[#A89CA0] line-through tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] truncate">
                                ¥{item.originalPrice}
                              </span>
                            )}
                          </div>
                          {hasCoupon && (
                            <span className="px-1.5 py-[2px] rounded-[5px] bg-[#FFF1F4] border border-[#FFD3DF] text-[#E61E4D] text-[9.5px] font-bold leading-none shrink-0 whitespace-nowrap tabular-nums">
                              券¥{item.couponAmount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      {/* Adaptive Product Detail Bottom Sheet (Always matches selectedProduct.platform even across search tabs) */}
      {selectedProduct && (() => {
        const detailPlatform = selectedProduct.platform;
        const detailMeta = CPS_PLATFORMS[detailPlatform];
        const dIsJd = detailPlatform === 'jd';
        const dIsPdd = detailPlatform === 'pinduoduo';
        const dIsTaobao = detailPlatform === 'taobao';
        const hasCoupon = selectedProduct.couponAmount > 0;
        const rebateCoins = calcRebateCoins(selectedProduct.commissionYuan);
        const finalPrice = hasCoupon
          ? selectedProduct.priceAfterCoupon
          : selectedProduct.originalPrice;
        const { intPart, decPart } = splitPrice(finalPrice);

        return (
          <div
            className="fixed inset-0 z-50 bg-[#141118]/52 backdrop-blur-[5px] flex items-end justify-center"
            onClick={() => setSelectedProduct(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="商品详情"
              onClick={(e) => e.stopPropagation()}
              className="relative w-full sm:max-w-[420px] overflow-hidden bg-[#FFFEFE] rounded-t-[30px] ring-1 ring-inset ring-white shadow-[0_-24px_60px_-14px_rgba(20,17,24,0.34)] animate-sheet-up max-h-[85vh] overflow-y-auto no-scrollbar"
            >
              {/* Soft porcelain atmospheric top sheen (Douyin Rose / Taobao Apricot / PDD Scarlet / JD Pearl-Crimson) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 h-32 ${
                  dIsJd
                    ? 'bg-[radial-gradient(ellipse_90%_75%_at_50%_-10%,rgba(255,212,210,0.58)_0%,rgba(255,243,242,0.22)_52%,rgba(255,255,255,0)_100%)]'
                    : dIsPdd
                      ? 'bg-[radial-gradient(ellipse_90%_75%_at_50%_-10%,rgba(255,210,208,0.62)_0%,rgba(255,242,241,0.22)_52%,rgba(255,255,255,0)_100%)]'
                      : dIsTaobao
                        ? 'bg-[radial-gradient(ellipse_90%_75%_at_50%_-10%,rgba(255,214,182,0.62)_0%,rgba(255,244,236,0.22)_52%,rgba(255,255,255,0)_100%)]'
                        : 'bg-[radial-gradient(ellipse_90%_75%_at_50%_-10%,rgba(255,222,233,0.62)_0%,rgba(255,244,247,0.22)_52%,rgba(255,255,255,0)_100%)]'
                }`}
              />

              <div className="relative px-5 pt-3.5 pb-[max(24px,calc(env(safe-area-inset-bottom)+18px))]">
                {/* Drag Handle */}
                <div className="w-10 h-[4px] bg-[#E5D7DC] rounded-full mx-auto mb-4" />

                {/* Floating Close Button (decoupled from product row alignment) */}
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  aria-label="关闭"
                  className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center cursor-pointer group z-10"
                >
                  <span className="w-7 h-7 rounded-full bg-[#F5EEF0]/95 group-hover:bg-[#ECE1E5] text-[#8E7B82] flex items-center justify-center transition-colors">
                    <X className="w-3.5 h-3.5 stroke-[2.2]" />
                  </span>
                </button>

                {/* Product Header Row — Strictly Top & Bottom Aligned (104px × 104px) */}
                <div className="flex items-stretch gap-3.5">
                  {/* Framed Studio Product Thumbnail */}
                  <div className="w-[104px] h-[104px] p-[3px] rounded-[20px] bg-white shrink-0 shadow-[0_12px_26px_-12px_rgba(31,20,24,0.24),0_0_0_1px_rgba(236,222,228,0.9)]">
                    <div className="w-full h-full rounded-[17px] overflow-hidden bg-[#F6F2F3]">
                      <img
                        src={selectedProduct.image}
                        alt={selectedProduct.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Product Title, Shop & Price Stack — Locked to Thumbnail Height */}
                  <div className="min-w-0 flex-1 min-h-[104px] flex flex-col justify-between py-[2px]">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0 pr-7">
                        <PlatformBrandBadge platform={detailPlatform} size="sm" />
                        <p className="text-[11.5px] font-medium text-[#8A787F] leading-none truncate">
                          {detailMeta.name} · {selectedProduct.shopName}
                        </p>
                      </div>

                      <h3 className="text-[14.5px] font-bold text-[#1A1316] leading-[1.38] mt-1.5 line-clamp-2 tracking-[-0.01em]">
                        <PlatformBrandBadge platform={detailPlatform} size="inline" />
                        {selectedProduct.title}
                      </h3>
                    </div>

                    <div className="flex items-baseline gap-2 flex-wrap leading-none">
                      <div
                        className="flex items-baseline tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]"
                        style={{ color: detailMeta.accentColor }}
                      >
                        <span className="text-[13px] font-extrabold mr-[1px] leading-none">¥</span>
                        <span className="text-[26px] font-black leading-none tracking-[-0.03em]">
                          {intPart}
                        </span>
                        {decPart && (
                          <span className="text-[15px] font-extrabold leading-none">{decPart}</span>
                        )}
                      </div>

                      {hasCoupon ? (
                        <div className="flex items-baseline gap-1.5 leading-none">
                          <span
                            className={`text-[11px] font-bold tracking-[0.01em] leading-none ${
                              dIsJd
                                ? 'text-[#D41910]'
                                : dIsPdd
                                  ? 'text-[#D81F16]'
                                  : dIsTaobao
                                    ? 'text-[#E04300]'
                                    : 'text-[#E11D48]'
                            }`}
                          >
                            {dIsPdd ? '补贴价' : '券后价'}
                          </span>
                          <span className="text-[12px] text-[#A99CA0] line-through tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] leading-none">
                            ¥{selectedProduct.originalPrice}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11.5px] font-medium text-[#9A8A90] leading-none">
                          {dIsJd
                            ? '京东自营价'
                            : dIsPdd
                              ? '百亿补贴价'
                              : `${detailMeta.schemeLabel}现价`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Hairline divider separating product identity from rewards */}
                <div className="my-4 h-px bg-gradient-to-r from-transparent via-[#F1E4E9] to-transparent" />

                {/* Sculpted Adaptive Benefit Card (Coupon + Coins OR Pure Coins) */}
                {hasCoupon ? (
                  <div
                    className={`relative rounded-[20px] overflow-hidden border border-[#F5DFC2] shadow-[0_8px_22px_-14px_rgba(180,98,38,0.22),inset_0_1px_0_rgba(255,255,255,0.92)] grid grid-cols-2 ${
                      dIsJd || dIsPdd
                        ? 'bg-gradient-to-r from-[#FFF3F2] via-[#FFF9F2] to-[#FFF8E6]'
                        : dIsTaobao
                          ? 'bg-gradient-to-r from-[#FFF4EC] via-[#FFF9F1] to-[#FFF8E6]'
                          : 'bg-gradient-to-r from-[#FFF5F7] via-[#FFF9F2] to-[#FFF8E6]'
                    }`}
                  >
                    {/* Ticket semicircle punch notches along center seam */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[-6px] left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#FFFEFE] border border-[#F5DFC2]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-[-6px] left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#FFFEFE] border border-[#F5DFC2]"
                    />

                    {/* Left Chamber: Exclusive Coupon / Subsidy */}
                    <div className="relative py-3.5 px-4 flex flex-col items-center justify-center border-r border-dashed border-[#F0D3B8]">
                      <span
                        className={`text-[11px] font-semibold leading-none ${
                          dIsJd || dIsPdd
                            ? 'text-[#A84F4A]'
                            : dIsTaobao
                              ? 'text-[#A86238]'
                              : 'text-[#A46072]'
                        }`}
                      >
                        {dIsJd ? '京东补贴券' : dIsPdd ? '补贴立减券' : '专属优惠券'}
                      </span>
                      <div
                        className={`mt-1.5 h-[26px] inline-flex items-baseline justify-center gap-0.5 tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] ${
                          dIsJd
                            ? 'text-[#E1251B]'
                            : dIsPdd
                              ? 'text-[#E02E24]'
                              : dIsTaobao
                                ? 'text-[#FF5000]'
                                : 'text-[#E61E4D]'
                        }`}
                      >
                        <span className="text-[13px] font-extrabold leading-none">¥</span>
                        <span className="text-[23px] font-black leading-none tracking-tight">
                          {selectedProduct.couponAmount}
                        </span>
                      </div>
                    </div>

                    {/* Right Chamber: Expected Gold Coins */}
                    <div className="relative py-3.5 px-4 flex flex-col items-center justify-center">
                      <span className="text-[11px] font-semibold text-[#966A36] leading-none">
                        下单预计返金币
                      </span>
                      <div className="mt-1.5 h-[26px] inline-flex items-center justify-center gap-1.5 tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] text-[#C86B09]">
                        <GoldCoinMicroIcon className="w-[18px] h-[18px] shrink-0 drop-shadow-[0_2px_4px_rgba(217,119,6,0.28)]" />
                        <span className="text-[23px] font-black leading-none tracking-tight">
                          {rebateCoins.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="relative rounded-[20px] border border-[#F5DFAF] bg-gradient-to-r from-[#FFF9EB] via-[#FFFBF0] to-[#FFF4D9] px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_8px_22px_-14px_rgba(180,104,20,0.24),inset_0_1px_0_rgba(255,255,255,0.94)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-gradient-to-b from-[#FFF2C8] to-[#FFE194] border border-[#F5CF74] shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] flex items-center justify-center shrink-0">
                        <GoldCoinMicroIcon className="w-[17px] h-[17px]" />
                      </span>
                      <span className="text-[13px] font-bold text-[#7A4B14] leading-none truncate">
                        下单预计返金币
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1 tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif] text-[#C86B09] shrink-0">
                      <span className="text-[22px] font-black leading-none tracking-tight">
                        +{rebateCoins.toLocaleString()}
                      </span>
                      <span className="text-[12px] font-bold text-[#9A6522] leading-none translate-y-[1px]">
                        金币
                      </span>
                    </div>
                  </div>
                )}

                {/* Adaptive Dual Bottom CTAs (Weighted Primary Anchor) */}
                <div className="mt-5 grid grid-cols-[1fr_1.32fr] gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onCopyText(
                        selectedProduct.shareCode,
                        hasCoupon
                          ? dIsJd
                            ? '京东券口令'
                            : dIsPdd
                              ? '拼多多补贴口令'
                              : dIsTaobao
                                ? '淘宝券口令'
                                : '抖音券口令'
                          : dIsJd
                            ? '京东口令'
                            : dIsPdd
                              ? '拼多多商品口令'
                              : dIsTaobao
                                ? '淘口令'
                                : '商品口令'
                      );
                    }}
                    className={`min-h-[48px] px-3 rounded-full text-[13px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-all ${
                      hasCoupon
                        ? dIsJd || dIsPdd
                          ? 'bg-gradient-to-b from-[#FFF6F5] to-[#FFEAE8] hover:to-[#FFE0DD] border border-[#FFC8C4] text-[#D41910] shadow-[0_4px_12px_-6px_rgba(225,37,27,0.22),inset_0_1px_0_rgba(255,255,255,0.9)]'
                          : dIsTaobao
                            ? 'bg-gradient-to-b from-[#FFF7F2] to-[#FFECE0] hover:to-[#FFE2D1] border border-[#FFCEB0] text-[#E04300] shadow-[0_4px_12px_-6px_rgba(255,80,0,0.22),inset_0_1px_0_rgba(255,255,255,0.9)]'
                            : 'bg-gradient-to-b from-[#FFF6F8] to-[#FFEBEF] hover:to-[#FFE2E9] border border-[#FFCBD9] text-[#D81B45] shadow-[0_4px_12px_-6px_rgba(216,27,69,0.22),inset_0_1px_0_rgba(255,255,255,0.9)]'
                        : 'bg-gradient-to-b from-[#F8F5F6] to-[#F0EAEB] hover:to-[#E8DFE2] border border-[#E6DDE0] text-[#241B1E] shadow-[0_4px_12px_-6px_rgba(36,27,30,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]'
                    }`}
                  >
                    {hasCoupon ? (
                      <>
                        <Ticket className="w-3.5 h-3.5 shrink-0" />
                        复制券口令
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        {dIsJd ? '复制京东口令' : dIsTaobao ? '复制淘口令' : '复制商品口令'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedProduct;
                      setSelectedProduct(null);
                      if (onDouyinDirectBuy) {
                        onDouyinDirectBuy(target, rebateCoins);
                      } else {
                        onToast(
                          `正在跳转 ${detailMeta.schemeLabel} ${hasCoupon ? '领券下单' : '购买'}，下单后立返 ${rebateCoins.toLocaleString()} 金币！`,
                          'success'
                        );
                      }
                    }}
                    className={`min-h-[48px] px-4 rounded-full text-white text-[13.5px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-all ${
                      dIsJd
                        ? 'bg-gradient-to-r from-[#F22E24] via-[#E1251B] to-[#C4160D] shadow-[0_12px_24px_-10px_rgba(225,37,27,0.58),inset_0_1px_1px_rgba(255,255,255,0.36)]'
                        : dIsPdd
                          ? 'bg-gradient-to-r from-[#F23A2F] via-[#E02E24] to-[#C81E15] shadow-[0_12px_24px_-10px_rgba(224,46,36,0.58),inset_0_1px_1px_rgba(255,255,255,0.36)]'
                          : dIsTaobao
                            ? 'bg-gradient-to-r from-[#FF7A00] via-[#FF5000] to-[#FF3B00] shadow-[0_12px_24px_-10px_rgba(255,80,0,0.58),inset_0_1px_1px_rgba(255,255,255,0.38)]'
                            : 'bg-gradient-to-r from-[#FF1F57] via-[#FE3358] to-[#FF564A] shadow-[0_12px_24px_-10px_rgba(254,44,85,0.6),inset_0_1px_1px_rgba(255,255,255,0.38)]'
                    }`}
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    {hasCoupon
                      ? dIsJd
                        ? '领券去京东买'
                        : dIsPdd
                          ? '领券去拼多多'
                          : dIsTaobao
                            ? '领券去淘宝买'
                            : '领券去抖音买'
                      : dIsJd
                        ? '立即去京东买'
                        : dIsPdd
                          ? '去拼多多下单'
                          : dIsTaobao
                            ? '立即去淘宝买'
                            : '立即去抖音买'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
