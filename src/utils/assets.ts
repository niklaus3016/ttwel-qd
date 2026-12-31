import wxAvatarShiba from '../assets/images/wx_avatar_shiba_1798451768732.jpg';
import wxAvatarAnimeGirl from '../assets/images/wx_avatar_anime_girl_1798451768344.jpg';
import wxAvatarOrangeCat from '../assets/images/wx_avatar_orange_cat_1798451768807.jpg';
import wxAvatarMountain from '../assets/images/wx_avatar_mountain_sunrise_1798451767696.jpg';
import wxAvatarCafeLatte from '../assets/images/wx_avatar_cafe_latte_1798451767547.jpg';
import wxAvatarSunsetSea from '../assets/images/wx_avatar_sunset_sea_1798451768960.jpg';

export const APP_ICON_520 = '/src/assets/images/app_icon_520_1797765991200.jpg';

export const WECHAT_AVATAR_POOL = [
  wxAvatarShiba,
  wxAvatarAnimeGirl,
  wxAvatarOrangeCat,
  wxAvatarMountain,
  wxAvatarCafeLatte,
  wxAvatarSunsetSea,
] as const;

export interface WeChatProfile {
  uid: string;
  nickname: string;
  avatarUrl: string;
  avatarText: string;
  avatarColor: string;
}

const WECHAT_PROFILE_STORAGE_KEY = 'tt520_wechat_profile';
const DEFAULT_WECHAT_PROFILE: WeChatProfile = {
  uid: '10086',
  nickname: '橘子海',
  avatarUrl: wxAvatarSunsetSea,
  avatarText: '橘',
  avatarColor: '#E11D48',
};

function loadStoredWeChatProfile(): WeChatProfile {
  try {
    const raw = localStorage.getItem(WECHAT_PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WeChatProfile>;
      if (parsed && parsed.uid && parsed.nickname) {
        return {
          ...DEFAULT_WECHAT_PROFILE,
          ...parsed,
          avatarUrl: parsed.avatarUrl || DEFAULT_WECHAT_PROFILE.avatarUrl,
          avatarText: parsed.nickname.slice(0, 1) || DEFAULT_WECHAT_PROFILE.avatarText,
          avatarColor: parsed.avatarColor || DEFAULT_WECHAT_PROFILE.avatarColor,
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_WECHAT_PROFILE };
}

/** 当前登录用户资料（登录后由 applyWeChatProfile 更新并持久化） */
export const MY_WECHAT_PROFILE: WeChatProfile = loadStoredWeChatProfile();

export function applyWeChatProfile(profile: {
  uid: string;
  nickname: string;
  avatarUrl?: string;
}): void {
  const nickname = (profile.nickname || '').trim() || DEFAULT_WECHAT_PROFILE.nickname;
  MY_WECHAT_PROFILE.uid = profile.uid || DEFAULT_WECHAT_PROFILE.uid;
  MY_WECHAT_PROFILE.nickname = nickname;
  MY_WECHAT_PROFILE.avatarUrl = profile.avatarUrl || getWeChatAvatarSrc(profile.uid);
  MY_WECHAT_PROFILE.avatarText = nickname.slice(0, 1) || '微';
  MY_WECHAT_PROFILE.avatarColor = '#E11D48';
  try {
    localStorage.setItem(WECHAT_PROFILE_STORAGE_KEY, JSON.stringify({ ...MY_WECHAT_PROFILE }));
  } catch {
    // Ignore storage errors
  }
}

export function clearWeChatProfile(): void {
  Object.assign(MY_WECHAT_PROFILE, DEFAULT_WECHAT_PROFILE);
  try {
    localStorage.removeItem(WECHAT_PROFILE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

const WECHAT_AVATAR_BY_UID: Record<string, string> = {
  '2001': wxAvatarShiba,
  '2002': wxAvatarAnimeGirl,
  '2003': wxAvatarMountain,
  '2004': wxAvatarCafeLatte,
  '2005': wxAvatarOrangeCat,
  '10086': wxAvatarSunsetSea,
  '3088': wxAvatarAnimeGirl,
  '5266': wxAvatarMountain,
  '6618': wxAvatarOrangeCat,
  '3001': wxAvatarShiba,
  '3002': wxAvatarCafeLatte,
  '3003': wxAvatarSunsetSea,
  '4001': wxAvatarCafeLatte,
  '4002': wxAvatarAnimeGirl,
  '4519': wxAvatarOrangeCat,
};

export function getWeChatAvatarSrc(uid: string): string {
  const direct = WECHAT_AVATAR_BY_UID[uid];
  if (direct) return direct;
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return WECHAT_AVATAR_POOL[hash % WECHAT_AVATAR_POOL.length];
}

export const MATRIX_ICON_MAP: Record<
  'weather' | 'steps' | 'novel' | 'clean',
  { src: string; scaleClass: string; fallbackBg: string; label: string }
> = {
  weather: {
    src: '/src/assets/images/matrix_weather_1797765991014.jpg',
    scaleClass: 'scale-[1.46]',
    fallbackBg: 'from-sky-400 to-blue-500',
    label: '天',
  },
  steps: {
    src: '/src/assets/images/matrix_steps_1797765992394.jpg',
    scaleClass: 'scale-[1.46]',
    fallbackBg: 'from-emerald-400 to-teal-600',
    label: '步',
  },
  novel: {
    src: '/src/assets/images/matrix_novel_1797765994116.jpg',
    scaleClass: 'scale-[1.44]',
    fallbackBg: 'from-amber-400 to-orange-500',
    label: '书',
  },
  clean: {
    src: '/src/assets/images/matrix_clean_1797765993887.jpg',
    scaleClass: 'scale-[1.68]',
    fallbackBg: 'from-cyan-400 to-teal-500',
    label: '净',
  },
};

export const CPS_PRODUCT_IMAGES = {
  serum: '/src/assets/images/cps_skincare_serum_1798295703128.jpg',
  earbuds: '/src/assets/images/cps_wireless_earbuds_1798295701706.jpg',
  coffee: '/src/assets/images/cps_coffee_maker_1798295702325.jpg',
  snacks: '/src/assets/images/cps_snacks_box_1798295702543.jpg',
  tote: '/src/assets/images/cps_canvas_tote_1798295702423.jpg',
  hairDryer: '/src/assets/images/cps_hair_dryer_1798295701834.jpg',
} as const;
