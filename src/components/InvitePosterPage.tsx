import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Download, MessageCircle } from 'lucide-react';
import { APP_ICON_520 } from '../utils/assets';
import { copyTextWithFallback } from '../utils/api';

interface InvitePosterPageProps {
  shareCode: string;
  progress: number;
  directRatePct: number;
  indirectRatePct: number;
  onBack: () => void;
  onCopyCode: () => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

interface PosterTheme {
  id: 'ruby-gold' | 'obsidian-gold' | 'ivory-blush';
  name: string;
  badge: string;
  headline: string;
  subline: string;
  highlights: [string, string, string];
  bgStyle: string;
  borderColor: string;
  innerFrameColor: string;
  kickerBg: string;
  kickerColor: string;
  headlineClass: string;
  sublineColor: string;
  bracketColor: string;
  qrCaptionColor: string;
  footerBg: string;
  footerText: string;
  footerDivider: string;
  // Canvas export palette
  canvasBgStops: [string, string, string];
  canvasDark: boolean;
  canvasHeadlineColor: string;
  canvasSubColor: string;
  canvasBracketColor: string;
}

const POSTER_THEMES: PosterTheme[] = [
  {
    id: 'ruby-gold',
    name: '红金盛宴',
    badge: '天天520 · 好友助力领现金',
    headline: '天天领 5.20 元',
    subline: '好友助力加速 · 达标提现秒到账',
    highlights: ['领 ¥5.20', '助力加速', '直推分成'],
    bgStyle:
      'radial-gradient(120% 80% at 50% 0%, #FF5E7A 0%, #E91E4D 48%, #C4123D 100%)',
    borderColor: 'rgba(255, 224, 150, 0.45)',
    innerFrameColor: 'rgba(255, 232, 170, 0.24)',
    kickerBg: 'rgba(255, 255, 255, 0.16)',
    kickerColor: '#FFF5D6',
    headlineClass:
      'bg-gradient-to-b from-[#FFFFFF] via-[#FFF6D6] to-[#FFD978] bg-clip-text text-transparent',
    sublineColor: 'rgba(255, 240, 244, 0.9)',
    bracketColor: '#E11D48',
    qrCaptionColor: '#5B494D',
    footerBg: 'rgba(122, 10, 38, 0.24)',
    footerText: '#FFF3D1',
    footerDivider: 'rgba(255, 232, 170, 0.28)',
    canvasBgStops: ['#FF4D6D', '#E11D48', '#B91038'],
    canvasDark: true,
    canvasHeadlineColor: '#FFF2C2',
    canvasSubColor: 'rgba(255, 240, 244, 0.9)',
    canvasBracketColor: '#E11D48',
  },
  {
    id: 'obsidian-gold',
    name: '黑金尊享',
    badge: '天天520 · 合伙人分成计划',
    headline: '邀好友 享分成',
    subline: '好友每次提现 · 同步尊享团队奖励',
    highlights: ['直推高返', '间推持续', '进度保留'],
    bgStyle:
      'radial-gradient(110% 75% at 50% 0%, #3A232B 0%, #1F1418 52%, #120B0E 100%)',
    borderColor: 'rgba(236, 198, 126, 0.42)',
    innerFrameColor: 'rgba(236, 198, 126, 0.2)',
    kickerBg: 'rgba(236, 198, 126, 0.14)',
    kickerColor: '#F3D495',
    headlineClass:
      'bg-gradient-to-b from-[#FFF6DC] via-[#F2CF88] to-[#D4A24E] bg-clip-text text-transparent',
    sublineColor: 'rgba(230, 212, 204, 0.82)',
    bracketColor: '#C59238',
    qrCaptionColor: '#4A3B3E',
    footerBg: 'rgba(236, 198, 126, 0.1)',
    footerText: '#F0CF8E',
    footerDivider: 'rgba(236, 198, 126, 0.24)',
    canvasBgStops: ['#362028', '#1F1418', '#120B0E'],
    canvasDark: true,
    canvasHeadlineColor: '#F3D28C',
    canvasSubColor: 'rgba(230, 212, 204, 0.85)',
    canvasBracketColor: '#C59238',
  },
  {
    id: 'ivory-blush',
    name: '晨光暖桃',
    badge: '天天520 · 一起轻松赚零花',
    headline: '好礼一起领',
    subline: '扫码即刻加入 · 互助加速更快提现',
    highlights: ['轻松打卡', '互助加速', '提现秒到'],
    bgStyle:
      'radial-gradient(115% 80% at 50% 0%, #FFFFFF 0%, #FFF1F4 52%, #FFE5DC 100%)',
    borderColor: 'rgba(244, 152, 170, 0.36)',
    innerFrameColor: 'rgba(225, 29, 72, 0.1)',
    kickerBg: 'rgba(225, 29, 72, 0.08)',
    kickerColor: '#D81B45',
    headlineClass: 'text-[#1F1618]',
    sublineColor: '#765F64',
    bracketColor: '#E11D48',
    qrCaptionColor: '#5E4B4F',
    footerBg: 'rgba(255, 255, 255, 0.72)',
    footerText: '#6B5257',
    footerDivider: 'rgba(225, 29, 72, 0.15)',
    canvasBgStops: ['#FFFDFD', '#FFF0F3', '#FFE3DA'],
    canvasDark: false,
    canvasHeadlineColor: '#1F1618',
    canvasSubColor: '#765F64',
    canvasBracketColor: '#E11D48',
  },
];

// Deterministic high-density 21x21 QR matrix generator (Version-1 style with finder patterns)
function buildQrMatrix(seed: string): boolean[][] {
  const N = 21;
  const grid: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
  const reserved: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
        reserved[rr][cc] = true;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          grid[rr][cc] = false;
        } else if (
          r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          grid[rr][cc] = true;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, N - 7);
  placeFinder(N - 7, 0);

