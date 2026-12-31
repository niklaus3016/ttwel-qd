import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FastForward,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { CPS_PRODUCT_IMAGES } from '../utils/assets';
import { PlatformBrandBadge } from './PlatformLogos';

interface MallBrowseModalProps {
  durationSec?: number;
  onComplete: () => Promise<void>;
  onClose: () => void;
}

type AdCategory = 'all' | 'subsidy' | 'hot' | 'flash';

interface ClosedLoopAdItem {
  id: string;
  category: Exclude<AdCategory, 'all'>;
  title: string;
  shopName: string;
  couponText: string;
  price: string;
  origin: string;
  sold: string;
  img: string;
}

const GROMORE_AD_ITEMS: ClosedLoopAdItem[] = [
  {
    id: 'gm_ad_01',
    category: 'hot',
    title: '烟酰胺焕亮精华液 30ml 官方旗舰店直发',
    shopName: '抖店官旗 · 闭环直购',
    couponText: '券后立减 ¥40',
    price: '39.9',
    origin: '129.0',
    sold: '已售 4.2万+',
    img: CPS_PRODUCT_IMAGES.serum,
  },
  {
    id: 'gm_ad_02',
    category: 'subsidy',
    title: '主动降噪真无线蓝牙耳机 超长续航版',
    shopName: '百亿补贴 · 正品保障',
    couponText: '限时补贴价',
    price: '69.0',
    origin: '199.0',
    sold: '已售 1.8万+',
    img: CPS_PRODUCT_IMAGES.earbuds,
  },
  {
    id: 'gm_ad_03',
    category: 'flash',
    title: '便携意式浓缩咖啡机 办公家用一体款',
    shopName: '精选品牌馆 · 退货包运费',
    couponText: '直降 ¥170',
    price: '129.0',
    origin: '299.0',
    sold: '已售 8,600+',
    img: CPS_PRODUCT_IMAGES.coffee,
  },
  {
    id: 'gm_ad_04',
    category: 'subsidy',
    title: '高速负离子护发吹风机 恒温速干低噪',
    shopName: '抖店自营 · 次日达',
    couponText: '满 80 减 20',
    price: '89.0',
    origin: '259.0',
    sold: '已售 1.2万+',
    img: CPS_PRODUCT_IMAGES.hairDryer,
  },
  {
    id: 'gm_ad_05',
    category: 'hot',
    title: '每日坚果混合零食大礼包 30 袋装',
    shopName: '优选食光旗舰店',
    couponText: '拍 2 件更省',
    price: '29.9',
    origin: '79.0',
    sold: '已售 6.5万+',
    img: CPS_PRODUCT_IMAGES.snacks,
  },
  {
    id: 'gm_ad_06',
    category: 'flash',
    title: '通勤大容量质感帆布托特包 轻便百搭',
    shopName: '轻奢箱包闭环专场',
    couponText: '新人首单礼',
    price: '45.0',
    origin: '138.0',
    sold: '已售 9,300+',
    img: CPS_PRODUCT_IMAGES.tote,
  },
];

const CATEGORY_TABS: Array<{ id: AdCategory; label: string }> = [
  { id: 'all', label: '猜你喜欢' },
  { id: 'subsidy', label: '百亿补贴' },
  { id: 'hot', label: '抖店爆款' },
  { id: 'flash', label: '限时直降' },
];

