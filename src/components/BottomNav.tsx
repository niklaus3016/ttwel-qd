import React, { useRef, useState } from 'react';
import type { TaskStatus } from '../types/prd';
import { isNativeAndroid } from '../utils/nativeBridge';
import { PlatformTabIcon } from './PlatformLogos';

export type MainTab = 'redpacket' | 'douyin' | 'taobao' | 'pinduoduo' | 'jd' | 'profile';

interface BottomNavProps {
  activeTab: MainTab;
  taskStatus: TaskStatus;
  onChange: (tab: MainTab) => void;
}

const PILL_TABS: Array<{
  key: Exclude<MainTab, 'redpacket'>;
  label: string;
  activeColor: string;
  animClass: string;
  lensTint: string;
  lensBorder: string;
  lensShadow: string;
}> = [
  {
    key: 'douyin',
    label: '抖音',
    activeColor: '#111111',
    animClass: 'tab-anim-douyin',
    lensTint:
      'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(20,24,32,0.14) 100%)',
    lensBorder: 'rgba(17,17,17,0.2)',
    lensShadow:
      'inset 0 1.5px 1px rgba(255,255,255,0.92), inset 0 -2px 4px rgba(17,17,17,0.12), 0 6px 14px -5px rgba(17,17,17,0.32)',
  },
  {
    key: 'taobao',
    label: '淘宝',
    activeColor: '#EA4A00',
    animClass: 'tab-anim-taobao',
    lensTint:
      'linear-gradient(180deg, rgba(255,244,236,0.92) 0%, rgba(255,80,0,0.2) 100%)',
    lensBorder: 'rgba(255,80,0,0.3)',
    lensShadow:
      'inset 0 1.5px 1px rgba(255,255,255,0.92), inset 0 -2px 4px rgba(255,80,0,0.16), 0 6px 14px -5px rgba(255,80,0,0.42)',
  },
  {
    key: 'pinduoduo',
    label: '拼多多',
    activeColor: '#D9261C',
    animClass: 'tab-anim-pinduoduo',
    lensTint:
      'linear-gradient(180deg, rgba(255,241,240,0.92) 0%, rgba(224,46,36,0.19) 100%)',
    lensBorder: 'rgba(224,46,36,0.28)',
    lensShadow:
      'inset 0 1.5px 1px rgba(255,255,255,0.92), inset 0 -2px 4px rgba(224,46,36,0.14), 0 6px 14px -5px rgba(224,46,36,0.38)',
  },
  {
    key: 'jd',
    label: '京东',
    activeColor: '#D91F16',
    animClass: 'tab-anim-jd',
    lensTint:
      'linear-gradient(180deg, rgba(255,240,239,0.92) 0%, rgba(225,37,27,0.19) 100%)',
    lensBorder: 'rgba(225,37,27,0.28)',
    lensShadow:
      'inset 0 1.5px 1px rgba(255,255,255,0.92), inset 0 -2px 4px rgba(225,37,27,0.14), 0 6px 14px -5px rgba(225,37,27,0.38)',
  },
  {
    key: 'profile',
    label: '我的',
    activeColor: '#D81B45',
    animClass: 'tab-anim-profile',
    lensTint:
      'linear-gradient(180deg, rgba(255,240,245,0.92) 0%, rgba(225,29,72,0.18) 100%)',
    lensBorder: 'rgba(225,29,72,0.28)',
    lensShadow:
      'inset 0 1.5px 1px rgba(255,255,255,0.92), inset 0 -2px 4px rgba(225,29,72,0.14), 0 6px 14px -5px rgba(225,29,72,0.38)',
  },
];

const BURST_PARTICLES = [
  { x: '-18px', y: '-24px', size: 5, color: '#FFD166', delay: '0ms' },
  { x: '16px', y: '-28px', size: 6, color: '#FF5C7C', delay: '20ms' },
  { x: '-26px', y: '-8px', size: 4, color: '#FFE08A', delay: '30ms' },
  { x: '26px', y: '-10px', size: 5, color: '#FFD166', delay: '10ms' },
  { x: '0px', y: '-34px', size: 4.5, color: '#FFF3C4', delay: '40ms' },
];

