import React, { useEffect, useId, useRef, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import {
  formatBpsPercent,
  formatCountdown,
  formatRemainingBps,
  resolveProgressFull,
  type HomeStateResponse,
  type TaskStatus,
} from '../types/prd';
import { APP_ICON_520 } from '../utils/assets';
import { isNativeAndroid } from '../utils/nativeBridge';

interface ProgressHubProps {
  roundNo: number;
  taskStatus: TaskStatus;
  progress: number; // integer progress units, 0..progressFull (5200 = 100%)
  progressFull?: number;
  dailyTasks: HomeStateResponse['dailyTasks'];
  lockExpireAt: number;
  calibratedNow: number;
  adHintText: string;
  todayWatchedCount: number;
  isWatchingAd: boolean;
  isMallLoading?: boolean;
  muted: boolean;
  onToggleMute: () => void;
  coinBurstKey: number;
  coinBurstLabel: string;
  onOpenRules: () => void;
  onOpenRecords: () => void;
  onOpenMobileQa: () => void;
  onOpenMallBrowse: () => void;
  onWatchAd: () => void;
  onInviteNewUser: () => void;
  onSimulateInviteQualified: () => void;
  onScrollToAssist: () => void;
  onOpenWithdraw: () => void;
  onSetReminder: () => void;
  reminderSet: boolean;
}

const MILESTONES = [25, 50, 75, 100];

const LUNAR_DAY_CN = [
  '',
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

function formatHeaderDate(timestampMs: number): { greg: string; lunar: string } {
  const date = new Date(timestampMs);
  const tz = 'Asia/Shanghai';

  const gregParts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: tz,
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).formatToParts(date);

  const month = gregParts.find((p) => p.type === 'month')?.value ?? '';
  const day = gregParts.find((p) => p.type === 'day')?.value ?? '';
  const rawWeekday = gregParts.find((p) => p.type === 'weekday')?.value ?? '';
  const weekday = rawWeekday.replace('星期', '周');

  let lunar = '';
  try {
    const lunarParts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      timeZone: tz,
      month: 'long',
      day: 'numeric',
    }).formatToParts(date);

    const rawLunarMonth = lunarParts.find((p) => p.type === 'month')?.value ?? '';
    const rawLunarDay = parseInt(lunarParts.find((p) => p.type === 'day')?.value ?? '', 10);

    const isLeap = rawLunarMonth.startsWith('闰');
    const baseMonth = isLeap ? rawLunarMonth.slice(1) : rawLunarMonth;
    const monthAlias =
      baseMonth === '一月'
        ? '正月'
        : baseMonth === '十一月'
          ? '冬月'
          : baseMonth === '十二月'
            ? '腊月'
            : baseMonth;
    const lunarMonth = `${isLeap ? '闰' : ''}${monthAlias}`;
    const lunarDay =
      Number.isFinite(rawLunarDay) && rawLunarDay >= 1 && rawLunarDay <= 30
        ? LUNAR_DAY_CN[rawLunarDay]
        : '';

    if (lunarMonth && lunarDay) {
      lunar = `${lunarMonth}${lunarDay}`;
    }
  } catch {
    lunar = '';
  }

  return { greg: `${month}月${day}日${weekday}`, lunar };
}

const MallTaskIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] overflow-visible" aria-hidden="true">
    <defs>
      <linearGradient id="rpTaskBagBody" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFC857" />
        <stop offset="52%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#E06D14" />
      </linearGradient>
      <linearGradient id="rpTaskBagHandle" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id="rpTaskBagGloss" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
    </defs>
    {/* Handle arch behind bag */}
    <path
      d="M8.6 8.6V7.1a3.4 3.4 0 0 1 6.8 0v1.5"
      fill="none"
      stroke="url(#rpTaskBagHandle)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Offset rear bag lip for subtle 3D depth */}
    <path
      d="M6.4 7.8h11.2c.85 0 1.56.6 1.72 1.44l.3 1.46H4.38l.3-1.46C4.84 8.4 5.55 7.8 6.4 7.8Z"
      fill="#FCD34D"
      opacity="0.72"
    />
    {/* Sculpted main shopping tote */}
    <path
      d="M5.9 8.6h12.2c.96 0 1.76.73 1.86 1.68l.72 7.22a2.95 2.95 0 0 1-2.94 3.25H6.26a2.95 2.95 0 0 1-2.94-3.25l.72-7.22A1.87 1.87 0 0 1 5.9 8.6Z"
      fill="url(#rpTaskBagBody)"
    />
    {/* Soft top specular sheen */}
    <path
      d="M6.1 9.5h11.8c.42 0 .78.32.83.74l.22 2.26c-3.9 1.6-9.9 1.6-13.9 0l.22-2.26a.84.84 0 0 1 .83-.74Z"
      fill="url(#rpTaskBagGloss)"
    />
    {/* Eyelets & smiling front cord */}
    <circle cx="8.8" cy="11.2" r="0.9" fill="#92400E" opacity="0.45" />
    <circle cx="15.2" cy="11.2" r="0.9" fill="#92400E" opacity="0.45" />
    <path
      d="M8.8 11.4a3.2 3.2 0 0 0 6.4 0"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

const InviteTaskIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] overflow-visible" aria-hidden="true">
    <defs>
      <linearGradient id="rpTaskUserMain" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FF6B8A" />
        <stop offset="55%" stopColor="#F0385A" />
        <stop offset="100%" stopColor="#C81038" />
      </linearGradient>
      <linearGradient id="rpTaskPlusGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFD873" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
    {/* Subtle companion silhouette behind for depth */}
    <circle cx="15.8" cy="8.8" r="2.2" fill="#FDA4AF" opacity="0.65" />
    <path
      d="M13.2 14.3c.75-.72 1.82-1.15 3.05-1.15 2.38 0 4.25 1.6 4.25 3.85 0 .66-.54 1.2-1.2 1.2h-2.1"
      fill="#FDA4AF"
      opacity="0.52"
    />
    {/* Primary sculpted user silhouette */}
    <circle cx="10.2" cy="7.9" r="3.45" fill="url(#rpTaskUserMain)" />
    <path
      d="M3.9 18.7c0-3.25 2.82-5.45 6.3-5.45s6.3 2.2 6.3 5.45a1.65 1.65 0 0 1-1.65 1.65H5.55a1.65 1.65 0 0 1-1.65-1.65Z"
      fill="url(#rpTaskUserMain)"
    />
    {/* Soft specular rim on head */}
    <path
      d="M8.5 6.1a2.35 2.35 0 0 1 2.75-.3"
      fill="none"
      stroke="rgba(255,255,255,0.68)"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {/* Crisp warm-gold +1 invite badge */}
    <circle
      cx="17.6"
      cy="16.4"
      r="4.05"
      fill="url(#rpTaskPlusGold)"
      stroke="#FFFFFF"
      strokeWidth="1.5"
    />
    <path
      d="M17.6 14.65v3.5M15.85 16.4h3.5"
      stroke="#FFFFFF"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

const VideoTaskIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] overflow-visible" aria-hidden="true">
    <defs>
      <linearGradient id="rpTaskVideoMain" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FF7E4A" />
        <stop offset="48%" stopColor="#F0385A" />
        <stop offset="100%" stopColor="#C81038" />
      </linearGradient>
      <linearGradient id="rpTaskVideoBack" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FDBA74" />
        <stop offset="100%" stopColor="#FB7185" />
      </linearGradient>
      <linearGradient id="rpTaskVideoGloss" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    {/* Stacked rear video card for clip/ad depth */}
    <rect
      x="5.4"
      y="3.8"
      width="15.2"
      height="10.8"
      rx="2.9"
      transform="rotate(5 13 9.2)"
      fill="url(#rpTaskVideoBack)"
      opacity="0.52"
    />
    {/* Primary sculpted rounded video player screen */}
    <rect x="2.6" y="6.3" width="16.8" height="12.6" rx="3.4" fill="url(#rpTaskVideoMain)" />
    {/* Soft top glossy reflection */}
    <path
      d="M6 7.3h10c1.3 0 2.38 1 2.48 2.28v1.25c-4.9 1.65-11.2 1.65-15 0V9.58A2.5 2.5 0 0 1 6 7.3Z"
      fill="url(#rpTaskVideoGloss)"
    />
    {/* Crisp pure-white rounded play button inside video frame */}
    <path
      d="M9.75 9.95c0-.64.7-1.04 1.25-.7l3.7 2.28a.82.82 0 0 1 0 1.4l-3.7 2.28a.82.82 0 0 1-1.25-.7V9.95Z"
      fill="#FFFFFF"
    />
    {/* Tiny bottom video scrub bar */}
    <rect x="5.4" y="16.65" width="11.2" height="1.15" rx="0.58" fill="rgba(255,255,255,0.34)" />
    <rect x="5.4" y="16.65" width="6.2" height="1.15" rx="0.58" fill="#FFE082" />
  </svg>
);

