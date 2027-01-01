import React, { useId, useMemo, useState } from 'react';
import {
  ChevronLeft,
  Copy,
  RefreshCw,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import {
  formatBpsPercent,
  type AssistSlot,
  type AssistedPartner,
} from '../types/prd';
import { MY_WECHAT_PROFILE } from '../utils/assets';
import { WeChatAvatar } from './WeChatAvatar';

interface FloatingFriendsButtonProps {
  onOpen: () => void;
}

/** Sculpted rank medal for Top 3 (Gold / Silver / Bronze) */
const RankMedal: React.FC<{ rank: number }> = ({ rank }) => {
  const uid = useId();
  if (rank > 3) {
    return (
      <span className="w-6 text-center text-[12.5px] font-bold text-[#8E7A7E] tabular-nums select-none">
        {rank}
      </span>
    );
  }

  const palette =
    rank === 1
      ? { top: '#FFF3B0', mid: '#F59E0B', bot: '#B45309', rim: '#FDE68A', text: '#78350F' }
      : rank === 2
        ? { top: '#F8FAFC', mid: '#CBD5E1', bot: '#64748B', rim: '#E2E8F0', text: '#334155' }
        : { top: '#FDE2C8', mid: '#D98A54', bot: '#9A4E24', rim: '#F5C49E', text: '#5C290E' };

  return (
    <div className="w-6 h-7 flex items-center justify-center shrink-0" aria-label={`第 ${rank} 名`}>
      <svg viewBox="0 0 26 28" className="w-[23px] h-[25px] drop-shadow-[0_2px_3px_rgba(31,22,24,0.14)]">
        <defs>
          <linearGradient id={`medal_${uid}`} x1="4" y1="3" x2="22" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.top} />
            <stop offset="52%" stopColor={palette.mid} />
            <stop offset="100%" stopColor={palette.bot} />
          </linearGradient>
        </defs>
        {rank === 1 && (
          <path
            d="M8.5 5.5L10.5 2.5L13 4.8L15.5 2.5L17.5 5.5H8.5Z"
            fill="#F59E0B"
            stroke="#FFF3B0"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        )}
        <circle
          cx="13"
          cy="15.5"
          r="9.8"
          fill={`url(#medal_${uid})`}
          stroke={palette.rim}
          strokeWidth="1.2"
        />
        <circle
          cx="13"
          cy="15.5"
          r="7.4"
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="0.7"
        />
        <text
          x="13"
          y="19"
          textAnchor="middle"
          fill={palette.text}
          fontSize="10.5"
          fontWeight="900"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {rank}
        </text>
      </svg>
    </div>
  );
};

/** Sculpted plump 3D golden star level badge at avatar bottom-right (QQ-Farm inspired) */
const AvatarLevelStar: React.FC<{ count: number }> = ({ count }) => {
  const uid = useId();
  const label = count > 999 ? '999+' : String(Math.max(0, Math.trunc(count)));
  const len = label.length;
  const fontSize = len >= 4 ? '7.6' : len === 3 ? '9.1' : len === 2 ? '11.2' : '12.4';
  const strokeWidth = len >= 4 ? '2.1' : len === 3 ? '2.5' : '2.9';
  const textY = len >= 4 ? '19.5' : len === 3 ? '20.0' : '20.6';
  const letterSpacing = len >= 3 ? '-0.05em' : '-0.02em';
  const starPath =
    'M16 5.1 L20.35 10.51 L26.84 12.98 L23.04 18.79 L22.7 25.72 L16 23.9 L9.3 25.72 L8.96 18.79 L5.16 12.98 L11.65 10.51 Z';

  return (
    <span
      title={`累计已领 ${count} 次红包`}
      className="pointer-events-none absolute -bottom-[5px] -right-[6px] w-[25px] h-[25px] flex items-center justify-center drop-shadow-[0_2px_2.5px_rgba(128,62,8,0.38)]"
    >
      <svg viewBox="0 0 32 32" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={`starBody_${uid}`} x1="16" y1="3" x2="16" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF8A6" />
            <stop offset="36%" stopColor="#FFE14A" />
            <stop offset="76%" stopColor="#FFBE1A" />
            <stop offset="100%" stopColor="#EF9A0A" />
          </linearGradient>
          <linearGradient id={`starRim_${uid}`} x1="16" y1="3" x2="16" y2="29" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE055" />
            <stop offset="55%" stopColor="#EEA010" />
            <stop offset="100%" stopColor="#C97605" />
          </linearGradient>
          <linearGradient id={`starGloss_${uid}`} x1="16" y1="4" x2="16" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* 3D lower honey-gold thickness extrusion */}
        <path
          d={starPath}
          transform="translate(0, 1.15)"
          fill="#C97806"
          stroke="#C97806"
          strokeWidth="5.2"
          strokeLinejoin="round"
        />
        {/* Plump rounded golden outer shell */}
        <path
          d={starPath}
          fill={`url(#starBody_${uid})`}
          stroke={`url(#starRim_${uid})`}
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        {/* Soft inner warm cream bevel */}
        <path
          d={starPath}
          fill={`url(#starBody_${uid})`}
          stroke="#FFF5B0"
          strokeWidth="1.25"
          strokeLinejoin="round"
          opacity="0.92"
        />
        {/* Upper candy-enamel glossy specular highlight */}
        <ellipse cx="16" cy="11.2" rx="6.6" ry="3.2" fill={`url(#starGloss_${uid})`} />
        {/* Plump white numeral with crisp cocoa-brown outline */}
        <text
          x="16"
          y={textY}
          textAnchor="middle"
          fill="#FFFDF7"
          stroke="#7A441A"
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          paintOrder="stroke fill"
          fontSize={fontSize}
          fontWeight="900"
          fontFamily="Nunito, Plus Jakarta Sans, sans-serif"
          letterSpacing={letterSpacing}
        >
          {label}
        </text>
      </svg>
    </span>
  );
};