const RedPacketIcon: React.FC<{ active: boolean; taskStatus: TaskStatus }> = ({
  active,
  taskStatus,
}) => {
  const isLocked = taskStatus === 'LOCKED_TODAY';
  const isReady = taskStatus === 'READY_WITHDRAW';

  return (
    <div className="relative w-[24px] h-[24px] flex items-center justify-center">
      {/* Peeking mini gold coin popping behind top seam (hidden once claimed today) */}
      {!isLocked && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-[1px] left-1/2 -ml-[4.5px] w-[9px] h-[9px] rounded-full bg-gradient-to-b from-[#FFF3B0] via-[#FFD166] to-[#E69C00] border border-[#FFF8DC]/90 shadow-[0_1px_4px_rgba(245,158,11,0.55)] flex items-center justify-center ${
            isReady || !active ? 'rp-coin-peek' : 'rp-coin-peek-slow'
          }`}
        >
          <span className="text-[5.5px] font-black leading-none text-[#9A3412]">¥</span>
        </span>
      )}

      {/* Two tiny 4-point golden sparkles (hidden once claimed today) */}
      {!isLocked && (
        <>
          <svg
            viewBox="0 0 12 12"
            aria-hidden="true"
            className="pointer-events-none absolute -top-[3px] -right-[4px] w-[8px] h-[8px] rp-sparkle-1"
          >
            <path d="M6 0.5L7.3 4.7L11.5 6L7.3 7.3L6 11.5L4.7 7.3L0.5 6L4.7 4.7Z" fill="#FFD166" />
          </svg>
          <svg
            viewBox="0 0 12 12"
            aria-hidden="true"
            className="pointer-events-none absolute top-[2px] -left-[5px] w-[6.5px] h-[6.5px] rp-sparkle-2"
          >
            <path d="M6 0.5L7.3 4.7L11.5 6L7.3 7.3L6 11.5L4.7 7.3L0.5 6L4.7 4.7Z" fill="#FFE8A3" />
          </svg>
        </>
      )}

      {/* Layered 3D Red Packet SVG */}
      <svg
        viewBox="0 0 28 28"
        className={`relative z-10 w-[23px] h-[23px] ${
          isLocked
            ? 'opacity-80 drop-shadow-[0_1px_2px_rgba(100,80,85,0.18)]'
            : `drop-shadow-[0_2px_4px_rgba(225,29,72,0.34)] ${
                isReady || !active ? 'rp-hop-idle' : 'rp-hop-active'
              }`
        }`}
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="rpBodyGrad" x1="14" y1="3" x2="14" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isLocked ? '#D6A4AE' : active ? '#FF4769' : '#FF5C7A'} />
            <stop offset="52%" stopColor={isLocked ? '#BE8692' : active ? '#E11D48' : '#EA244F'} />
            <stop offset="100%" stopColor={isLocked ? '#9D6975' : active ? '#B01235' : '#BE163B'} />
          </linearGradient>
          <linearGradient id="rpFlapGrad" x1="14" y1="3" x2="14" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isLocked ? '#E0B2BB' : '#FF6B86'} />
            <stop offset="100%" stopColor={isLocked ? '#AE7582' : '#D61A44'} />
          </linearGradient>
          <linearGradient id="rpCoinGrad" x1="14" y1="9" x2="14" y2="18.5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isLocked ? '#F4ECE1' : '#FFF6C8'} />
            <stop offset="48%" stopColor={isLocked ? '#DECDB6' : '#FFD15C'} />
            <stop offset="100%" stopColor={isLocked ? '#C2AC8E' : '#E69B00'} />
          </linearGradient>
          <linearGradient id="rpTrimGrad" x1="5" y1="9" x2="23" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isLocked ? '#F2E5D5' : '#FFE8A3'} stopOpacity="0.65" />
            <stop offset="50%" stopColor={isLocked ? '#FAF2E8' : '#FFF4CC'} stopOpacity="0.98" />
            <stop offset="100%" stopColor={isLocked ? '#E6D6C2' : '#FFD166'} stopOpacity="0.7" />
          </linearGradient>
        </defs>

        {/* Main Envelope Body */}
        <rect x="5" y="3.5" width="18" height="21" rx="3.4" fill="url(#rpBodyGrad)" />

        {/* Subtle inner highlight border */}
        <rect
          x="5.5"
          y="4"
          width="17"
          height="20"
          rx="2.9"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="0.7"
        />

        {/* Top Folded Flap */}
        <path
          d="M5 6.9A3.4 3.4 0 0 1 8.4 3.5h11.2A3.4 3.4 0 0 1 23 6.9v2.2c-2.6 2.8-5.8 4.2-9 4.2s-6.4-1.4-9-4.2V6.9Z"
          fill="url(#rpFlapGrad)"
        />
        <path
          d="M5.2 9.2c2.7 2.8 5.8 4.2 8.8 4.2s6.1-1.4 8.8-4.2"
          stroke="url(#rpTrimGrad)"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        {/* Subtle curved soft shadow under seal */}
        <ellipse cx="14" cy="14.4" rx="4.2" ry="3.8" fill={isLocked ? 'rgba(90,65,70,0.18)' : 'rgba(136,19,55,0.28)'} />

        {/* Embossed Gold Coin Seal */}
        <circle cx="14" cy="13.5" r="4.1" fill="url(#rpCoinGrad)" stroke={isLocked ? '#F6EFE6' : '#FFF8DC'} strokeWidth="0.75" />
        <circle cx="14" cy="13.5" r="2.95" stroke={isLocked ? '#A58E74' : '#D97706'} strokeOpacity="0.45" strokeWidth="0.55" />

        {/* Crisp ¥ Currency Glyph */}
        <path
          d="M12.5 11.75l1.5 1.85 1.5-1.85M14 13.6v2.15M12.75 14.15h2.5M12.75 15.1h2.5"
          stroke={isLocked ? '#755D4A' : '#9A3412'}
          strokeWidth="0.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Tiny warm bottom accent bar */}
        <rect
          x="10.2"
          y="21.4"
          width="7.6"
          height="1.15"
          rx="0.58"
          fill={isLocked ? '#F2E5D5' : '#FFE8A3'}
          fillOpacity="0.45"
        />
      </svg>
    </div>
  );
};

const ProfileIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <span
    aria-hidden="true"
    className={`w-[17px] h-[17px] rounded-[4.5px] inline-flex items-center justify-center transition-all duration-200 ${
      active
        ? 'bg-gradient-to-br from-[#FF4D74] via-[#E11D48] to-[#C8123B] text-white shadow-[0_2px_6px_-2px_rgba(225,29,72,0.42)]'
        : 'bg-[#A69EA2]/62 text-white'
    }`}
  >
    <svg viewBox="0 0 24 24" className="w-[11.5px] h-[11.5px]" fill="none" aria-hidden="true">
      <circle cx="12" cy="8.2" r="3.9" fill="currentColor" />
      <path
        d="M4.8 19.6a7.2 7.2 0 0 1 14.4 0 .85.85 0 0 1-.85.95H5.65a.85.85 0 0 1-.85-.95Z"
        fill="currentColor"
      />
    </svg>
  </span>
);

const renderPlatformIcon = (key: Exclude<MainTab, 'redpacket'>, active: boolean) => {
  if (key === 'profile') {
    return <ProfileIcon active={active} />;
  }
  return <PlatformTabIcon platform={key} active={active} />;
};

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, taskStatus, onChange }) => {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [bounceKey, setBounceKey] = useState(0);
  const [tapAnimSeq, setTapAnimSeq] = useState(0);
  const [rpBurstKey, setRpBurstKey] = useState(0);
  const pointerDownRef = useRef(false);
  const startXRef = useRef(0);

  const activePillIndex = PILL_TABS.findIndex((t) => t.key === activeTab);
  const displayIndex = dragIndex !== null ? dragIndex : activePillIndex;
  const lensVisible = displayIndex >= 0;
  const activeLensMeta = lensVisible ? PILL_TABS[displayIndex] : undefined;

  const getIndexFromClientX = (clientX: number): number => {
    const el = pillRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const innerLeft = rect.left + 4;
    const innerWidth = Math.max(1, rect.width - 8);
    const raw = (clientX - innerLeft) / (innerWidth / PILL_TABS.length);
    return Math.max(0, Math.min(PILL_TABS.length - 1, Math.floor(raw)));
  };

  const handleSelectPill = (key: Exclude<MainTab, 'redpacket'>) => {
    setTapAnimSeq((n) => n + 1);
    if (key !== activeTab) {
      setBounceKey((k) => k + 1);
      onChange(key);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerDownRef.current = true;
    startXRef.current = e.clientX;
    setIsDragging(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current) return;
    if (!isDragging && Math.abs(e.clientX - startXRef.current) > 8) {
      setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (isDragging || Math.abs(e.clientX - startXRef.current) > 8) {
      const idx = getIndexFromClientX(e.clientX);
      setDragIndex(idx);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current) return;
    pointerDownRef.current = false;
    if (isDragging) {
      const idx = getIndexFromClientX(e.clientX);
      const targetKey = PILL_TABS[idx].key;
      setDragIndex(null);
      setIsDragging(false);
      handleSelectPill(targetKey);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const isRedPacketActive = activeTab === 'redpacket';
  const isLockedToday = taskStatus === 'LOCKED_TODAY';
  const isReadyWithdraw = taskStatus === 'READY_WITHDRAW';
  const showBeaconDot = !isLockedToday && !isRedPacketActive;
  const lensWidthPct = 100 / PILL_TABS.length;

  return (
    <nav
      aria-label="主导航"
      className={`fixed bottom-0 left-0 right-0 z-30 lg:absolute lg:bottom-0 lg:left-0 lg:right-0 px-2.5 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] pointer-events-none select-none ${
        isNativeAndroid() ? 'native-android-bottom-safe' : ''
      }`}
    >
      <div className="flex items-center gap-2 pointer-events-auto">
        {/* Left Detached Liquid Glass Orb: 红包 (Ad-Union 5.20 Home) */}
        <div className="relative shrink-0 w-[56px] h-[56px]">
          {/* Ambient pulsing halo ring (stops completely once today's reward is claimed) */}
          {!isLockedToday && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-[2px] rounded-full border-[1.5px] ${
                isReadyWithdraw
                  ? 'border-[#F59E0B]/70 bg-[#FEF3C7]/35 rp-halo-ring'
                  : isRedPacketActive
                    ? 'border-[#FB7185]/45 bg-[#FFE4E6]/18 rp-halo-ring-subtle'
                    : 'border-[#F43F5E]/60 bg-[#FFD6DE]/28 rp-halo-ring'
              }`}
            />
          )}

          {/* Tactile tap burst ring + golden particles (only while task not locked) */}
          {rpBurstKey > 0 && !isLockedToday && (
            <div key={rpBurstKey} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
              <span className="absolute inset-0 rounded-full border-2 border-[#FFD166]/80 rp-tap-ripple" />
              {BURST_PARTICLES.map((p, i) => (
                <span
                  key={i}
                  className="absolute left-1/2 top-1/2 rounded-full rp-burst-dot shadow-[0_0_6px_rgba(255,209,102,0.85)]"
                  style={
                    {
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      marginLeft: `${-p.size / 2}px`,
                      marginTop: `${-p.size / 2}px`,
                      backgroundColor: p.color,
                      animationDelay: p.delay,
                      '--rp-x': p.x,
                      '--rp-y': p.y,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (!isLockedToday) setRpBurstKey((k) => k + 1);
              onChange('redpacket');
            }}
            aria-label="红包"
            aria-current={isRedPacketActive ? 'page' : undefined}
            className={`relative z-10 w-[56px] h-[56px] rounded-full flex flex-col items-center justify-center gap-[1px] cursor-pointer active:scale-[0.91] ${
              isRedPacketActive ? 'liquid-glass-orb liquid-glass-orb-active' : 'liquid-glass-orb'
            }`}
          >
            {/* Clipped diagonal liquid-glass sheen layer (stops once claimed today) */}
            {!isLockedToday && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full overflow-hidden rp-orb-sheen"
              />
            )}

            <RedPacketIcon active={isRedPacketActive} taskStatus={taskStatus} />
            <span
              className={`relative z-10 text-[9.5px] leading-none tracking-tight whitespace-nowrap ${
                isLockedToday
                  ? isRedPacketActive
                    ? 'font-bold text-[#7A6368]'
                    : 'font-medium text-[#7A6368]'
                  : isRedPacketActive
                    ? 'font-extrabold rp-label-active'
                    : 'font-bold text-[#C81E45]'
              }`}
            >
              红包
            </span>
          </button>

          {/* Subtle pulsing micro-beacon dot only when today's reward is still pending/ready and user is on another tab */}
          {showBeaconDot && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-[1px] right-[1px] z-20 flex h-[9px] w-[9px]"
            >
              <span
                className={`rp-beacon-ping absolute inline-flex h-full w-full rounded-full ${
                  isReadyWithdraw ? 'bg-[#F59E0B]' : 'bg-[#FF4D6D]'
                }`}
              />
              <span
                className={`relative inline-flex h-[9px] w-[9px] rounded-full ring-[1.5px] ring-white shadow-sm ${
                  isReadyWithdraw
                    ? 'bg-gradient-to-br from-[#FDE047] to-[#D97706]'
                    : 'bg-gradient-to-br from-[#FF6B6B] to-[#E11D48]'
                }`}
              />
            </span>
          )}
        </div>

        {/* Right Floating Liquid Glass Pill: 抖音 / 淘宝 / 拼多多 / 京东 / 我的 */}
        <div
          ref={pillRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="liquid-glass-pill flex-1 h-[56px] rounded-full p-1 relative flex items-center touch-pan-y"
        >
          {/* Sliding Liquid Glass Lens (hidden on default 'redpacket' tab so it never sits over 抖音) */}
          <div
            key={bounceKey}
            aria-hidden="true"
            className={`liquid-glass-lens ${
              isDragging
                ? 'liquid-glass-lens-dragging'
                : lensVisible && bounceKey > 0
                  ? 'animate-liquid-bounce'
                  : ''
            }`}
            style={{
              width: `calc((100% - 8px) * ${lensWidthPct / 100})`,
              background: activeLensMeta?.lensTint,
              borderColor: activeLensMeta?.lensBorder,
              boxShadow: activeLensMeta?.lensShadow,
              transform: lensVisible
                ? `translate3d(${displayIndex * 100}%, 0, 0) scale(${isDragging ? 1.05 : 1})`
                : `translate3d(${Math.max(0, activePillIndex) * 100}%, 0, 0) scale(0.82)`,
              opacity: lensVisible ? 1 : 0,
              visibility: lensVisible ? 'visible' : 'hidden',
            }}
          />

          {PILL_TABS.map((tab, idx) => {
            const isActive = lensVisible ? displayIndex === idx : false;
            const shouldPlayAnim = isActive && !isDragging && tapAnimSeq > 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleSelectPill(tab.key)}
                aria-current={activeTab === tab.key ? 'page' : undefined}
                className="relative z-10 flex-1 h-full rounded-full flex flex-col items-center justify-center gap-[3.5px] cursor-pointer active:scale-[0.9] transition-transform duration-150"
              >
                <span
                  key={shouldPlayAnim ? `${tab.key}-icon-${tapAnimSeq}` : `${tab.key}-icon`}
                  className={`inline-flex items-center justify-center transition-all duration-200 ${
                    shouldPlayAnim
                      ? tab.animClass
                      : isActive
                        ? 'scale-[1.05]'
                        : 'text-[#7A6E72]'
                  }`}
                >
                  {renderPlatformIcon(tab.key, isActive)}
                </span>
                <span
                  key={shouldPlayAnim ? `${tab.key}-lbl-${tapAnimSeq}` : `${tab.key}-lbl`}
                  className={`text-[9.5px] leading-none tracking-tight whitespace-nowrap transition-colors duration-200 ${
                    isActive
                      ? `font-extrabold ${shouldPlayAnim ? 'tab-label-pop' : ''}`
                      : 'font-medium text-[#7A6E72]'
                  }`}
                  style={isActive ? { color: tab.activeColor } : undefined}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