const TaskDoneIcon: React.FC = () => {
  const uid = useId();
  const mainId = `rpTaskDoneMain_${uid}`;
  const backId = `rpTaskDoneBack_${uid}`;
  const glossId = `rpTaskDoneGloss_${uid}`;

  return (
    <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={mainId} x1="12%" y1="6%" x2="88%" y2="94%">
          <stop offset="0%" stopColor="#3EE3A4" />
          <stop offset="52%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={backId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id={glossId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Offset translucent jade backing disc for cohesive 3D duotone depth */}
      <circle cx="14.1" cy="10.1" r="7.4" fill={`url(#${backId})`} opacity="0.5" />
      {/* Primary sculpted emerald-jade jewel seal */}
      <circle cx="11.2" cy="12.6" r="8.2" fill={`url(#${mainId})`} />
      {/* Soft top domed glass reflection */}
      <path
        d="M5.4 9.7A7.2 7.2 0 0 1 17 9.7c-3.5 1.85-8.1 1.85-11.6 0Z"
        fill={`url(#${glossId})`}
      />
      {/* Subtle engraved shadow under checkmark */}
      <path
        d="M7.85 13.15l2.35 2.35 4.75-5.05"
        fill="none"
        stroke="rgba(4, 95, 68, 0.34)"
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Crisp pure-white rounded checkmark */}
      <path
        d="M7.85 12.6l2.35 2.35 4.75-5.05"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const ProgressHub: React.FC<ProgressHubProps> = ({
  taskStatus,
  progress,
  progressFull,
  dailyTasks,
  lockExpireAt,
  calibratedNow,
  adHintText,
  todayWatchedCount,
  isWatchingAd,
  isMallLoading = false,
  coinBurstKey,
  coinBurstLabel,
  onOpenMallBrowse,
  onWatchAd,
  onInviteNewUser,
  onScrollToAssist,
  onOpenWithdraw,
  onSetReminder,
  reminderSet,
}) => {
  const fullProgress = resolveProgressFull(progressFull);
  const trimmedAdHint = adHintText?.trim();
  const [displayBps, setDisplayBps] = useState(progress);
  const prevBpsRef = useRef(progress);

  useEffect(() => {
    const startVal = prevBpsRef.current;
    const endVal = Math.max(0, Math.min(fullProgress, Math.trunc(progress)));
    if (startVal === endVal) {
      setDisplayBps(endVal);
      return;
    }

    const startTime = performance.now();
    const duration = 560;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayBps(current);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevBpsRef.current = endVal;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progress, fullProgress]);

  const isReady = taskStatus === 'READY_WITHDRAW' && dailyTasks.allCompleted;
  const isLocked = taskStatus === 'LOCKED_TODAY';
  const fillPercent = Math.max(0, Math.min(100, (displayBps / fullProgress) * 100));
  const countdownText = isLocked ? formatCountdown(lockExpireAt - calibratedNow) : '00:00:00';
  const mallDone = dailyTasks.mallBrowse.completed;
  const inviteDone = dailyTasks.validInvite.completed;
  const adDone = dailyTasks.adProgress.completed;

  // Dynamic action handler for the centerpiece pill straddling the curved arc
  const handleSeamCtaClick = () => {
    if (isReady) {
      onOpenWithdraw();
    } else if (isLocked) {
      onSetReminder();
    } else if (!adDone) {
      onWatchAd();
    } else if (!mallDone) {
      onOpenMallBrowse();
    } else {
      onInviteNewUser();
    }
  };

  return (
    <div className="relative">
      {/* 1. Full-Bleed Atmospheric Hero Stage extending seamlessly from y=0 */}
      <section
        className={`relative pt-3 pb-0 overflow-hidden transition-colors ${
          isNativeAndroid() ? 'native-android-hero-safe-top' : ''
        } ${
          isReady
            ? 'rp-stage-gold'
            : isLocked
              ? 'rp-stage-locked'
              : 'rp-stage-ruby text-white'
        }`}
      >
        {/* Sculpted sweeping silk light ribbons & ambient flares */}
        {!isLocked && (
          <svg
            viewBox="0 0 420 210"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
          >
            <defs>
              <linearGradient id="rpRibbonA" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={isReady ? '#ffffff' : '#ffe8a8'} stopOpacity="0.45" />
                <stop offset="60%" stopColor={isReady ? '#fff5cc' : '#ffc2b8'} stopOpacity="0.06" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="rpRibbonB" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#ffe082" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Left sweeping arc beam */}
            <path d="M-40 165 Q95 75 235 162 L185 215 L-40 215 Z" fill="url(#rpRibbonA)" />
            {/* Right sweeping arc beam */}
            <path d="M195 170 Q330 62 460 155 L460 215 L195 215 Z" fill="url(#rpRibbonB)" />
            {/* Delicate floating diagonal shimmer arcs */}
            <path
              d="M-20 38 Q125 -15 280 58"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1.2"
            />
            <path
              d="M160 140 Q310 68 445 128"
              fill="none"
              stroke={isReady ? 'rgba(255,255,255,0.55)' : 'rgba(255,235,168,0.28)'}
              strokeWidth="1"
            />
          </svg>
        )}

        {/* Delicate twinkle stars */}
        {!isLocked && (
          <>
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className="pointer-events-none absolute top-[62px] left-7 w-3 h-3 opacity-80 rp-sparkle-1"
            >
              <path d="M8 0.5L9.8 6.2L15.5 8L9.8 9.8L8 15.5L6.2 9.8L0.5 8L6.2 6.2Z" fill="#FFF3B0" />
            </svg>
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className="pointer-events-none absolute top-[78px] right-8 w-2.5 h-2.5 opacity-80 rp-sparkle-2"
            >
              <path d="M8 0.5L9.8 6.2L15.5 8L9.8 9.8L8 15.5L6.2 9.8L0.5 8L6.2 6.2Z" fill="#FFE066" />
            </svg>
          </>
        )}

        {/* Floating coin burst feedback */}
        {coinBurstKey > 0 && (
          <div
            key={coinBurstKey}
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
            aria-hidden="true"
          >
            <span
              className="animate-float-coin px-2.5 py-0.5 rounded-full bg-[#FFD700] text-[#5C2400] text-xs font-extrabold font-mono shadow-md border border-[#F59E0B]"
              style={{ ['--tx' as string]: '0px', ['--ty' as string]: '-72px' }}
            >
              {coinBurstLabel}
            </span>
            {[-42, -18, 16, 40].map((offset, i) => (
              <span
                key={offset}
                className="animate-float-coin absolute w-2.5 h-2.5 rounded-full bg-[#FFE066] border border-[#D97706] shadow"
                style={{
                  ['--tx' as string]: `${offset}px`,
                  ['--ty' as string]: `${-54 - i * 11}px`,
                  animationDelay: `${i * 45}ms`,
                }}
              />
            ))}
          </div>
        )}

        {/* Seamless Transparent Top Bar integrated directly into Hero Stage */}
        <header className="relative z-10 h-[40px] px-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative w-[26px] h-[26px] rounded-[8px] overflow-hidden shadow-[0_5px_12px_-3px_rgba(136,19,55,0.46),inset_0_1px_0_rgba(255,255,255,0.65)] ring-[1.25px] ring-white/80 shrink-0 brand-icon-sheen">
              <img
                src={APP_ICON_520}
                alt="天天520图标"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.38]"
              />
            </div>
            <span className="inline-flex items-baseline gap-[1.5px] leading-none whitespace-nowrap select-none">
              <span
                className={`text-[15.5px] font-extrabold tracking-[0.03em] ${
                  isLocked
                    ? 'text-[#1F1618]'
                    : isReady
                      ? 'text-[#78350F]'
                      : 'text-white [text-shadow:0_1px_2.5px_rgba(136,19,55,0.32)]'
                }`}
              >
                天天
              </span>
              <span
                className={`text-[16.5px] font-black tracking-[-0.025em] tabular-nums ${
                  isLocked
                    ? 'text-[#E11D48]'
                    : isReady
                      ? 'text-[#D81B45]'
                      : 'bg-gradient-to-b from-[#FFFFFF] via-[#FFF4CE] to-[#FFD56E] bg-clip-text text-transparent [filter:drop-shadow(0_1px_1.5px_rgba(136,19,55,0.34))]'
                }`}
              >
                520
              </span>
            </span>
          </div>

          {(() => {
            const { greg, lunar } = formatHeaderDate(calibratedNow);
            return (
              <div
                className={`shrink-0 h-[24px] px-2.5 rounded-full inline-flex items-center gap-1.5 whitespace-nowrap select-none backdrop-blur-md transition-colors ${
                  isLocked
                    ? 'bg-white/85 border border-[#1F1618]/[0.07] text-[#4B3D40] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]'
                    : isReady
                      ? 'bg-amber-900/[0.08] border border-amber-900/[0.14] text-[#78350F]'
                      : 'bg-white/[0.16] border border-white/[0.3] text-white shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.44),0_2px_8px_-3px_rgba(136,19,55,0.26)]'
                }`}
              >
                <svg
                  viewBox="0 0 14 14"
                  fill="none"
                  aria-hidden="true"
                  className={`w-[11px] h-[11px] shrink-0 ${
                    isLocked ? 'text-[#C81E45]' : isReady ? 'text-[#92400E]' : 'text-white/95'
                  }`}
                >
                  <rect
                    x="1.5"
                    y="2.75"
                    width="11"
                    height="9.75"
                    rx="2.4"
                    stroke="currentColor"
                    strokeWidth="1.25"
                  />
                  <path
                    d="M4.5 1.5v2.2M9.5 1.5v2.2M1.75 5.6h10.5"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                  <circle cx="7" cy="8.9" r="1.15" fill="currentColor" />
                </svg>
                <span className="text-[11px] leading-none tabular-nums tracking-[0.01em] inline-flex items-center gap-1">
                  <span className="font-semibold">{greg}</span>
                  {lunar && (
                    <>
                      <span
                        className={
                          isLocked
                            ? 'text-[#A69498]'
                            : isReady
                              ? 'text-[#78350F]/45'
                              : 'text-white/55'
                        }
                      >
                        ·
                      </span>
                      <span
                        className={`font-medium ${
                          isLocked
                            ? 'text-[#7B696D]'
                            : isReady
                              ? 'text-[#78350F]/85'
                              : 'text-white/90'
                        }`}
                      >
                        {lunar}
                      </span>
                    </>
                  )}
                </span>
              </div>
            );
          })()}
        </header>

        {/* Symmetrical Alipay-style Campaign Stage: Left Copy | 3D Animated Red Packet | Right Copy */}
        <div className="relative z-20 mt-7 px-2.5 flex items-center justify-between gap-0.5">
          {/* Left Flanking Wing (crisp Retina native HTML lettering with sharp contrast shadow) */}
          <div className="flex-1 min-w-0 flex items-center justify-center pb-2">
            <span
              className={`text-[18px] leading-none whitespace-nowrap select-none ${
                isLocked
                  ? 'rp-flank-pop-locked'
                  : isReady
                    ? 'rp-flank-pop-ready'
                    : 'rp-flank-pop'
              }`}
            >
              天天领红包
            </span>
          </div>

          {/* Center 3D Sculpted Animated Red Packet Pouch (synchronized breathe-scale + vigorous shake!) */}
          <div
            className={`relative shrink-0 w-[108px] h-[96px] flex items-end justify-center select-none ${
              isLocked ? '' : isReady ? 'rp-pouch-sway-ready' : 'rp-pouch-sway'
            }`}
          >
            {/* Ambient warm halo behind pouch */}
            {!isLocked && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-1 bottom-2 h-16 rounded-full blur-xl opacity-60"
                style={{
                  background: isReady
                    ? 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(255,232,140,0.68) 0%, transparent 74%)',
                }}
              />
            )}

            {/* Back Crimson Envelope Pocket */}
            <div
              aria-hidden="true"
              className="absolute bottom-[4px] w-[86px] h-[64px] rounded-[16px] shadow-[0_10px_20px_-6px_rgba(120,12,42,0.5)]"
              style={{
                background: isLocked
                  ? 'linear-gradient(180deg, #94a3b8 0%, #64748b 100%)'
                  : 'linear-gradient(180deg, #ff3358 0%, #c81038 100%)',
              }}
            />

            {/* Popping Ivory Cash Voucher Card + Attached Unified Speech Sticker */}
            <div
              className={`relative z-10 mb-[24px] w-[72px] h-[62px] rounded-[12px] bg-gradient-to-b from-white via-[#FFFDF7] to-[#FFF2D9] border border-[#FFE4AE] shadow-[0_6px_14px_-4px_rgba(136,19,55,0.28),inset_0_1px_0_rgba(255,255,255,1)] flex flex-col items-center justify-start pt-2 ${
                isLocked ? '' : isReady ? 'rp-voucher-float-ready' : 'rp-voucher-float'
              }`}
            >
              {/* Borderless Slanted Rounded-Rect Speech Sticker (Alipay-style geometry, distinct from bottom obsidian oval, locked to voucher float!) */}
              {!isLocked && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-[22px] -right-[36px] z-30 drop-shadow-[0_4px_9px_rgba(88,12,62,0.34)]"
                >
                  <svg viewBox="0 0 70 30" className="w-[62px] h-[27px] overflow-visible block">
                    <defs>
                      <linearGradient id="rpStickerGrad" x1="0%" y1="0%" x2="100%" y2="20%">
                        <stop offset="0%" stopColor={isReady ? '#ff7b3b' : '#a855f7'} />
                        <stop offset="55%" stopColor={isReady ? '#f43f5e' : '#d946ef'} />
                        <stop offset="100%" stopColor={isReady ? '#e11d48' : '#ff2e93'} />
                      </linearGradient>
                    </defs>
                    <g transform="translate(35, 13) rotate(-3) skewX(-9) translate(-35, -13)">
                      {/* Flat-topped rounded-rect speech sticker + crisp bottom-left tail (zero outer border!) */}
                      <path
                        d="M11,3 L59,3 C63.2,3 66,5.6 66,9.5 L66,15.5 C66,19.4 63.2,22 59,22 L28,22 C24.8,22 21.8,25.2 18.6,27.2 C17.8,27.7 17.2,27 17.5,25.8 C18,23.9 18.2,22 15.8,22 L11,22 C6.8,22 4,19.4 4,15.5 L4,9.5 C4,5.6 6.8,3 11,3 Z"
                        fill="url(#rpStickerGrad)"
                      />
                      {/* Subtle top glossy reflection strip */}
                      <path
                        d="M11.5,4.8 L58.5,4.8"
                        fill="none"
                        stroke="rgba(255,255,255,0.38)"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                      <text
                        x="35"
                        y="16.2"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="900"
                        letterSpacing="0.4"
                        fill="#ffffff"
                        fontFamily='"Plus Jakarta Sans", "Noto Sans SC", -apple-system, sans-serif'
                      >
                        {isReady ? '可提现' : '每日可领'}
                      </text>
                    </g>
                  </svg>
                </div>
              )}

              <span className="text-[8.5px] font-bold tracking-[0.06em] text-[#B86E1A] leading-none">
                {isLocked ? '今日已到账' : '现金红包'}
              </span>
              <div className="mt-1 inline-flex items-baseline justify-center text-[#E11D48]">
                <span className="text-[11px] font-extrabold leading-none mr-[1px]">¥</span>
                <span
                  className={`text-[21px] font-black font-sans tabular-nums leading-none tracking-[-0.04em] ${
                    isLocked ? 'text-[#0F766E]' : 'text-[#E11D48]'
                  }`}
                >
                  5.20
                </span>
              </div>
            </div>

            {/* Front Curved Crimson Pouch Flap with Golden Arch Rim */}
            <svg
              viewBox="0 0 100 58"
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[3px] z-20 w-[90px] h-[52px] drop-shadow-[0_4px_10px_rgba(120,12,42,0.34)]"
            >
              <defs>
                <linearGradient id="rpFrontPouch" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={isLocked ? '#14b8a6' : '#ff4b6e'} />
                  <stop offset="55%" stopColor={isLocked ? '#0d9488' : '#e11d48'} />
                  <stop offset="100%" stopColor={isLocked ? '#0f766e' : '#b81038'} />
                </linearGradient>
                <linearGradient id="rpGoldRim" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#fde68a" />
                  <stop offset="50%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
              {/* Curved front lip */}
              <path
                d="M2,8 Q50,30 98,8 L98,42 Q98,56 82,56 L18,56 Q2,56 2,42 Z"
                fill="url(#rpFrontPouch)"
              />
              {/* Delicate golden upper lip rim */}
              <path
                d="M2,8 Q50,30 98,8"
                fill="none"
                stroke="url(#rpGoldRim)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Gloss reflection left side */}
              <path
                d="M8,15 Q16,24 14,48"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>

            {/* Embossed Golden Medallion Seal at Pouch Mouth */}
            <div
              className={`absolute bottom-[20px] z-30 w-[26px] h-[26px] rounded-full flex items-center justify-center border-[1.5px] border-[#FFF8DC] shadow-[0_3px_8px_rgba(120,12,42,0.45),inset_0_1px_1px_rgba(255,255,255,0.9)] ${
                isLocked
                  ? 'bg-gradient-to-br from-[#CCFBF1] via-[#5EEAD4] to-[#0D9488] text-white'
                  : 'bg-gradient-to-br from-[#FFF3C4] via-[#FFD15C] to-[#E5920A] text-[#9A3412]'
              }`}
            >
              {isLocked ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <span className="text-[11px] font-black leading-none">领</span>
              )}
            </div>
          </div>

          {/* Right Flanking Wing (crisp Retina native HTML lettering with sharp contrast shadow) */}
          <div className="flex-1 min-w-0 flex items-center justify-center pb-2">
            <span
              className={`text-[18px] leading-none whitespace-nowrap select-none ${
                isLocked
                  ? 'rp-flank-pop-locked'
                  : isReady
                    ? 'rp-flank-pop-ready'
                    : 'rp-flank-pop'
              }`}
            >
              {isLocked ? '今日已领取' : '提现秒到账'}
            </span>
          </div>
        </div>

        {/* Alipay-inspired Soft Downward Belly Curve (U-arc cradling the pouch & button cleanly below the pouch) */}
        <svg
          viewBox="0 0 420 44"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none block relative w-full h-[36px] -mt-[10px] -mb-[1px] z-10"
        >
          {/* Soft warm golden splash ribbon behind the dip */}
          <path
            d="M0,4 Q210,48 420,4 L420,44 L0,44 Z"
            fill={isLocked ? 'rgba(255,255,255,0.55)' : 'rgba(255,244,225,0.34)'}
          />
          {/* Crisp luminous white specular curve rim */}
          <path
            d="M0,12 Q210,50 420,12"
            fill="none"
            stroke="rgba(255,255,255,0.94)"
            strokeWidth="1.5"
          />
          {/* Foreground white surface dipping softly under the red packet */}
          <path
            d="M0,13 Q210,51 420,13 L420,44 L0,44 Z"
            fill="#ffffff"
          />
        </svg>
      </section>

      {/* 2. Seamless Open White Canvas Merged Directly Under the Curved Belly Arc */}
      <section className="relative z-20 bg-white px-4 pt-6 pb-3.5">
        {/* SIGNATURE MASTER STATUS / WITHDRAW PILL straddling RIGHT ACROSS the curved arc seam below the pouch */}
        <div className="pointer-events-auto absolute -top-[23px] left-1/2 -translate-x-1/2 z-30 flex justify-center">
          {isReady ? (
            <button
              type="button"
              onClick={handleSeamCtaClick}
              className="rp-arc-cta-ready rp-seam-sheen h-[36px] px-6 rounded-full text-white text-[12px] font-bold tracking-[0.01em] flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.96] transition-transform animate-cta-breath"
            >
              <span className="relative z-10">立即领取 ¥5.20</span>
              <ChevronRight className="relative z-10 w-3.5 h-3.5 -mr-1" />
            </button>
          ) : isLocked ? (
            <button
              type="button"
              onClick={handleSeamCtaClick}
              className="rp-arc-pill-locked h-[32px] px-5 rounded-full text-white text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.96] transition-transform"
            >
              <BellRing className="w-3 h-3" />
              <span>{reminderSet ? '已开启明日 00:00 提醒' : `明日开抢 ${countdownText}`}</span>
            </button>
          ) : (
            <div className="rp-arc-seam-pill rp-seam-sheen px-4 py-[6.5px] rounded-full text-[#FFF3C9] flex flex-col items-center justify-center gap-[7px] whitespace-nowrap select-none">
              <span className="relative z-10 text-[11.5px] font-semibold leading-none tracking-[0.02em] tabular-nums">
                已完成 {dailyTasks.completedCount}/3 · 达标解锁提现
              </span>
              <div className="relative z-10 flex items-center gap-1.5">
                {[mallDone, inviteDone, adDone].map((done, idx) => (
                  <span
                    key={idx}
                    className={`h-[3px] rounded-full transition-all duration-300 ${
                      done
                        ? 'w-5 bg-[#FFE066] shadow-[0_0_6px_rgba(255,224,102,0.9)]'
                        : 'w-4 bg-white/28'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Open-Air Task List — Hongguo-inspired crisp rhythm flowing straight from the hero capsule */}
        <div className="divide-y divide-[#1F1618]/[0.05]">
          {/* Row 1: 闲逛商城 30 秒 */}
          <div className="py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-[38px] h-[38px] rounded-[13px] flex items-center justify-center shrink-0 transition-colors border border-white/95 ${
                  mallDone || isLocked
                    ? 'bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5]/85 text-[#10B981] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_3px_8px_-4px_rgba(16,185,129,0.22)]'
                    : 'bg-gradient-to-br from-[#FFF9EE] via-[#FFF3DC] to-[#FFE7C2]/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.98),0_4px_10px_-5px_rgba(217,119,6,0.28)]'
                }`}
              >
                {mallDone || isLocked ? (
                  <TaskDoneIcon />
                ) : (
                  <MallTaskIcon />
                )}
              </div>
              <div className="min-w-0">
                <h3
                  className={`text-[13.5px] font-semibold leading-snug truncate ${
                    mallDone || isLocked ? 'text-[#5A4D50]' : 'text-[#1F1618]'
                  }`}
                >
                  闲逛商城 30 秒
                </h3>
                <p className="text-[11.5px] text-[#8E7A7E] leading-snug mt-0.5 truncate">
                  随意逛逛，轻松完成
                </p>
              </div>
            </div>

            {mallDone || isLocked ? (
              <span className="rp-task-done shrink-0 h-[27px] min-w-[62px] px-3 rounded-full text-[11.5px] font-bold tracking-[0.02em] text-white whitespace-nowrap inline-flex items-center justify-center select-none">
                <span className="relative z-10">已完成</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenMallBrowse}
                disabled={isMallLoading}
                className="rp-task-cta shrink-0 h-[27px] min-w-[62px] px-3 rounded-full text-[11.5px] font-bold tracking-[0.02em] text-white whitespace-nowrap inline-flex items-center justify-center cursor-pointer disabled:opacity-70"
              >
                <span className="relative z-10">{isMallLoading ? '加载中' : '去逛逛'}</span>
              </button>
            )}
          </div>

          {/* Row 2: 邀 1 位有效新用户 */}
          <div className="py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-[38px] h-[38px] rounded-[13px] flex items-center justify-center shrink-0 transition-colors border border-white/95 ${
                  inviteDone || isLocked
                    ? 'bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5]/85 text-[#10B981] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_3px_8px_-4px_rgba(16,185,129,0.22)]'
                    : 'bg-gradient-to-br from-[#FFF6F8] via-[#FFECF0] to-[#FFDCE5]/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.98),0_4px_10px_-5px_rgba(225,29,72,0.26)]'
                }`}
              >
                {inviteDone || isLocked ? (
                  <TaskDoneIcon />
                ) : (
                  <InviteTaskIcon />
                )}
              </div>
              <div className="min-w-0">
                <h3
                  className={`text-[13.5px] font-semibold leading-snug flex items-center gap-1.5 min-w-0 ${
                    inviteDone || isLocked ? 'text-[#5A4D50]' : 'text-[#1F1618]'
                  }`}
                >
                  <span className="truncate">邀请 1 位有效新用户</span>
                </h3>
                <p className="mt-0.5 text-[11.5px] text-[#8E7A7E] leading-snug truncate">
                  {isLocked || inviteDone
                    ? '新注册用户已完成1条视频任务'
                    : '新注册用户且完成1条视频任务'}
                </p>
              </div>
            </div>

            {inviteDone || isLocked ? (
              <span className="rp-task-done shrink-0 h-[27px] min-w-[62px] px-3 rounded-full text-[11.5px] font-bold tracking-[0.02em] text-white whitespace-nowrap inline-flex items-center justify-center select-none">
                <span className="relative z-10">已完成</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onInviteNewUser}
                className="rp-task-cta shrink-0 h-[27px] min-w-[62px] px-3 rounded-full text-[11.5px] font-bold tracking-[0.02em] text-white whitespace-nowrap inline-flex items-center justify-center cursor-pointer"
              >
                <span className="relative z-10">去邀请</span>
              </button>
            )}
          </div>

          {/* Row 3: 看广告攒满进度条 (Primary CTA + slim inline progress meter) */}
          <div className="pt-3 pb-0.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-[38px] h-[38px] rounded-[13px] flex items-center justify-center shrink-0 transition-colors border border-white/95 ${
                    adDone || isLocked
                      ? 'bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5]/85 text-[#10B981] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_3px_8px_-4px_rgba(16,185,129,0.22)]'
                      : 'bg-gradient-to-br from-[#FFF6F2] via-[#FFECE4] to-[#FFDCD0]/85 shadow-[inset_0_1px_1px_rgba(255,255,255,0.98),0_4px_10px_-5px_rgba(244,63,94,0.28)]'
                  }`}
                >
                  {adDone || isLocked ? (
                    <TaskDoneIcon />
                  ) : (
                    <VideoTaskIcon />
                  )}
                </div>
                <div className="min-w-0">
                  <h3
                    className={`text-[13.5px] font-semibold leading-snug truncate ${
                      adDone || isLocked ? 'text-[#5A4D50]' : 'text-[#1F1618]'
                    }`}
                  >
                    看广告攒满进度条
                  </h3>
                  <p className="text-[11.5px] text-[#8E7A7E] leading-snug mt-0.5 tabular-nums truncate">
                    {isLocked || adDone
                      ? '能量已攒满 100.00%'
                      : trimmedAdHint
                        ? `今日已看 ${todayWatchedCount} 次 · ${trimmedAdHint}`
                        : `今日已看 ${todayWatchedCount} 次`}
                  </p>
                </div>
              </div>

              {adDone || isLocked ? (
                <span className="rp-task-done shrink-0 h-[27px] min-w-[62px] px-3 rounded-full text-[11.5px] font-bold tracking-[0.02em] text-white whitespace-nowrap inline-flex items-center justify-center select-none">
                  <span className="relative z-10">已完成</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onWatchAd}
                  disabled={isWatchingAd}
                  className="rp-task-cta shrink-0 h-[27px] min-w-[62px] px-3 rounded-full text-[11.5px] font-bold tracking-[0.02em] text-white whitespace-nowrap inline-flex items-center justify-center cursor-pointer disabled:opacity-70"
                >
                  <span className="relative z-10">{isWatchingAd ? '匹配中' : '去观看'}</span>
                </button>
              )}
            </div>

            {/* Sculpted Warm Glass Energy Chamber — flagship progress deck for the longest task */}
            <div className="rp-energy-chamber mt-3 rounded-[16px] px-3.5 pt-3 pb-4">
              {/* Balanced top readout: emerald green completed % on left + ruby remaining % on right */}
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                  <span className="text-[11.5px] font-medium text-[#8E7A7E]">已完成</span>
                  <span className="text-[15.5px] font-extrabold tabular-nums leading-none tracking-[-0.02em] text-[#059669]">
                    {isLocked ? '100.00%' : adDone ? '100.00%' : formatBpsPercent(displayBps, fullProgress)}
                  </span>
                </span>

                <span
                  className={`shrink-0 inline-flex items-baseline gap-1 whitespace-nowrap ${
                    isLocked || adDone ? 'text-[11.5px] font-medium text-[#059669]' : ''
                  }`}
                >
                  {isLocked
                    ? '今日奖励已到账'
                    : adDone
                      ? '本项已达标'
                      : (
                        <>
                          <span className="text-[11.5px] font-medium text-[#8E7A7E]">还差</span>
                          <span className="text-[15.5px] font-extrabold tabular-nums leading-none tracking-[-0.02em] text-[#D81B45]">
                            {formatRemainingBps(progress, fullProgress)}
                          </span>
                        </>
                      )}
                </span>
              </div>

              {/* Recessed 3D Glass Energy Tube */}
              <div className="relative">
                <div
                  className={`h-[12px] rounded-full p-[1.5px] relative overflow-hidden ${
                    isReady
                      ? 'bg-[#F59E0B]/20 animate-gold-pulse'
                      : isLocked
                        ? 'bg-[#D1FAE5]'
                        : 'rp-energy-track'
                  }`}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={fullProgress}
                  aria-valuenow={progress}
                  aria-label="任务三看广告进度"
                >
                  {/* Subtle precision divider ticks inside the groove at 25%, 50%, 75% */}
                  {!isLocked && !adDone && (
                    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-evenly">
                      <span className="w-[1px] h-[5px] rounded-full bg-[#BFAEB0]/55" />
                      <span className="w-[1px] h-[5px] rounded-full bg-[#BFAEB0]/55" />
                      <span className="w-[1px] h-[5px] rounded-full bg-[#BFAEB0]/55" />
                    </div>
                  )}

                  <div
                    className={`h-full rounded-full relative overflow-hidden transition-[width] duration-500 ease-out ${
                      isReady
                        ? 'bg-gradient-to-r from-[#F59E0B] via-[#FFD15C] to-[#FFF0A6]'
                        : isLocked || adDone
                          ? 'bg-gradient-to-r from-[#10B981] to-[#14B8A6]'
                          : 'rp-progress-ruby-gold'
                    }`}
                    style={{
                      width: `${isLocked || adDone ? 100 : displayBps > 0 ? Math.max(7, fillPercent) : 5}%`,
                    }}
                  >
                    {!isLocked && (
                      <>
                        <div className="rp-energy-stripes-soft absolute inset-0" />
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-[46%] bg-gradient-to-b from-white/46 to-transparent" />
                        <div className="animate-shimmer absolute inset-y-0 w-2/5 bg-gradient-to-r from-transparent via-white/62 to-transparent" />
                      </>
                    )}
                  </div>
                </div>

                {/* Glowing Pearl-Ruby Energy Bead at leading edge (visible even at 0% starter spark!) */}
                {!isLocked && !adDone && (
                  <div
                    aria-hidden="true"
                    className="energy-tip-orb pointer-events-none absolute top-1/2 z-20 w-[16px] h-[16px] rounded-full bg-gradient-to-br from-white via-[#FFEFA8] to-[#F59E0B] border-[2px] border-white flex items-center justify-center transition-[left] duration-500 ease-out"
                    style={{
                      left:
                        displayBps > 0
                          ? `clamp(8px, ${fillPercent}%, calc(100% - 8px))`
                          : '10px',
                      marginLeft: '-8px',
                    }}
                  >
                    <span className="w-[5px] h-[5px] rounded-full bg-[#E11D48]" />
                  </div>
                )}
              </div>

              {/* Reward Milestone Pips aligned on one razor-straight horizontal axis under the glass tube */}
              <div className="mt-2 flex items-start justify-between text-[11.5px] font-medium tabular-nums text-[#8E7A7E]">
                <div className="flex flex-col items-start gap-1">
                  <span className="h-[10px] flex items-center">
                    <span
                      className={`w-[5px] h-[5px] rounded-full ${
                        displayBps >= 0 ? 'bg-[#10B981]' : 'bg-[#D9CACB]'
                      }`}
                    />
                  </span>
                  <span className="font-semibold text-[#059669] leading-none">起点</span>
                </div>
                {MILESTONES.map((m) => {
                  const reached = isLocked || adDone || displayBps >= m * 100;
                  const isGoal = m === 100;
                  return (
                    <div
                      key={m}
                      className={`flex flex-col gap-1 ${
                        isGoal ? 'items-end' : 'items-center'
                      }`}
                    >
                      <span className="h-[10px] flex items-center">
                        <span
                          className={`rounded-full transition-colors ${
                            isGoal
                              ? reached
                                ? 'w-[6.5px] h-[6.5px] bg-[#10B981] ring-2 ring-[#A7F3D0]'
                                : 'w-[6.5px] h-[6.5px] bg-[#F59E0B] ring-2 ring-[#FDE68A]/75'
                              : reached
                                ? 'w-[5px] h-[5px] bg-[#10B981]'
                                : 'w-[5px] h-[5px] bg-[#D6C5C7]'
                          }`}
                        />
                      </span>
                      <span
                        className={`leading-none ${
                          isGoal
                            ? reached
                              ? 'font-semibold text-[#059669]'
                              : 'font-semibold text-[#B45309]'
                            : reached
                              ? 'font-semibold text-[#059669]'
                              : ''
                        }`}
                      >
                        {isGoal ? '100%' : `${m}%`}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Prominent centered invite-boost CTA with animated pointing hand & ripple */}
              {!isLocked && !adDone && (
                <div className="mt-3.5 flex justify-center">
                  <div className="relative inline-flex">
                    <button
                      type="button"
                      onClick={onScrollToAssist}
                      className="rp-task-cta rp-seam-sheen h-[36px] px-7 rounded-full text-white text-[12.5px] font-bold tracking-[0.02em] inline-flex items-center justify-center gap-0.5 whitespace-nowrap cursor-pointer"
                    >
                      <span className="relative z-10 inline-flex items-center gap-0.5">
                        <span>邀请好友助力加速</span>
                        <ChevronRight className="w-3.5 h-3.5 -mr-0.5 text-white/95" />
                      </span>
                    </button>

                    {/* Animated tap ripple + sculpted pointing finger anchored to the button */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute right-[4px] -bottom-[10px] z-20 w-[30px] h-[30px]"
                    >
                      <span className="animate-tap-ripple absolute top-[4px] left-[9px] w-[18px] h-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[2px] border-[#FFF3B0] bg-[#FFE066]/35 shadow-[0_0_8px_rgba(255,224,102,0.7)]" />
                      <svg
                        viewBox="0 0 32 32"
                        fill="none"
                        className="animate-tap-hand relative w-[26px] h-[26px] drop-shadow-[0_3px_5px_rgba(120,18,40,0.34)]"
                      >
                        <path
                          d="M12.2 4.2c1.45 0 2.62 1.17 2.62 2.62v7.2l.85-.24a2.35 2.35 0 0 1 2.75 1.32l.3.7.72-.2a2.25 2.25 0 0 1 2.68 1.32l.32.75.56-.12a2.1 2.1 0 0 1 2.52 2.05v2.2c0 4.58-3.02 7.9-7.46 7.9h-1.64c-3.15 0-5.4-1.56-7.02-4.2l-2.64-4.3a2.28 2.28 0 0 1 .76-3.14 2.26 2.26 0 0 1 2.86.44l.26.32V6.82c0-1.45 1.17-2.62 2.62-2.62Z"
                          fill="#FFFFFF"
                          stroke="#8B1D36"
                          strokeWidth="1.6"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M11.6 14.4v5.1M15.1 14.6v4.6M18.6 15.9v3.6"
                          stroke="#E8B8C2"
                          strokeWidth="1.25"
                          strokeLinecap="round"
                        />
                        <path
                          d="M12.2 6.2c.46 0 .84.38.84.84v2.1"
                          stroke="#FFE2E8"
                          strokeWidth="1.3"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