/** Refined bottom-right floating Friends entry (inspired by QQ Farm, tailored to 《天天520》) */
export const FloatingFriendsButton: React.FC<FloatingFriendsButtonProps> = ({
  onOpen,
}) => {
  return (
    <div className="fixed bottom-[94px] right-3 z-30 lg:absolute lg:bottom-[94px] lg:right-3 pointer-events-none select-none">
      {/* Free-Silhouette Illustrated Friends Pendant (bird + envelope + plaque move as one unit) */}
      <button
        type="button"
        onClick={onOpen}
        aria-label="打开好友排行榜"
        className="rp-friends-pendant pointer-events-auto relative w-[68px] h-[66px] cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded-2xl"
      >
        <div className="rp-mascot-bob w-full h-full flex flex-col items-center justify-end">
          {/* Illustrated Lucky Messenger Bird & Open Crimson-Gold Envelope */}
          <svg
            viewBox="0 0 84 72"
            className="w-[68px] h-[58px] -mb-[12px] overflow-visible"
            aria-hidden="true"
          >
          <defs>
            {/* Envelope gradients */}
            <linearGradient id="fmEnvBack" x1="10" y1="16" x2="36" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id="fmEnvBody" x1="8" y1="26" x2="40" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF5277" />
              <stop offset="52%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#A61136" />
            </linearGradient>
            <linearGradient id="fmEnvFlap" x1="8" y1="26" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF7A94" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
            <linearGradient id="fmLetter" x1="14" y1="14" x2="34" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor="#FDE8DC" />
            </linearGradient>
            {/* Bird body & crown gradients */}
            <radialGradient id="fmBirdBelly" cx="44%" cy="46%" r="58%">
              <stop offset="0%" stopColor="#FFF9DF" />
              <stop offset="58%" stopColor="#FDE068" />
              <stop offset="100%" stopColor="#F59E0B" />
            </radialGradient>
            <linearGradient id="fmBirdCrown" x1="42" y1="10" x2="66" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF6B5B" />
              <stop offset="55%" stopColor="#F0473E" />
              <stop offset="100%" stopColor="#D93829" />
            </linearGradient>
            <linearGradient id="fmBirdWing" x1="58" y1="30" x2="79" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="55%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#0F766E" />
            </linearGradient>
            <linearGradient id="fmGoldRim" x1="12" y1="20" x2="36" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF3B0" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>

          {/* Soft ambient ground shadow ellipse */}
          <ellipse cx="42" cy="60" rx="28" ry="5.5" fill="rgba(136, 19, 55, 0.16)" />

          {/* Left-back: Tilted Open Crimson-Gold Lucky Envelope with Letter */}
          <g transform="rotate(-11 26 42)">
            {/* Open back flap */}
            <path
              d="M9 29 L24.5 18.5 C25.6 17.8 27 17.8 28.1 18.5 L43 29 Z"
              fill="url(#fmEnvBack)"
              stroke="#FDE68A"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            {/* Peeking ivory letter card */}
            <rect
              x="14"
              y="16.5"
              width="24"
              height="22"
              rx="3"
              fill="url(#fmLetter)"
              stroke="#FCD5CE"
              strokeWidth="0.8"
            />
            {/* Letter lines + tiny heart seal */}
            <line x1="18.5" y1="22" x2="33" y2="22" stroke="#F4A3B4" strokeWidth="1.7" strokeLinecap="round" />
            <line x1="18.5" y1="26.5" x2="29.5" y2="26.5" stroke="#F8C4CE" strokeWidth="1.5" strokeLinecap="round" />
            <path
              d="M32.5 28.5 C32.5 28.5 30 26.8 30 25.3 C30 24.5 30.6 24 31.3 24 C31.8 24 32.2 24.3 32.5 24.7 C32.8 24.3 33.2 24 33.7 24 C34.4 24 35 24.5 35 25.3 C35 26.8 32.5 28.5 32.5 28.5 Z"
              fill="#E11D48"
            />
            {/* Front pocket of envelope */}
            <rect
              x="9"
              y="28.5"
              width="34"
              height="24.5"
              rx="4.2"
              fill="url(#fmEnvBody)"
              stroke="url(#fmGoldRim)"
              strokeWidth="1.15"
            />
            {/* Envelope V-fold highlight */}
            <path
              d="M10.2 30 L26 42.2 L41.8 30"
              fill="none"
              stroke="#FDE68A"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.88"
            />
            {/* Bottom diagonal fold accents */}
            <path
              d="M10.5 51.5 L21 41.5 M41.5 51.5 L31 41.5"
              stroke="rgba(255, 224, 150, 0.36)"
              strokeWidth="1"
              strokeLinecap="round"
            />
            {/* Gold coin seal button on envelope */}
            <circle cx="26" cy="41.8" r="4.1" fill="#FDE047" stroke="#FFFBEB" strokeWidth="0.9" />
            <circle cx="26" cy="41.8" r="2.7" fill="#F59E0B" opacity="0.55" />
          </g>

          {/* Right-front: Adorable Chibi Lucky Golden-Coral Messenger Bird */}
          <g transform="translate(2, 1)">
            {/* Little cute orange feet */}
            <path
              d="M46 53.5 L45 57.5 M45 57.5 L42.5 58.2 M45 57.5 L47.2 58.5"
              stroke="#B45309"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M54.5 54 L54.5 58 M54.5 58 L52.3 58.8 M54.5 58 L57 58.6"
              stroke="#B45309"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Tail feather peeking right */}
            <path
              d="M65 38.5 C71 34 76.5 34.5 77.5 37 C78.2 39 74 42.2 68 43.2 Z"
              fill="#0D9488"
            />
            <path
              d="M66 41 C72 39 77 41 76.5 43.2 C76 45 71 46 65.5 45.2 Z"
              fill="#14B8A6"
            />

            {/* Plump warm golden-cream body */}
            <ellipse
              cx="52.5"
              cy="37"
              rx="15.8"
              ry="17.8"
              fill="url(#fmBirdBelly)"
              stroke="#F59E0B"
              strokeWidth="0.7"
            />

            {/* Soft coral-vermilion head hood & cute feather tuft */}
            <path
              d="M38 30.5 C38 20.8 44.5 15.8 52.8 15.8 C61 15.8 67.5 21 67.8 31.2 C63.8 28 60.2 26 57.2 24.8 C55 23.9 53.6 22.8 52.5 22.2 C51.2 23 49.4 24.4 46.8 25.8 C43.8 27.3 40.5 28.8 38 30.5 Z"
              fill="url(#fmBirdCrown)"
            />
            {/* Playful top crown tuft */}
            <path
              d="M51 16.5 C50 12.6 52.2 11 54.4 12.6 C55.6 11.4 57.4 12.5 56.5 16.3 Z"
              fill="#F0473E"
            />

            {/* Glossy forehead specular */}
            <ellipse
              cx="53.5"
              cy="19.5"
              rx="5.2"
              ry="1.9"
              fill="rgba(255, 255, 255, 0.34)"
              transform="rotate(-8 53.5 19.5)"
            />

            {/* Rosy blush cheeks */}
            <ellipse cx="42.5" cy="36.2" rx="3.1" ry="2.1" fill="#FB7185" opacity="0.58" />
            <ellipse cx="59.8" cy="36.2" rx="3.1" ry="2.1" fill="#FB7185" opacity="0.58" />

            {/* Expressive dark glossy eyes with crisp double catchlights */}
            <circle cx="45.2" cy="32.2" r="2.75" fill="#2A1614" />
            <circle cx="44.3" cy="31.2" r="1.05" fill="#FFFFFF" />
            <circle cx="46.2" cy="33.1" r="0.45" fill="#FFFFFF" opacity="0.85" />

            <circle cx="56.4" cy="32.2" r="2.75" fill="#2A1614" />
            <circle cx="55.5" cy="31.2" r="1.05" fill="#FFFFFF" />
            <circle cx="57.4" cy="33.1" r="0.45" fill="#FFFFFF" opacity="0.85" />

            {/* Cute little sculpted beak */}
            <path
              d="M48.8 34.4 L52.8 34.4 L50.8 37.8 Z"
              fill="#D97706"
              stroke="#92400E"
              strokeWidth="0.6"
              strokeLinejoin="round"
            />
            <path d="M49.5 34.8 L52.1 34.8 L50.8 36.4 Z" fill="#FDE047" opacity="0.65" />

            {/* Folded jade-emerald wing perched neatly on right side */}
            <path
              d="M59.5 37.8 C63.2 35.5 69.5 37.6 70.6 42.4 C71.4 45.8 67.8 49.4 63.4 49 C59.4 48.6 57.6 44.5 58.2 40.8 C58.4 39.4 58.8 38.3 59.5 37.8 Z"
              fill="url(#fmBirdWing)"
              stroke="#A7F3D0"
              strokeWidth="0.7"
            />
            <path
              d="M61.8 41.2 C64.2 41 66.8 42.4 67.8 44.2"
              stroke="rgba(255, 255, 255, 0.36)"
              strokeWidth="1"
              strokeLinecap="round"
              fill="none"
            />
          </g>

          {/* Tiny golden twinkle sparkle above envelope */}
          <path
            d="M15 11 L16.2 14 L19.2 15.2 L16.2 16.4 L15 19.4 L13.8 16.4 L10.8 15.2 L13.8 14 Z"
            fill="#FBBF24"
          />
        </svg>

          {/* Overlapping Sculpted Glossy 「好友」 Nameplate */}
          <span className="rp-friends-plaque relative z-10 inline-flex items-center justify-center h-[20px] px-3 rounded-full text-[11px] font-extrabold leading-none text-white tracking-[0.06em] whitespace-nowrap">
            好友
          </span>
        </div>
      </button>
    </div>
  );
};

