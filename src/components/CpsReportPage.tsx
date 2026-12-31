import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ReceiptText,
  ShoppingBag,
  Users,
} from 'lucide-react';
import type {
  CpsOrderItem,
  CpsOrderPlatform,
  CpsOrderScope,
  CpsOrderStatus,
  CpsReportPeriod,
  CpsReportResponse,
} from '../types/prd';
import { computeCpsReportFromOrders } from '../data/cpsOrders';
import { prdApi } from '../utils/api';
import {
  COINS_PER_YUAN,
  GoldCoinMicroIcon,
  PlatformBrandBadge,
} from './PlatformLogos';

interface CpsReportPageProps {
  orders: CpsOrderItem[];
  onBack: () => void;
  onOpenOrders: (scope: CpsOrderScope, status?: CpsOrderStatus | 'all') => void;
}

const PERIOD_TABS: Array<{ key: CpsReportPeriod; label: string }> = [
  { key: 'today', label: '今日' },
  { key: 'yesterday', label: '昨日' },
  { key: 'month', label: '本月' },
  { key: 'last_month', label: '上月' },
];

const PLATFORM_NAMES: Record<CpsOrderPlatform, string> = {
  douyin: '抖音商城',
  taobao: '淘宝天猫',
  pinduoduo: '拼多多',
  jd: '京东好物',
};

function formatYuan(coins: number): string {
  return (coins / COINS_PER_YUAN).toFixed(2);
}

