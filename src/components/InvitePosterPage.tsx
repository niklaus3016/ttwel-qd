import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Download, MessageCircle } from 'lucide-react';
import QRCode from 'qrcode';
import { APP_ICON_520 } from '../utils/assets';
import { copyTextWithFallback } from '../utils/api';
import { isNativeAndroid } from '../utils/nativeBridge';
import PosterSaver from '../plugins/PosterSaverPlugin';
import WeChatAuth from '../plugins/WeChatAuthPlugin';

interface InvitePosterPageProps {
  shareCode: string;
  downloadUrl: string;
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
    highlights: ['领 ¥5.20', '助力加速', '购物返利'],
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
    highlights: ['天天红包', '好友互动', '团队分成'],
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

const QR_OPTIONS = {
  width: 512,
  margin: 1,
  errorCorrectionLevel: 'H' as const,
  color: { dark: '#1F1618', light: '#FFFFFF' },
};

function drawImageToCanvas(
  ctx: CanvasRenderingContext2D,
  src: string,
  x: number,
  y: number,
  size: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, x, y, size, size);
      resolve();
    };
    img.onerror = () => reject(new Error('QR_IMAGE_LOAD_FAILED'));
    img.src = src;
  });
}

const CenterQrCode: React.FC<{ qrDataUrl: string; bracketColor: string }> = ({
  qrDataUrl,
  bracketColor,
}) => {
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
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="下载二维码"
            className="w-full h-full block object-contain rounded-[6px]"
          />
        ) : (
          <div className="w-full h-full rounded-[6px] bg-[#F7F2F3]" aria-label="二维码加载中" />
        )}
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