  // Timing patterns
  for (let i = 8; i < N - 8; i += 1) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Reserve a clean 5x5 center badge zone for the brand icon
  for (let r = 8; r <= 12; r += 1) {
    for (let c = 8; c <= 12; c += 1) {
      reserved[r][c] = true;
      grid[r][c] = false;
    }
  }

  // Deterministic PRNG seeded by share code
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const nextBit = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return (h >>> 0) % 100 < 52;
  };

  for (let r = 0; r < N; r += 1) {
    for (let c = 0; c < N; c += 1) {
      if (!reserved[r][c]) {
        grid[r][c] = nextBit();
      }
    }
  }

  return grid;
}

const CenterQrCode: React.FC<{ seed: string; bracketColor: string }> = ({
  seed,
  bracketColor,
}) => {
  const matrix = useMemo(() => buildQrMatrix(seed), [seed]);
  const N = matrix.length;

  return (
    <div className="relative inline-flex items-center justify-center p-2.5">
      {/* 4 delicate viewfinder scan brackets */}
      <span
        aria-hidden="true"
        className="absolute top-0 left-0 w-3.5 h-3.5 rounded-tl-[6px] border-t-[2.2px] border-l-[2.2px]"
        style={{ borderColor: bracketColor }}
      />
      <span
        aria-hidden="true"
        className="absolute top-0 right-0 w-3.5 h-3.5 rounded-tr-[6px] border-t-[2.2px] border-r-[2.2px]"
        style={{ borderColor: bracketColor }}
      />
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-0 w-3.5 h-3.5 rounded-bl-[6px] border-b-[2.2px] border-l-[2.2px]"
        style={{ borderColor: bracketColor }}
      />
      <span
        aria-hidden="true"
        className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-br-[6px] border-b-[2.2px] border-r-[2.2px]"
        style={{ borderColor: bracketColor }}
      />

      <div className="relative w-[138px] h-[138px] rounded-[10px] bg-white p-1.5">
        <svg viewBox={`0 0 ${N} ${N}`} className="w-full h-full block" aria-label="下载二维码">
          {matrix.map((row, r) =>
            row.map((filled, c) =>
              filled ? (
                <rect
                  key={`${r}_${c}`}
                  x={c + 0.06}
                  y={r + 0.06}
                  width={0.88}
                  height={0.88}
                  rx={0.18}
                  fill="#1F1618"
                />
              ) : null
            )
          )}
        </svg>

        {/* Centered Brand Seal inside QR */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[30px] h-[30px] rounded-[8px] bg-white p-[2.5px] shadow-[0_2px_6px_rgba(31,22,24,0.16)]">
            <div className="w-full h-full rounded-[6px] overflow-hidden">
              <img
                src={APP_ICON_520}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.36]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const InvitePosterPage: React.FC<InvitePosterPageProps> = ({
  shareCode,
  onBack,
  onToast,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const activeTheme = POSTER_THEMES[activeIndex];

  const scrollToSlide = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(POSTER_THEMES.length - 1, idx));
    setActiveIndex(safeIdx);
    const el = scrollerRef.current;
    if (el) {
      const target = el.children[safeIdx] as HTMLElement | undefined;
      target?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleSavePoster = () => {
    const theme = POSTER_THEMES[activeIndex];
    const W = 750;
    const H = 1140;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Rich background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W * 0.3, H);
    bgGrad.addColorStop(0, theme.canvasBgStops[0]);
    bgGrad.addColorStop(0.52, theme.canvasBgStops[1]);
    bgGrad.addColorStop(1, theme.canvasBgStops[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative ambient glow behind QR
    const halo = ctx.createRadialGradient(W / 2, 600, 40, W / 2, 600, 360);
    halo.addColorStop(
      0,
      theme.canvasDark ? 'rgba(255, 224, 150, 0.22)' : 'rgba(255, 100, 130, 0.12)'
    );
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 220, W, 760);

    // Inner delicate border frame
    drawRoundRect(ctx, 28, 28, W - 56, H - 56, 36);
    ctx.strokeStyle = theme.innerFrameColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 2. Top badge pill
    ctx.textAlign = 'center';
    ctx.font = '600 26px "PingFang SC", "Noto Sans SC", sans-serif';
    const badgeW = ctx.measureText(theme.badge).width + 64;
    drawRoundRect(ctx, (W - badgeW) / 2, 86, badgeW, 52, 26);
    ctx.fillStyle = theme.kickerBg;
    ctx.fill();
    ctx.fillStyle = theme.kickerColor;
    ctx.fillText(theme.badge, W / 2, 121);

    // 3. Headline & Subline
    ctx.fillStyle = theme.canvasHeadlineColor;
    ctx.font = '900 72px "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.fillText(theme.headline, W / 2, 232);

    ctx.fillStyle = theme.canvasSubColor;
    ctx.font = '500 28px "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.fillText(theme.subline, W / 2, 288);

    // 4. Centerpiece Porcelain QR Pedestal Card
    const cardW = 540;
    const cardH = 560;
    const cardX = (W - cardW) / 2;
    const cardY = 356;

    ctx.save();
    ctx.shadowColor = 'rgba(31, 22, 24, 0.22)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 18;
    drawRoundRect(ctx, cardX, cardY, cardW, cardH, 38);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    // Draw 21x21 QR Code centered inside the pedestal
    const matrix = buildQrMatrix(`${theme.id}_${shareCode}`);
    const qrSize = 356;
    const qrX = (W - qrSize) / 2;
    const qrY = cardY + 62;
    const cell = qrSize / matrix.length;

    // 4 viewfinder corner brackets
    const bPad = 18;
    const bLen = 30;
    ctx.strokeStyle = theme.canvasBracketColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    // top-left
    ctx.beginPath();
    ctx.moveTo(qrX - bPad, qrY - bPad + bLen);
    ctx.lineTo(qrX - bPad, qrY - bPad);
    ctx.lineTo(qrX - bPad + bLen, qrY - bPad);
    // top-right
    ctx.moveTo(qrX + qrSize + bPad - bLen, qrY - bPad);
    ctx.lineTo(qrX + qrSize + bPad, qrY - bPad);
    ctx.lineTo(qrX + qrSize + bPad, qrY - bPad + bLen);
    // bottom-left
    ctx.moveTo(qrX - bPad, qrY + qrSize + bPad - bLen);
    ctx.lineTo(qrX - bPad, qrY + qrSize + bPad);
    ctx.lineTo(qrX - bPad + bLen, qrY + qrSize + bPad);
    // bottom-right
    ctx.moveTo(qrX + qrSize + bPad - bLen, qrY + qrSize + bPad);
    ctx.lineTo(qrX + qrSize + bPad, qrY + qrSize + bPad);
    ctx.lineTo(qrX + qrSize + bPad, qrY + qrSize + bPad - bLen);
    ctx.stroke();

    ctx.fillStyle = '#1F1618';
    matrix.forEach((row, r) => {
      row.forEach((filled, c) => {
        if (!filled) return;
        drawRoundRect(
          ctx,
          qrX + c * cell + 0.8,
          qrY + r * cell + 0.8,
          cell - 1.6,
          cell - 1.6,
          3
        );
        ctx.fill();
      });
    });

    // Center 520 badge in QR
    const badgeSize = 72;
    drawRoundRect(
      ctx,
      W / 2 - badgeSize / 2,
      qrY + qrSize / 2 - badgeSize / 2,
      badgeSize,
      badgeSize,
      16
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    drawRoundRect(
      ctx,
      W / 2 - 28,
      qrY + qrSize / 2 - 28,
      56,
      56,
      12
    );
    ctx.fillStyle = '#E11D48';
    ctx.fill();
    ctx.fillStyle = '#FFF5D6';
    ctx.font = '900 22px "PingFang SC", sans-serif';
    ctx.fillText('520', W / 2, qrY + qrSize / 2 + 8);

    // Caption right under QR
    ctx.fillStyle = '#5B494D';
    ctx.font = '600 26px "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.fillText('打开浏览器，扫描二维码下载', W / 2, cardY + cardH - 50);

    // 5. Bottom 3-column highlights strip
    const footY = 972;
    const footW = 620;
    const footX = (W - footW) / 2;
    drawRoundRect(ctx, footX, footY, footW, 84, 24);
    ctx.fillStyle = theme.footerBg;
    ctx.fill();

    ctx.fillStyle = theme.footerText;
    ctx.font = '600 26px "PingFang SC", "Noto Sans SC", sans-serif';
    const colW = footW / 3;
    theme.highlights.forEach((label, idx) => {
      ctx.fillText(label, footX + colW * idx + colW / 2, footY + 51);
      if (idx > 0) {
        ctx.fillStyle = theme.footerDivider;
        ctx.fillRect(footX + colW * idx, footY + 26, 2, 32);
        ctx.fillStyle = theme.footerText;
      }
    });

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `天天520_${theme.name}.png`;
    a.click();
    onToast(`已保存「${theme.name}」专属海报到相册`, 'success');
  };

  const handleShareWechat = () => {
    const shareLink = `https://s.tt520.app/i/${shareCode.replace(/#/g, '')}`;
    void copyTextWithFallback(
      `天天520 领现金，打开浏览器扫码下载加入：${shareLink}`
    );
    onToast(`正在拉起微信，将「${activeTheme.name}」发送给微信好友`, 'success');
  };

  return (
    <div className="flex-1 min-h-full bg-gradient-to-b from-[#F8F4F5] via-[#F5EFF0] to-[#F1E9EB] flex flex-col">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-black/[0.04] pt-[env(safe-area-inset-top)] shrink-0">
        <div className="h-[50px] px-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="返回"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#1F1618] hover:bg-[#F5F1F0] cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[15.5px] font-bold text-[#1F1618] tracking-[-0.01em]">邀请好友</h1>
        <span className="w-9" aria-hidden="true" />
        </div>
      </header>

      {/* Poster Carousel Stage */}
      <div className="flex-1 flex flex-col justify-center py-4 relative">
        <div
          ref={scrollerRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            const slideW = el.clientWidth * 0.8;
            if (slideW > 0) {
              const next = Math.round(el.scrollLeft / slideW);
              setActiveIndex(Math.max(0, Math.min(POSTER_THEMES.length - 1, next)));
            }
          }}
          className="flex gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory px-[10%] py-2"
        >
          {POSTER_THEMES.map((theme, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={theme.id}
                onClick={() => !isActive && scrollToSlide(idx)}
                className={`snap-center shrink-0 w-[80%] rounded-[26px] relative overflow-hidden flex flex-col transition-transform duration-300 ${
                  isActive ? 'scale-100' : 'scale-[0.96] opacity-90 cursor-pointer'
                }`}
                style={{
                  background: theme.bgStyle,
                  border: `1px solid ${theme.borderColor}`,
                  boxShadow:
                    theme.id === 'ivory-blush'
                      ? '0 20px 44px -22px rgba(225, 29, 72, 0.24), 0 4px 14px -6px rgba(31, 22, 24, 0.08)'
                      : '0 22px 46px -20px rgba(31, 22, 24, 0.42)',
                }}
              >
                {/* Delicate architectural background ornament arcs */}
                <svg
                  viewBox="0 0 320 460"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                >
                  <circle
                    cx="160"
                    cy="245"
                    r="150"
                    stroke={theme.innerFrameColor}
                    strokeWidth="1"
                  />
                  <circle
                    cx="160"
                    cy="245"
                    r="112"
                    stroke={theme.innerFrameColor}
                    strokeWidth="0.8"
                    strokeDasharray="3 5"
                  />
                  <path
                    d="M-20 88 Q160 156 340 88"
                    stroke={theme.innerFrameColor}
                    strokeWidth="1"
                  />
                </svg>

                {/* Inner hairline foil frame */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[9px] rounded-[19px]"
                  style={{ border: `1px solid ${theme.innerFrameColor}` }}
                />

                {/* Poster Content */}
                <div className="relative z-10 px-4 pt-5 pb-4 flex flex-col items-center text-center">
                  {/* Top Brand Badge */}
                  <div
                    className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full backdrop-blur-xs"
                    style={{ backgroundColor: theme.kickerBg }}
                  >
                    <span className="w-[18px] h-[18px] rounded-[5px] overflow-hidden ring-1 ring-white/60 shrink-0">
                      <img
                        src={APP_ICON_520}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover scale-[1.36]"
                      />
                    </span>
                    <span
                      className="text-[10.5px] font-semibold tracking-[0.02em] leading-none"
                      style={{ color: theme.kickerColor }}
                    >
                      {theme.badge}
                    </span>
                  </div>

                  {/* Hero Headline & Subline */}
                  <h2
                    className={`mt-3 text-[25px] font-black leading-[1.15] tracking-[-0.01em] ${theme.headlineClass}`}
                  >
                    {theme.headline}
                  </h2>
                  <p
                    className="mt-1.5 text-[11px] font-medium leading-snug"
                    style={{ color: theme.sublineColor }}
                  >
                    {theme.subline}
                  </p>

                  {/* Center-Stage Prominent QR Code Pedestal */}
                  <div
                    className="mt-4 w-full rounded-[20px] bg-white px-4 pt-4 pb-3.5 flex flex-col items-center"
                    style={{
                      boxShadow:
                        theme.id === 'ivory-blush'
                          ? '0 12px 28px -12px rgba(225, 29, 72, 0.16), inset 0 1px 0 rgba(255,255,255,1)'
                          : '0 16px 32px -12px rgba(20, 8, 12, 0.34), inset 0 1px 0 rgba(255,255,255,1)',
                    }}
                  >
                    <CenterQrCode
                      seed={`${theme.id}_${shareCode}`}
                      bracketColor={theme.bracketColor}
                    />
                    <div
                      className="mt-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.01em]"
                      style={{ color: theme.qrCaptionColor }}
                    >
                      <Compass
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: theme.bracketColor }}
                      />
                      <span>打开浏览器，扫描二维码下载</span>
                    </div>
                  </div>

                  {/* Bottom Slim 3-Point Value Strip */}
                  <div
                    className="mt-3.5 w-full rounded-[13px] py-2.5 px-2 flex items-center justify-evenly backdrop-blur-xs"
                    style={{ backgroundColor: theme.footerBg }}
                  >
                    {theme.highlights.map((item, i) => (
                      <React.Fragment key={item}>
                        {i > 0 && (
                          <span
                            aria-hidden="true"
                            className="w-[1px] h-2.5 shrink-0"
                            style={{ backgroundColor: theme.footerDivider }}
                          />
                        )}
                        <span
                          className="text-[10.5px] font-semibold tracking-[0.02em] whitespace-nowrap leading-none px-1"
                          style={{ color: theme.footerText }}
                        >
                          {item}
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Carousel Arrows */}
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label="上一张海报"
          className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 shadow-md items-center justify-center text-[#1F1618] disabled:opacity-25 cursor-pointer transition-opacity"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex + 1)}
          disabled={activeIndex === POSTER_THEMES.length - 1}
          aria-label="下一张海报"
          className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 shadow-md items-center justify-center text-[#1F1618] disabled:opacity-25 cursor-pointer transition-opacity"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Sleek Interactive Style Selector Pills */}
        <div className="mt-3 flex items-center justify-center">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/75 backdrop-blur-md border border-white/90 shadow-[0_4px_14px_-8px_rgba(31,22,24,0.14)]">
            {POSTER_THEMES.map((t, idx) => {
              const selected = idx === activeIndex;
              const swatch =
                t.id === 'ruby-gold'
                  ? 'linear-gradient(135deg, #FF4D6D, #C4123D)'
                  : t.id === 'obsidian-gold'
                    ? 'linear-gradient(135deg, #3A232B, #120B0E)'
                    : 'linear-gradient(135deg, #FFFFFF, #FFD4CA)';
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  className={`h-[26px] px-2.5 rounded-full text-[11px] inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#1F1618] text-white font-semibold shadow-xs'
                      : 'text-[#6E5B5F] hover:text-[#1F1618] font-medium'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/10"
                    style={{ background: swatch }}
                  />
                  <span>{t.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Seamless Curved-Top Bottom Action Dock anchored flush to bottom edge */}
      <div className="bg-white rounded-t-[24px] shadow-[0_-10px_30px_-16px_rgba(31,22,24,0.12)] border-t border-white px-5 pt-4 pb-[max(22px,env(safe-area-inset-bottom))] shrink-0">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleSavePoster}
            className="h-[44px] rounded-full bg-[#F7F2F3] hover:bg-[#EFE8EA] border border-[#E8DFE1] text-[#23181A] text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#4A3B3E] shrink-0" />
            <span>保存专属海报</span>
          </button>

          <button
            type="button"
            onClick={handleShareWechat}
            className="h-[44px] rounded-full bg-gradient-to-b from-[#16CA6C] to-[#07B257] hover:brightness-[1.03] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_8px_18px_-6px_rgba(7,193,96,0.48),inset_0_1px_0.5px_rgba(255,255,255,0.38)] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 fill-current shrink-0" />
            <span>分享微信好友</span>
          </button>
        </div>
      </div>
    </div>
  );
};