export const CpsReportPage: React.FC<CpsReportPageProps> = ({
  orders,
  onBack,
  onOpenOrders,
}) => {
  const [period, setPeriod] = useState<CpsReportPeriod>('month');
  const [remoteReport, setRemoteReport] = useState<CpsReportResponse | null>(null);

  // Reserved backend API integration with graceful local fallback
  useEffect(() => {
    let cancelled = false;
    prdApi.getCpsReport(period).then((res) => {
      if (cancelled) return;
      setRemoteReport(res ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const localReport = useMemo(
    () => computeCpsReportFromOrders(orders, period),
    [orders, period]
  );

  const report = remoteReport ?? localReport;
  const totalCumulativeCoins = report.totalSettledCoins + report.pendingCoins;
  const maxPlatformCoins = Math.max(
    1,
    ...report.platformBreakdown.map((item) => item.rewardCoins)
  );

  return (
    <div className="min-h-screen lg:min-h-full bg-[#F6F6F8] text-[#1A1A1A] pb-[max(36px,calc(env(safe-area-inset-bottom)+20px))]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-black/[0.05] pt-[env(safe-area-inset-top)]">
        <div className="px-3 h-12 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="返回"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#1A1A1A] active:bg-black/5 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h1 className="text-[16px] font-bold text-[#1A1A1A]">收益报表</h1>

        <button
          type="button"
          onClick={() => onOpenOrders('self', 'all')}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#F4F4F6] text-[#333333] text-[12px] font-semibold active:scale-95 transition-transform"
        >
          <ReceiptText className="w-3.5 h-3.5" />
          <span>订单</span>
        </button>
        </div>
      </header>

      <main className="px-3.5 pt-3.5 space-y-3.5">
        {/* Hero Cumulative Earnings Banner (Brand Crimson-Rose Gradient) */}
        <section className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#FF1E56] via-[#FF3366] to-[#FF6A3D] p-4.5 text-white shadow-[0_12px_28px_-10px_rgba(255,30,86,0.48)]">
          <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-10 w-32 h-32 rounded-full bg-[#FFD700]/20 blur-2xl" />

          <div className="relative flex items-start justify-between gap-2">
            <div>
              <p className="text-[12.5px] font-medium text-white/85">累计购物返利 (金币)</p>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <GoldCoinMicroIcon className="w-5 h-5 self-center" />
                <span className="text-[30px] font-extrabold leading-none tracking-tight tabular-nums">
                  {totalCumulativeCoins.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block px-2.5 py-1 rounded-full bg-white/18 backdrop-blur-sm text-[11.5px] font-semibold tabular-nums">
                约合 ¥{formatYuan(totalCumulativeCoins)}
              </span>
            </div>
          </div>

          <div className="relative mt-4 pt-3 border-t border-white/18 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onOpenOrders('self', 'SETTLED')}
              className="text-left active:opacity-80 transition-opacity"
            >
              <p className="text-[11px] text-white/75 flex items-center gap-0.5">
                <span>已到账金币</span>
                <ChevronRight className="w-3 h-3" />
              </p>
              <p className="mt-0.5 text-[15px] font-bold tabular-nums">
                {report.totalSettledCoins.toLocaleString()}
                <span className="ml-1 text-[11px] font-normal text-white/80">
                  (¥{formatYuan(report.totalSettledCoins)})
                </span>
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenOrders('self', 'PENDING_SETTLE')}
              className="text-left pl-3 border-l border-white/18 active:opacity-80 transition-opacity"
            >
              <p className="text-[11px] text-white/75 flex items-center gap-0.5">
                <span>即将到账金币</span>
                <ChevronRight className="w-3 h-3" />
              </p>
              <p className="mt-0.5 text-[15px] font-bold tabular-nums">
                {report.pendingCoins.toLocaleString()}
                <span className="ml-1 text-[11px] font-normal text-white/80">
                  (¥{formatYuan(report.pendingCoins)})
                </span>
              </p>
            </button>
          </div>
        </section>

        {/* Period Selector Pill Bar (今日 / 昨日 / 本月 / 上月) */}
        <section className="grid grid-cols-4 gap-1.5">
          {PERIOD_TABS.map((tab) => {
            const active = period === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPeriod(tab.key)}
                className={`h-9 rounded-full text-[13.5px] transition-all ${
                  active
                    ? 'bg-white text-[#1A1A1A] font-bold shadow-[0_2px_10px_-2px_rgba(0,0,0,0.08)]'
                    : 'text-[#666666] font-medium hover:text-[#1A1A1A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </section>

        {/* 3 Core Metric Cards matching Reference Screenshot 2 */}
        <section className="space-y-2.5">
          {/* Card 1: 有效订单 */}
          <div className="bg-white rounded-[16px] p-4 shadow-[0_4px_14px_-8px_rgba(0,0,0,0.07)] border border-black/[0.04]">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#FFF0F4] text-[#FF1E56] flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <span className="text-[14.5px] font-bold text-[#1A1A1A]">有效订单</span>
              </div>
              <span className="text-[11px] text-[#999999]">不含退款失效单</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[12px] text-[#888888]">订单数</p>
                <p className="mt-1 text-[22px] font-extrabold text-[#1A1A1A] tabular-nums leading-tight">
                  {report.effective.orderCount}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#888888]">有效订单收益 (金币)</p>
                <p className="mt-1 text-[22px] font-extrabold text-[#FF1E56] tabular-nums leading-tight">
                  {report.effective.rewardCoins.toLocaleString()}
                </p>
                <p className="text-[11px] text-[#999999] tabular-nums mt-0.5">
                  约合 ¥{formatYuan(report.effective.rewardCoins)}
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: 自购订单 */}
          <button
            type="button"
            onClick={() => onOpenOrders('self', 'all')}
            className="w-full text-left bg-white rounded-[16px] p-4 shadow-[0_4px_14px_-8px_rgba(0,0,0,0.07)] border border-black/[0.04] active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <ShoppingBag className="w-3.5 h-3.5" />
                </span>
                <span className="text-[14.5px] font-bold text-[#1A1A1A]">自购订单</span>
              </div>
              <span className="inline-flex items-center gap-0.5 text-[11.5px] text-[#888888]">
                查看明细
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[12px] text-[#888888]">订单数</p>
                <p className="mt-1 text-[22px] font-extrabold text-[#1A1A1A] tabular-nums leading-tight">
                  {report.selfOrders.orderCount}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#888888]">自购返利 (金币)</p>
                <p className="mt-1 text-[22px] font-extrabold text-[#FF1E56] tabular-nums leading-tight">
                  {report.selfOrders.rewardCoins.toLocaleString()}
                </p>
                <p className="text-[11px] text-[#999999] tabular-nums mt-0.5">
                  约合 ¥{formatYuan(report.selfOrders.rewardCoins)}
                </p>
              </div>
            </div>
          </button>

          {/* Card 3: 团队订单 */}
          <button
            type="button"
            onClick={() => onOpenOrders('team', 'all')}
            className="w-full text-left bg-white rounded-[16px] p-4 shadow-[0_4px_14px_-8px_rgba(0,0,0,0.07)] border border-black/[0.04] active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                  <Users className="w-3.5 h-3.5" />
                </span>
                <span className="text-[14.5px] font-bold text-[#1A1A1A]">团队订单</span>
              </div>
              <span className="inline-flex items-center gap-0.5 text-[11.5px] text-[#888888]">
                查看明细
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[12px] text-[#888888]">订单数</p>
                <p className="mt-1 text-[22px] font-extrabold text-[#1A1A1A] tabular-nums leading-tight">
                  {report.teamOrders.orderCount}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#888888]">团队分成 (金币)</p>
                <p className="mt-1 text-[22px] font-extrabold text-[#FF1E56] tabular-nums leading-tight">
                  {report.teamOrders.rewardCoins.toLocaleString()}
                </p>
                <p className="text-[11px] text-[#999999] tabular-nums mt-0.5">
                  约合 ¥{formatYuan(report.teamOrders.rewardCoins)}
                </p>
              </div>
            </div>
          </button>
        </section>

        {/* 4-Platform Breakdown */}
        <section className="bg-white rounded-[16px] p-4 shadow-[0_4px_14px_-8px_rgba(0,0,0,0.07)] border border-black/[0.04]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14px] font-bold text-[#1A1A1A]">各商城收益分布</h2>
            <span className="text-[11px] text-[#999999]">
              {PERIOD_TABS.find((t) => t.key === period)?.label}有效单
            </span>
          </div>
          <div className="space-y-3">
            {report.platformBreakdown.map((item) => {
              const pct =
                item.rewardCoins > 0
                  ? Math.max(8, Math.round((item.rewardCoins / maxPlatformCoins) * 100))
                  : 0;
              return (
                <div key={item.platform} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <div className="flex items-center gap-2">
                      <PlatformBrandBadge platform={item.platform} size="sm" />
                      <span className="font-semibold text-[#222222]">
                        {PLATFORM_NAMES[item.platform]}
                      </span>
                      <span className="text-[11px] text-[#999999] tabular-nums">
                        {item.orderCount}单
                      </span>
                    </div>
                    <span className="font-bold text-[#1A1A1A] tabular-nums">
                      {item.rewardCoins.toLocaleString()}
                      <span className="ml-0.5 text-[11px] font-normal text-[#888888]">金币</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF1E56] to-[#FF7A45] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Settlement Explanation */}
        <p className="px-1 text-[11px] text-[#999999] leading-relaxed">
          说明：1,000 金币 = 1 元，有效订单不包含退款及维权失效订单；商品确认收货且过售后期后，即将到账金币将自动结算至「我的金币」可提现余额。
        </p>
      </main>
    </div>
  );
};