async function buildPosterCanvas(
  theme: PosterTheme,
  shareCode: string,
  downloadUrl: string,
  qrDataUrl: string
): Promise<HTMLCanvasElement> {
  const W = 750;
  const H = 1140;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('CANVAS_NOT_AVAILABLE');
  }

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

  // Delicate architectural ornament circles & arc, matching the on-screen poster
  ctx.save();
  ctx.strokeStyle = theme.innerFrameColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W / 2, 590, 330, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([7, 11]);
  ctx.beginPath();
  ctx.arc(W / 2, 590, 245, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(-30, 205);
  ctx.quadraticCurveTo(W / 2, 285, W + 30, 205);
  ctx.stroke();
  ctx.restore();

  // 2. Top badge pill (with brand icon, matching the on-screen poster)
  const badgeText = theme.badge;
  ctx.font = '600 26px "PingFang SC", "Noto Sans SC", sans-serif';
  const badgeTextW = ctx.measureText(badgeText).width;
  const badgeIconSize = 36;
  const badgeIconGap = 10;
  const badgePadL = 10;
  const badgePadR = 22;
  const badgeW = badgePadL + badgeIconSize + badgeIconGap + badgeTextW + badgePadR;
  const badgeX = (W - badgeW) / 2;
  const badgeY = 86;
  drawRoundRect(ctx, badgeX, badgeY, badgeW, 52, 26);
  ctx.fillStyle = theme.kickerBg;
  ctx.fill();
  try {
    ctx.save();
    drawRoundRect(
      ctx,
      badgeX + badgePadL,
      badgeY + (52 - badgeIconSize) / 2,
      badgeIconSize,
      badgeIconSize,
      10
    );
    ctx.clip();
    await drawImageToCanvas(
      ctx,
      APP_ICON_520,
      badgeX + badgePadL,
      badgeY + (52 - badgeIconSize) / 2,
      badgeIconSize
    );
    ctx.restore();
  } catch {
    // Icon is decorative; keep the text badge if it fails to load
  }
  ctx.fillStyle = theme.kickerColor;
  ctx.textAlign = 'left';
  ctx.fillText(
    badgeText,
    badgeX + badgePadL + badgeIconSize + badgeIconGap,
    badgeY + 35
  );
  ctx.textAlign = 'center';

  // 3. Headline & Subline
  ctx.fillStyle = theme.canvasHeadlineColor;
  ctx.font = '900 72px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(theme.headline, W / 2, 232);

  ctx.fillStyle = theme.canvasSubColor;
  ctx.font = '500 28px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(theme.subline, W / 2, 288);

  // 4. Centerpiece Porcelain QR Pedestal Card
  const cardW = 540;
  const cardH = 590;
  const cardX = (W - cardW) / 2;
  const cardY = 330;

  ctx.save();
  ctx.shadowColor = 'rgba(31, 22, 24, 0.22)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  drawRoundRect(ctx, cardX, cardY, cardW, cardH, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Draw real generic download QR Code centered inside the pedestal
  const qrSize = 320;
  const qrX = (W - qrSize) / 2;
  const qrY = cardY + 48;
  const qrSrc = qrDataUrl || (await QRCode.toDataURL(downloadUrl, QR_OPTIONS));
  await drawImageToCanvas(ctx, qrSrc, qrX, qrY, qrSize);

  // 4 viewfinder corner brackets
  const bPad = 16;
  const bLen = 28;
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

  // Inviter ID pill below QR (label + code inline, matching the on-screen card)
  const idLabel = '邀请人 ID';
  const idLabelFont = '500 20px "PingFang SC", "Noto Sans SC", sans-serif';
  const idCodeFont = '800 32px "JetBrains Mono", monospace';
  ctx.font = idLabelFont;
  const idLabelW = ctx.measureText(idLabel).width;
  ctx.font = idCodeFont;
  const idCodeW = ctx.measureText(shareCode).width;
  const idGap = 10;
  const idPadX = 22;
  const idPillH = 50;
  const idPillW = idPadX + idLabelW + idGap + idCodeW + idPadX;
  const idPillX = (W - idPillW) / 2;
  const idPillY = cardY + 398;
  drawRoundRect(ctx, idPillX, idPillY, idPillW, idPillH, idPillH / 2);
  ctx.fillStyle = '#FFF5F7';
  ctx.fill();
  ctx.strokeStyle = '#FBE4E9';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8E6F74';
  ctx.font = idLabelFont;
  ctx.fillText(idLabel, idPillX + idPadX, idPillY + idPillH / 2 + 1);
  ctx.fillStyle = '#D81B45';
  ctx.font = idCodeFont;
  ctx.fillText(
    shareCode,
    idPillX + idPadX + idLabelW + idGap,
    idPillY + idPillH / 2 + 2
  );
  ctx.textBaseline = 'alphabetic';

  // Caption with compass icon right under inviter ID
  const caption = '扫码下载 · 登录后填写邀请人 ID';
  ctx.font = '600 24px "PingFang SC", "Noto Sans SC", sans-serif';
  const captionW = ctx.measureText(caption).width;
  const captionIconR = 12;
  const captionGap = 12;
  const captionTotalW = captionIconR * 2 + captionGap + captionW;
  const captionStartX = (W - captionTotalW) / 2;
  const captionY = cardY + cardH - 58;
  const captionIconCx = captionStartX + captionIconR;
  const captionIconCy = captionY - 8;
  ctx.strokeStyle = theme.bracketColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(captionIconCx, captionIconCy, captionIconR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(captionIconCx - 5, captionIconCy + 5);
  ctx.lineTo(captionIconCx + 5, captionIconCy - 5);
  ctx.stroke();
  ctx.fillStyle = theme.qrCaptionColor;
  ctx.textAlign = 'left';
  ctx.fillText(caption, captionStartX + captionIconR * 2 + captionGap, captionY);
  ctx.textAlign = 'center';

  // 5. Bottom 3-column highlights strip
  const footY = 972;
  const footW = 540;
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

  return canvas;
}

export const InvitePosterPage: React.FC<InvitePosterPageProps> = ({
  shareCode,
  downloadUrl,
  onBack,
  onToast,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [busyAction, setBusyAction] = useState<'save' | 'share' | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    setQrDataUrl('');
    void QRCode.toDataURL(downloadUrl, QR_OPTIONS)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // QR generation failure leaves placeholder
      });
    return () => {
      active = false;
    };
  }, [downloadUrl]);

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

  const createPosterDataUrl = async () => {
    const theme = POSTER_THEMES[activeIndex];
    const canvas = await buildPosterCanvas(theme, shareCode, downloadUrl, qrDataUrl);
    return { theme, dataUrl: canvas.toDataURL('image/png') };
  };

  const handleSavePoster = async () => {
    if (busyAction) return;
    setBusyAction('save');
    try {
      const { theme, dataUrl } = await createPosterDataUrl();
      const fileName = `天天520_${theme.name}_${Date.now()}.png`;
      if (isNativeAndroid()) {
        const base64 = dataUrl.includes(',')
          ? dataUrl.slice(dataUrl.indexOf(',') + 1)
          : dataUrl;
        const res = await PosterSaver.saveImage({ base64, fileName });
        if (!res?.saved) {
          throw new Error('保存海报失败，请重试');
        }
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = fileName;
        a.click();
      }
      onToast(`已保存「${theme.name}」专属海报到相册`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      onToast(msg || '保存海报失败，请重试', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleShareWechat = async () => {
    if (busyAction) return;
    setBusyAction('share');
    try {
      if (isNativeAndroid()) {
        const installed = await WeChatAuth.isWeChatInstalled().catch(() => ({
          installed: false,
        }));
        if (!installed?.installed) {
          onToast('请先安装微信客户端后再分享', 'error');
          return;
        }
        const { dataUrl } = await createPosterDataUrl();
        const base64 = dataUrl.includes(',')
          ? dataUrl.slice(dataUrl.indexOf(',') + 1)
          : dataUrl;
        await WeChatAuth.shareImage({ base64, scene: 'session' });
        onToast('已打开微信，请选择好友发送海报', 'success');
      } else {
        const shareText = `天天520 领现金，打开浏览器扫码下载：${downloadUrl}\n下载登录后填写邀请人 ID：${shareCode}`;
        void copyTextWithFallback(shareText);
        onToast(`已复制下载链接和邀请人 ID ${shareCode}，可发送给微信好友`, 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      onToast(msg || '分享到微信失败，请重试', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="relative flex-1 min-h-full overflow-hidden bg-[#FBEEF2] flex flex-col">

      {/* Soft blended top header */}
      <header className="relative z-20 pt-[calc(env(safe-area-inset-top)+48px)] shrink-0">
        <div className="h-[52px] px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="返回"
            className="w-9 h-9 rounded-full bg-white/80 backdrop-blur-md border border-white/80 shadow-[0_4px_12px_-6px_rgba(31,22,24,0.18)] flex items-center justify-center text-[#23181A] active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[16px] font-black text-[#23181A] tracking-[-0.01em]">邀请好友</h1>
          <span className="w-9" aria-hidden="true" />
        </div>
        <p className="mt-0.5 text-center text-[11px] font-medium tracking-[0.02em] text-[#9B8288]">
          选一张喜欢的海报 · 保存或分享给微信好友
        </p>
      </header>

      {/* Poster Carousel Stage */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-center py-2">
        <div
          ref={scrollerRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            const slideW = el.clientWidth * 0.84;
            if (slideW > 0) {
              const next = Math.round(el.scrollLeft / slideW);
              setActiveIndex(Math.max(0, Math.min(POSTER_THEMES.length - 1, next)));
            }
          }}
          className="flex gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory px-[8%] pt-2 pb-8"
        >
          {POSTER_THEMES.map((theme, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={theme.id}
                onClick={() => !isActive && scrollToSlide(idx)}
                className={`snap-center shrink-0 w-[84%] rounded-[26px] relative overflow-hidden flex flex-col transition-transform duration-300 ${
                  isActive ? 'scale-100' : 'scale-[0.96] opacity-90 cursor-pointer'
                }`}
                style={{
                  background: theme.bgStyle,
                  border: `1px solid ${theme.borderColor}`,
                  boxShadow:
                    theme.id === 'ivory-blush'
                      ? '0 14px 28px -18px rgba(225, 29, 72, 0.22), 0 4px 12px -6px rgba(31, 22, 24, 0.08)'
                      : '0 16px 30px -18px rgba(31, 22, 24, 0.36)',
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
                      qrDataUrl={qrDataUrl}
                      bracketColor={theme.bracketColor}
                    />
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#FFF5F7] border border-[#FBE4E9] px-2.5 py-0.5">
                      <span className="text-[9.5px] font-medium text-[#8E6F74]">邀请人 ID</span>
                      <span className="font-mono text-[13.5px] font-black tracking-[0.08em] text-[#D81B45]">
                        {shareCode}
                      </span>
                    </div>
                    <div
                      className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.01em]"
                      style={{ color: theme.qrCaptionColor }}
                    >
                      <Compass
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: theme.bracketColor }}
                      />
                      <span>扫码下载 · 登录后填写邀请人 ID</span>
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

        {/* Poster style selector - grouped with poster stage */}
        <div className="mt-4 flex items-center justify-center">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/85 backdrop-blur-md border border-white/90 shadow-[0_8px_24px_-14px_rgba(31,22,24,0.22)]">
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
                  className={`h-[30px] px-3 rounded-full text-[11px] inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#23181A] text-white font-semibold shadow-[0_4px_10px_-4px_rgba(31,22,24,0.45)]'
                      : 'text-[#7A6469] hover:text-[#23181A] font-medium'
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

      {/* Bottom action dock: save + share only */}
      <div className="relative z-20 mx-4 mb-[max(48px,env(safe-area-inset-bottom))] bg-white/95 backdrop-blur-xl rounded-[28px] shadow-[0_14px_36px_-18px_rgba(31,22,24,0.24)] border border-white/80 px-5 py-3.5 shrink-0">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleSavePoster}
            disabled={busyAction !== null}
            className="h-[44px] rounded-full bg-[#F7F2F3] hover:bg-[#EFE8EA] border border-[#E8DFE1] text-[#23181A] text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-4 h-4 text-[#4A3B3E] shrink-0" />
            <span>{busyAction === 'save' ? '保存中…' : '保存专属海报'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareWechat}
            disabled={busyAction !== null}
            className="h-[44px] rounded-full bg-gradient-to-b from-[#16CA6C] to-[#07B257] hover:brightness-[1.03] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_8px_18px_-6px_rgba(7,193,96,0.48),inset_0_1px_0.5px_rgba(255,255,255,0.38)] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <MessageCircle className="w-4 h-4 fill-current shrink-0" />
            <span>{busyAction === 'share' ? '分享中…' : '分享微信好友'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