interface FriendsLeaderboardSheetProps {
  myUid: string;
  myWithdrawCount: number;
  dailyMaxPerFriend: number;
  dailyMaxTotal: number;
  todayHelpedCount: number;
  partners: AssistedPartner[];
  todaySlots: AssistSlot[];
  busyPartnerUid: string | null;
  onHelpPartner: (partner: AssistedPartner) => void;
  onAddFriend: (friendUid: string) => Promise<boolean>;
  onRemoveFriend: (friendUid: string) => Promise<void>;
  onCopyMyUid: (uid: string) => void;
  onClose: () => void;
}

/** Subtle decorative celebratory ribbon/sparkle watermark on Top-3 cards */
const TopCardSparkleArt: React.FC<{ rank: number }> = ({ rank }) => {
  const accent =
    rank === 1 ? '#F59E0B' : rank === 2 ? '#94A3B8' : '#D97706';
  return (
    <svg
      viewBox="0 0 110 64"
      aria-hidden="true"
      className="pointer-events-none absolute right-0 top-0 h-full w-[110px] opacity-25"
    >
      <circle cx="88" cy="14" r="24" fill={accent} opacity="0.18" />
      <path
        d="M52 10 L53.3 13.3 L56.6 14.6 L53.3 15.9 L52 19.2 L50.7 15.9 L47.4 14.6 L50.7 13.3 Z"
        fill={accent}
      />
      <path
        d="M72 44 L73 46.5 L75.5 47.5 L73 48.5 L72 51 L71 48.5 L68.5 47.5 L71 46.5 Z"
        fill={accent}
      />
      <circle cx="64" cy="24" r="2" fill={accent} opacity="0.65" />
    </svg>
  );
};