export const MallBrowseModal: React.FC<MallBrowseModalProps> = ({
  durationSec = 30,
  onComplete,
  onClose,
}) => {
  const [sdkLoading, setSdkLoading] = useState(true);
  const [activeCat, setActiveCat] = useState<AdCategory>('all');
  const [secondsLeft, setSecondsLeft] = useState(durationSec);
  const [finishing, setFinishing] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [exitWarn, setExitWarn] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ClosedLoopAdItem | null>(null);
  const [orderNotice, setOrderNotice] = useState(false);

  // Brief realistic GroMore SDK ad request handshake before displaying the closed-loop feed
  useEffect(() => {
    const timer = window.setTimeout(() => setSdkLoading(false), 550);
    return () => window.clearTimeout(timer);
  }, []);

  // 30s stay countdown after ad creative is loaded
  useEffect(() => {
    if (sdkLoading || completed || finishing) return;
    if (secondsLeft <= 0) {
      let active = true;
      setFinishing(true);
      void onComplete()
        .then(() => {
          if (active) setCompleted(true);
        })
        .catch(() => {
          // Error toast is handled by caller; allow retry cleanly
        })
        .finally(() => {
          if (active) setFinishing(false);
        });
      return () => {
        active = false;
      };
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [sdkLoading, secondsLeft, completed, finishing, onComplete]);

  const elapsed = durationSec - secondsLeft;
  const pct = Math.min(100, Math.round((elapsed / durationSec) * 100));
  const ringCircumference = 2 * Math.PI * 19;
  const ringDashOffset = ringCircumference * (1 - pct / 100);

  const visibleItems =
    activeCat === 'all'
      ? GROMORE_AD_ITEMS
      : GROMORE_AD_ITEMS.filter((item) => item.category === activeCat);

  const handleRequestClose = () => {
    if (completed || sdkLoading) {
      onClose();
      return;
    }
    setExitWarn(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center lg:p-4">
      <div className="relative w-full h-full lg:max-w-[420px] lg:h-[840px] lg:max-h-[94vh] lg:rounded-[32px] lg:overflow-hidden bg-[#F5F6F8] text-[#1F1618] flex flex-col shadow-2xl">
        {/* Top Native 穿山甲 GroMore Ad Container Bar */}
        <header className="shrink-0 h-[52px] px-3.5 bg-white border-b border-black/[0.06] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`h-[26px] px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums ${
                completed
                  ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                  : 'bg-[#FFF1F3] text-[#E11D48] border border-[#FECDD3]'
              }`}
            >
              {completed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  已达标 · 可关闭领奖
                </>
              ) : sdkLoading ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                  匹配广告中
                </>
              ) : (
                <>
                  <Clock className="w-3 h-3 shrink-0" />
                  浏览 {secondsLeft}s 完成任务
                </>
              )}
            </span>

            <span className="px-1.5 py-[2px] rounded text-[9.5px] font-medium bg-[#F2F3F5] text-[#7A7E87] whitespace-nowrap shrink-0">
              穿山甲 GroMore · 模拟广告
            </span>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="关闭广告页"
            className="w-8 h-8 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4 text-[#4B5563]" />
          </button>
        </header>

        {sdkLoading ? (
          /* Realistic GroMore SDK Ad Request Loading State */
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center bg-white">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF3B5C] to-[#FF6A3D] text-white flex items-center justify-center shadow-[0_12px_24px_-8px_rgba(255,59,92,0.5)]">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <p className="mt-4 text-[14px] font-bold text-[#1F1618]">
              正在加载穿山甲 GroMore 闭环电商广告
            </p>
            <p className="mt-1.5 text-[11.5px] text-[#8E7A7E]">
              模拟请求聚合广告位 · 后续可直接替换为真实 SDK 视图
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-[11px] text-[#E11D48] font-medium">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>正在拉取闭环商品流...</span>
            </div>
          </div>
        ) : (
          <>
            {/* Closed-loop E-Commerce Category Filter Strip */}
            <div className="shrink-0 bg-white px-3.5 pt-2 pb-2.5 border-b border-black/[0.04] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {CATEGORY_TABS.map((tab) => {
                const active = activeCat === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCat(tab.id)}
                    className={`h-[26px] px-3 rounded-full text-[11.5px] whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1F1618] text-white font-semibold'
                        : 'bg-[#F3F4F6] text-[#5C6068] hover:bg-[#EAECEF] font-medium'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Simulated GroMore Closed-Loop E-Commerce Feed */}
            <div className="flex-1 overflow-y-auto no-scrollbar px-3 pt-3 pb-24">
              {/* Top closed-loop promo banner */}
              <div className="rounded-2xl bg-gradient-to-r from-[#FF355E] via-[#F43F5E] to-[#FF6B3D] text-white p-3.5 mb-3 shadow-[0_8px_18px_-10px_rgba(244,63,94,0.65)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 text-[10px] font-semibold bg-white/20 px-2 py-0.5 rounded-full">
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>闭环电商专场 · 站内直购</span>
                    </div>
                    <p className="mt-1.5 text-[13.5px] font-extrabold leading-snug">
                      {completed
                        ? '已满足 30 秒浏览要求，任务一已自动达标'
                        : '自由浏览精选好物，满 30 秒即完成任务一'}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-1 rounded-xl bg-black/18 text-[11px] font-bold tabular-nums">
                    {pct}%
                  </span>
                </div>
                <div className="mt-2.5 h-[5px] rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#FFE885] transition-[width] duration-700 ease-out"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>

              {/* 2-Column Closed-Loop Ad Product Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                {visibleItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedItem(item);
                      setOrderNotice(false);
                    }}
                    className="text-left rounded-2xl bg-white overflow-hidden border border-black/[0.04] shadow-[0_2px_10px_-6px_rgba(15,23,42,0.12)] active:scale-[0.985] transition-transform cursor-pointer flex flex-col"
                  >
                    <div className="aspect-square w-full bg-[#F3F4F6] overflow-hidden relative">
                      <img
                        src={item.img}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 px-1.5 py-[2px] rounded bg-black/45 backdrop-blur-xs text-white/90 text-[9px] font-medium">
                        广告
                      </span>
                      <span className="absolute bottom-2 left-2 px-1.5 py-[2px] rounded-md bg-[#E11D48]/90 text-white text-[9.5px] font-semibold">
                        {item.couponText}
                      </span>
                    </div>

                    <div className="p-2.5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-[12px] font-semibold text-[#1F1618] leading-[1.35] line-clamp-2 min-h-[32px]">
                          <PlatformBrandBadge platform="douyin" size="inline" />
                          {item.title}
                        </h3>
                        <p className="mt-1 text-[10px] text-[#8A8F99] truncate">
                          {item.shopName}
                        </p>
                      </div>

                      <div className="mt-2 flex items-baseline justify-between gap-1">
                        <div className="flex items-baseline gap-1 min-w-0">
                          <span className="text-[10px] font-bold text-[#E11D48]">¥</span>
                          <span className="text-[15.5px] font-extrabold tabular-nums text-[#E11D48] leading-none">
                            {item.price}
                          </span>
                          <span className="text-[10px] text-[#A1A6B0] line-through tabular-nums truncate">
                            ¥{item.origin}
                          </span>
                        </div>
                        <span className="text-[9.5px] text-[#9CA3AF] shrink-0">
                          {item.sold}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] text-[#9CA3AF]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>穿山甲 GroMore 闭环电商广告模拟页 · 接入真实 SDK 后替换此容器</span>
              </div>
            </div>

            {/* Classic Floating Countdown Ring Pendant (right edge) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-3 bottom-[84px] z-20 w-[48px] h-[48px] rounded-full bg-white shadow-[0_6px_18px_-4px_rgba(225,29,72,0.34)] border border-[#FFE4E8] flex items-center justify-center"
            >
              <svg viewBox="0 0 44 44" className="absolute inset-0 w-full h-full -rotate-90">
                <circle
                  cx="22"
                  cy="22"
                  r="19"
                  fill="none"
                  stroke="#F3E6E8"
                  strokeWidth="3"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="19"
                  fill="none"
                  stroke={completed ? '#10B981' : '#E11D48'}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className="transition-[stroke-dashoffset] duration-700 ease-out"
                />
              </svg>
              <div className="relative z-10 flex flex-col items-center leading-none">
                {completed ? (
                  <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
                ) : (
                  <>
                    <span className="text-[12px] font-extrabold tabular-nums text-[#E11D48]">
                      {secondsLeft}s
                    </span>
                    <span className="text-[8px] font-medium text-[#8E7A7E] mt-0.5">
                      计时中
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Bottom Simulated SDK Callback Bar */}
            <div className="shrink-0 px-3.5 pt-2.5 pb-[max(14px,env(safe-area-inset-bottom))] bg-white border-t border-black/[0.06]">
              {completed ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-[44px] rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] text-white font-bold text-[13px] flex items-center justify-center gap-1.5 shadow-[0_8px_18px_-6px_rgba(16,185,129,0.5)] active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>任务一已完成，返回天天520</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-[42px] rounded-full bg-[#F5F6F8] border border-black/[0.05] px-3.5 flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-[#E11D48] animate-pulse shrink-0" />
                      <span className="text-[12px] font-semibold text-[#1F1618] truncate">
                        {finishing ? '正在触发达标回调...' : `继续逛 ${secondsLeft} 秒即达标`}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#8A8F99] tabular-nums shrink-0">
                      {elapsed}s/{durationSec}s
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSecondsLeft(0)}
                    disabled={finishing}
                    className="shrink-0 h-[42px] px-3.5 rounded-full bg-gradient-to-r from-[#FF3B64] to-[#F95838] text-white text-[12px] font-bold inline-flex items-center gap-1 shadow-[0_6px_14px_-5px_rgba(225,29,72,0.5)] active:scale-95 transition-transform cursor-pointer disabled:opacity-60"
                    title="模拟 GroMore onRewardVerify 回调"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    <span>模拟达标</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Closed-Loop Product Detail Preview Sheet (inside the Ad Container, timer keeps running) */}
        {selectedItem && (
          <div className="absolute inset-0 z-30 bg-black/45 flex items-end">
            <div className="w-full rounded-t-[24px] bg-white p-4 pb-[max(18px,env(safe-area-inset-bottom))] animate-sheet-up">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={selectedItem.img}
                    alt={selectedItem.title}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#F3F4F6]"
                  />
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#E11D48] bg-[#FFF1F3] px-1.5 py-0.5 rounded">
                      <Tag className="w-2.5 h-2.5" />
                      <span>{selectedItem.couponText}</span>
                    </div>
                    <h4 className="mt-1 text-[13px] font-bold text-[#1F1618] line-clamp-2">
                      <PlatformBrandBadge platform="douyin" size="inline" />
                      {selectedItem.title}
                    </h4>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-[16px] font-extrabold text-[#E11D48] tabular-nums">
                        ¥{selectedItem.price}
                      </span>
                      <span className="text-[11px] text-[#9CA3AF] line-through tabular-nums">
                        ¥{selectedItem.origin}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="w-7 h-7 rounded-full bg-[#F3F4F6] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5 text-[#4B5563]" />
                </button>
              </div>

              <div className="mt-3 rounded-xl bg-[#F8F9FA] px-3 py-2 text-[11px] text-[#6B7280] flex items-center justify-between">
                <span>{selectedItem.shopName}</span>
                <span className="text-[#E11D48] font-medium tabular-nums">
                  {completed ? '任务已达标' : `浏览计时中 · 剩 ${secondsLeft}s`}
                </span>
              </div>

              {orderNotice && (
                <p className="mt-2.5 text-center text-[11.5px] font-medium text-[#059669] bg-[#ECFDF5] py-1.5 px-3 rounded-xl">
                  模拟态提示：真实接入穿山甲 GroMore 后将直接拉起抖店闭环下单页
                </p>
              )}

              <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="h-[40px] rounded-full bg-[#F3F4F6] text-[#374151] text-[12.5px] font-semibold cursor-pointer"
                >
                  继续逛逛
                </button>
                <button
                  type="button"
                  onClick={() => setOrderNotice(true)}
                  className="h-[40px] rounded-full bg-gradient-to-r from-[#FF3B64] to-[#F95838] text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer"
                >
                  <span>闭环领券购</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Early Exit Retention Dialog */}
        {exitWarn && !completed && (
          <div className="absolute inset-0 z-40 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-6">
            <div className="w-full max-w-[300px] rounded-3xl bg-white text-[#1F1618] p-5 text-center shadow-2xl">
              <h3 className="text-[15px] font-bold">再逛一会就能完成啦</h3>
              <p className="text-[12px] text-[#6E5C60] mt-2 leading-relaxed">
                还差 <strong className="text-[#E11D48] tabular-nums">{secondsLeft} 秒</strong> 即可完成今日任务一，现在关闭本次浏览时长不会计入。
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-[38px] rounded-full bg-[#F3F4F6] text-[#5E4B4F] text-[12px] font-semibold cursor-pointer"
                >
                  放弃离开
                </button>
                <button
                  type="button"
                  onClick={() => setExitWarn(false)}
                  className="h-[38px] rounded-full bg-gradient-to-r from-[#FF3B64] to-[#F95838] text-white text-[12px] font-bold cursor-pointer"
                >
                  继续浏览
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