export const FriendsLeaderboardSheet: React.FC<FriendsLeaderboardSheetProps> = ({
  myUid,
  myWithdrawCount,
  dailyMaxPerFriend,
  dailyMaxTotal,
  todayHelpedCount,
  partners,
  busyPartnerUid,
  onHelpPartner,
  onAddFriend,
  onCopyMyUid,
  onClose,
}) => {
  const remainingTotal = Math.max(0, dailyMaxTotal - todayHelpedCount);
  const isTotalMaxed = todayHelpedCount >= dailyMaxTotal;
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState<'list' | 'add'>('list');
  const [friendUidInput, setFriendUidInput] = useState('');
  const [addingFriend, setAddingFriend] = useState(false);

  // Compute canonical red-packet leaderboard rank for every friend and for me
  const { rankMap, myRank } = useMemo(() => {
    const entries = [
      ...partners.map((p) => ({
        id: p.uid,
        count: p.totalWithdrawCount ?? 0,
        progress: p.partnerProgress,
      })),
      { id: '__ME__', count: myWithdrawCount, progress: 5000 },
    ].sort((a, b) => b.count - a.count || b.progress - a.progress);

    const map = new Map<string, number>();
    let mine = entries.length;
    entries.forEach((item, idx) => {
      if (item.id === '__ME__') {
        mine = idx + 1;
      } else {
        map.set(item.id, idx + 1);
      }
    });
    return { rankMap: map, myRank: mine };
  }, [partners, myWithdrawCount]);

  // Always ranked by cumulative red-packet claim count (descending); search by nickname only
  const displayPartners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? partners.filter((p) => p.nickname.toLowerCase().includes(q))
      : partners;

    return [...filtered].sort((a, b) => {
      const diff = (b.totalWithdrawCount ?? 0) - (a.totalWithdrawCount ?? 0);
      if (diff !== 0) return diff;
      return b.partnerProgress - a.partnerProgress;
    });
  }, [partners, searchQuery]);

  const handleSubmitAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = friendUidInput.trim();
    if (!cleaned || addingFriend) return;
    setAddingFriend(true);
    try {
      const ok = await onAddFriend(cleaned);
      if (ok) {
        setFriendUidInput('');
        setView('list');
      }
    } finally {
      setAddingFriend(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 lg:absolute lg:inset-0 bg-[#1F1618]/50 backdrop-blur-[3px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={view === 'list' ? '好友排行' : '添加互助好友'}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[80%] max-h-[660px] rounded-t-[28px] overflow-hidden shadow-[0_-20px_50px_-10px_rgba(31,22,24,0.34)] flex flex-col animate-sheet-up"
      >
        {/* Festive Crimson-Gold Satin Top Header */}
        <div className="rp-friends-sheet-header shrink-0 px-4 pt-2.5 pb-3.5 relative">
          <div className="w-9 h-1 rounded-full bg-white/35 mx-auto mb-2" aria-hidden="true" />

          <div className="relative flex items-center justify-center min-h-[28px]">
            {view === 'add' ? (
              <button
                type="button"
                onClick={() => setView('list')}
                className="absolute left-0 flex items-center gap-0.5 text-[12.5px] font-semibold text-white/90 hover:text-white cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                返回
              </button>
            ) : (
              <span className="absolute left-0 text-[11px] font-medium text-[#FFE6EC] tabular-nums">
                共 {partners.length} 位好友
              </span>
            )}

            <h2 className="text-[17px] font-black text-white tracking-[0.06em] drop-shadow-[0_1.5px_2px_rgba(136,19,55,0.45)]">
              {view === 'list' ? '好友排行' : '添加互助好友'}
            </h2>

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭好友排行"
              className="absolute right-0 w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 border border-white/35 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Sleek Recessed Translucent Search Input (List View) */}
          {view === 'list' && (
            <>
              <div className="mt-3 relative">
                <Search className="w-3.5 h-3.5 text-white/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索好友昵称"
                  className="w-full h-[34px] pl-9 pr-8 rounded-full bg-white/18 border border-white/30 text-[12px] text-white placeholder:text-white/75 focus:outline-none focus:bg-white/25 focus:border-[#FDE68A]/70 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="清空搜索"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white/20 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-white/90 tabular-nums">
                <span>
                  今日已助力{' '}
                  <strong className="font-bold text-white">
                    {todayHelpedCount}
                  </strong>
                  /{dailyMaxTotal} 次
                </span>
                <span className={isTotalMaxed ? 'font-semibold text-[#FFE6A8]' : 'text-[#FFE6EC]'}>
                  {isTotalMaxed ? '今日助力次数已用完' : `今日剩余 ${remainingTotal} 次`}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Scrollable Content Tray */}
        {view === 'list' ? (
          <>
            <div className="rp-friends-sheet-tray flex-1 overflow-y-auto soft-scroll px-3.5 pt-3 pb-4">
              {displayPartners.length === 0 ? (
                <div className="py-12 px-4 rounded-[20px] bg-white/80 text-center">
                  <p className="text-[12.5px] font-medium text-[#7A666B]">
                    {searchQuery.trim()
                      ? '没有找到匹配的好友'
                      : '还没有好友，快通过 ID 添加互助好友吧'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setView('add')}
                    className="mt-3 h-[32px] px-4 rounded-full rp-task-cta text-white text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    添加互助好友
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {displayPartners.map((partner) => {
                    const rank = rankMap.get(partner.uid) ?? partners.length + 1;
                    const claimCount = partner.totalWithdrawCount ?? 0;
                    const isLocked = partner.partnerStatus === 'LOCKED_TODAY';
                    const isMaxed = partner.todayHelpedByMe >= dailyMaxPerFriend;
                    const isBlocked = isLocked || isMaxed || isTotalMaxed;
                    const isBusy = busyPartnerUid === partner.uid;
                    const partnerPct = Math.min(100, Math.round(partner.partnerProgress / 100));

                    const cardClass =
                      rank === 1
                        ? 'rp-friend-card-gold'
                        : rank === 2
                          ? 'rp-friend-card-silver'
                          : rank === 3
                            ? 'rp-friend-card-bronze'
                            : 'rp-friend-card';

                    return (
                      <div
                        key={partner.uid}
                        className={`${cardClass} relative overflow-hidden rounded-[18px] px-2.5 py-2.5 flex items-center justify-between gap-2`}
                      >
                        {rank <= 3 && <TopCardSparkleArt rank={rank} />}

                        <div className="relative z-10 flex items-center gap-2 min-w-0 flex-1">
                          {/* Rank Medal / Numeral */}
                          <RankMedal rank={rank} />

                          {/* WeChat Circular Photo Avatar with Plump Golden Star Badge */}
                          <div className="relative shrink-0">
                            <WeChatAvatar
                              uid={partner.uid}
                              nickname={partner.nickname}
                              avatarText={partner.avatarText}
                              avatarColor={partner.avatarColor}
                              src={partner.avatarUrl}
                              className={`w-[44px] h-[44px] shadow-sm ${
                                rank === 1
                                  ? 'ring-[2.5px] ring-[#FBBF24] shadow-[0_3px_10px_-2px_rgba(245,158,11,0.45)]'
                                  : rank === 2
                                    ? 'ring-[2px] ring-[#CBD5E1]'
                                    : rank === 3
                                      ? 'ring-[2px] ring-[#E8B189]'
                                      : 'ring-[2px] ring-white'
                              }`}
                              textClassName="text-[14px]"
                            />
                            <AvatarLevelStar count={claimCount} />
                          </div>

                          {/* Ultra-Clean 2-Line Info Stack */}
                          <div className="min-w-0 flex-1 pl-1">
                            {/* Line 1: Refined Warm-Chestnut WeChat Nickname */}
                            <div
                              className={`text-[14.5px] truncate leading-snug ${
                                rank <= 3 ? 'rp-friend-nickname-top' : 'rp-friend-nickname'
                              }`}
                            >
                              {partner.nickname}
                            </div>

                            {/* Line 2: Compact 38px Progress Bar + Full Unclipped Progress & Assisted Count */}
                            <div className="flex items-center gap-1.5 mt-1.5 min-w-0">
                              <div className="w-[38px] h-[5px] rounded-full bg-[#1F1618]/[0.08] overflow-hidden shrink-0">
                                <div
                                  className={`h-full rounded-full ${
                                    isLocked ? 'bg-[#10B981]' : 'rp-progress-ruby-gold'
                                  }`}
                                  style={{ width: `${isLocked ? 100 : partnerPct}%` }}
                                />
                              </div>
                              <span className="text-[10.5px] text-[#7A615B] tabular-nums whitespace-nowrap shrink-0">
                                {isLocked ? (
                                  <span className="text-[#059669] font-semibold">今日已领满</span>
                                ) : (
                                  <span>{formatBpsPercent(partner.partnerProgress)}</span>
                                )}
                                <span className="mx-0.5 text-[#C5B2B7]">·</span>
                                <span className="text-[#947A74]">
                                  已助{partner.todayHelpedByMe}/{dailyMaxPerFriend}
                                </span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Compact Sculpted 3-Char Action Button */}
                        <button
                          type="button"
                          onClick={() => onHelpPartner(partner)}
                          disabled={isBusy || isBlocked}
                          className={`relative z-10 w-[62px] h-[30px] rounded-full text-[12px] font-bold whitespace-nowrap shrink-0 transition-all flex items-center justify-center gap-1 ${
                            isBlocked
                              ? 'bg-[#1F1618]/[0.06] text-[#8C7B7E] cursor-not-allowed'
                              : 'rp-task-cta text-white active:scale-[0.95] cursor-pointer'
                          }`}
                        >
                          {isBusy ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : isTotalMaxed ? (
                            '已达上限'
                          ) : isLocked ? (
                            '已领满'
                          ) : isMaxed ? (
                            '已助满'
                          ) : (
                            '去助力'
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Deep Ruby-Velvet Sticky My Rank Dock + Generous Bottom Breathing Room */}
            <div className="rp-friends-footer-dock shrink-0 px-4 pt-4 pb-[max(28px,calc(env(safe-area-inset-bottom)+20px))] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {myRank <= 3 ? (
                  <RankMedal rank={myRank} />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-white/15 border border-[#FDE68A]/45 flex items-center justify-center text-[11.5px] font-extrabold text-[#FFF3C4] tabular-nums shrink-0">
                    {myRank}
                  </span>
                )}
                <div className="relative shrink-0">
                  <WeChatAvatar
                    uid={myUid}
                    nickname={MY_WECHAT_PROFILE.nickname}
                    avatarText={MY_WECHAT_PROFILE.avatarText}
                    avatarColor={MY_WECHAT_PROFILE.avatarColor}
                    src={MY_WECHAT_PROFILE.avatarUrl}
                    className="w-[44px] h-[44px] ring-[2px] ring-[#FDE68A]/85 shadow-sm"
                    textClassName="text-[13.5px]"
                  />
                  <AvatarLevelStar count={myWithdrawCount} />
                </div>
                <div className="min-w-0 pl-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14.5px] font-extrabold text-[#FFFDF8] tracking-[0.02em] leading-snug drop-shadow-[0_1px_1.5px_rgba(120,14,40,0.4)] truncate">
                      {MY_WECHAT_PROFILE.nickname}
                    </span>
                    <span className="text-[11px] font-medium text-[#FFE89E]/90 tabular-nums shrink-0">
                      我 · 第 {myRank} 名
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-white/85 mt-1 tabular-nums">
                    <span>ID {myUid}</span>
                    <button
                      type="button"
                      onClick={() => onCopyMyUid(myUid)}
                      className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded-full bg-white/15 hover:bg-white/25 text-[#FFF3C4] font-semibold transition-colors cursor-pointer"
                    >
                      <Copy className="w-2.5 h-2.5" />
                      复制
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setView('add')}
                className="rp-gold-pill-btn h-[36px] px-4 rounded-full text-[12px] font-extrabold flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                添加好友
              </button>
            </div>
          </>
        ) : (
          /* Centered, Sculpted Warm-Pearl Add Mutual Friend Card */
          <div className="rp-friends-sheet-tray flex-1 overflow-y-auto soft-scroll px-5 py-6 flex flex-col items-center justify-center">
            <div className="rp-friend-card relative overflow-hidden w-full rounded-[26px] px-5 pt-6 pb-6">
              {/* Subtle festive champagne ambient wash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-[radial-gradient(circle,rgba(254,215,102,0.28)_0%,rgba(255,214,226,0.14)_48%,transparent_72%)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-14 -left-10 w-36 h-36 rounded-full bg-[radial-gradient(circle,rgba(255,182,198,0.22)_0%,transparent_70%)]"
              />

              {/* Centered Personal Identity Header */}
              <div className="relative z-10 flex flex-col items-center text-center">
                <div className="relative">
                  <WeChatAvatar
                    uid={myUid}
                    nickname={MY_WECHAT_PROFILE.nickname}
                    avatarText={MY_WECHAT_PROFILE.avatarText}
                    avatarColor={MY_WECHAT_PROFILE.avatarColor}
                    src={MY_WECHAT_PROFILE.avatarUrl}
                    className="w-[54px] h-[54px] ring-[2.5px] ring-[#FCD34D] shadow-[0_6px_16px_-4px_rgba(225,29,72,0.28)]"
                    textClassName="text-[16px]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 -right-1 w-[20px] h-[20px] rounded-full bg-gradient-to-br from-[#FF5478] to-[#E11D48] text-white flex items-center justify-center ring-[2px] ring-white shadow-sm"
                  >
                    <UserPlus className="w-2.5 h-2.5" strokeWidth={2.6} />
                  </span>
                </div>

                <h3 className="mt-3 text-[15.5px] rp-friend-nickname leading-snug">
                  输入 ID 互加好友
                </h3>
                <p className="mt-1 text-[11.5px] text-[#8E7672] leading-relaxed">
                  添加后双方好友排行自动互现，随时互相助力
                </p>

                {/* Sculpted Personal ID Ticket Strip */}
                <div className="mt-4 w-full flex items-center justify-between px-4 py-2.5 rounded-[16px] bg-gradient-to-r from-[#FFF8F4] via-[#FFF4F6] to-[#FFF8EE] border border-[#F8D9E0] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11.5px] font-medium text-[#8C706B] whitespace-nowrap">
                      我的 ID
                    </span>
                    <strong className="text-[16px] font-extrabold font-mono tracking-[0.06em] text-[#6B3219] tabular-nums">
                      {myUid}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCopyMyUid(myUid)}
                    className="h-[28px] px-3 rounded-full bg-white hover:bg-[#FFF5F7] text-[#D81B45] border border-[#FBC4D0] text-[11px] font-bold inline-flex items-center gap-1 shadow-[0_2px_6px_-2px_rgba(225,29,72,0.16)] active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    <Copy className="w-3 h-3" />
                    复制 ID
                  </button>
                </div>
              </div>

              {/* Clean Recessed Input & Glossy Primary Submit */}
              <form onSubmit={handleSubmitAddFriend} className="relative z-10 mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="sheet-mutual-friend-uid"
                    className="block text-[12px] font-bold text-[#6E3921] mb-2 pl-1"
                  >
                    对方好友 ID
                  </label>
                  <div className="relative">
                    <input
                      id="sheet-mutual-friend-uid"
                      type="text"
                      value={friendUidInput}
                      onChange={(e) => setFriendUidInput(e.target.value)}
                      placeholder="请输入对方好友 ID"
                      className="w-full h-[46px] px-4 pr-10 rounded-[16px] bg-[#FAF4F5] border-[1.5px] border-[#EED8DF] text-[14px] font-medium text-[#2A181B] placeholder:text-[#B0989D] placeholder:font-normal shadow-[inset_0_1.5px_3px_rgba(136,19,55,0.05)] focus:outline-none focus:bg-white focus:border-[#F04568] focus:ring-[3px] focus:ring-[#F43F5E]/14 transition-all"
                    />
                    {friendUidInput && (
                      <button
                        type="button"
                        onClick={() => setFriendUidInput('')}
                        aria-label="清空输入"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#1F1618]/10 hover:bg-[#1F1618]/15 text-[#7A6267] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!friendUidInput.trim() || addingFriend}
                  className={`w-full h-[46px] rounded-full text-[14.5px] font-extrabold tracking-[0.04em] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    !friendUidInput.trim() || addingFriend
                      ? 'bg-gradient-to-r from-[#F6BAC8] to-[#F7B8AC] text-white/95 shadow-none cursor-not-allowed'
                      : 'rp-task-cta text-white active:scale-[0.97]'
                  }`}
                >
                  {addingFriend ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      正在添加...
                    </>
                  ) : (
                    '确认添加好友'
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
