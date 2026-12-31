import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Check,
  ChevronLeft,
  Copy,
  ReceiptText,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import type {
  CpsOrderItem,
  CpsOrderPlatform,
  CpsOrderScope,
  CpsOrderStatus,
} from '../types/prd';
import { copyTextWithFallback, prdApi } from '../utils/api';
import {
  COINS_PER_YUAN,
  GoldCoinMicroIcon,
  PlatformBrandBadge,
} from './PlatformLogos';

interface CpsOrdersPageProps {
  orders: CpsOrderItem[];
  initialScope?: CpsOrderScope;
  initialStatus?: CpsOrderStatus | 'all';
  onBack: () => void;
  onOpenReport: () => void;
  onToast?: (msg: string) => void;
}

const PLATFORM_TABS: Array<{ key: CpsOrderPlatform | 'all'; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'douyin', label: '抖音' },
  { key: 'taobao', label: '淘宝' },
  { key: 'pinduoduo', label: '拼多多' },
  { key: 'jd', label: '京东' },
];

const STATUS_TABS: Array<{ key: CpsOrderStatus | 'all'; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'PENDING_SETTLE', label: '即将到账' },
  { key: 'SETTLED', label: '已到账' },
  { key: 'INVALID', label: '已失效' },
];

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatYuanFromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

function formatYuanFromCoins(coins: number): string {
  return (coins / COINS_PER_YUAN).toFixed(2);
}

export const CpsOrdersPage: React.FC<CpsOrdersPageProps> = ({
  orders,
  initialScope = 'self',
  initialStatus = 'all',
  onBack,
  onOpenReport,
  onToast,
}) => {
  const [scope, setScope] = useState<CpsOrderScope>(initialScope);
  const [platform, setPlatform] = useState<CpsOrderPlatform | 'all'>('all');
  const [status, setStatus] = useState<CpsOrderStatus | 'all'>(initialStatus);
  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [remoteItems, setRemoteItems] = useState<CpsOrderItem[] | null>(null);
  const [remoteStatusCounts, setRemoteStatusCounts] = useState<{
    all: number;
    pending: number;
    settled: number;
    invalid: number;
  } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    setScope(initialScope);
  }, [initialScope]);

  useEffect(() => {
    setStatus(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedKeyword(keyword.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  // Reserved backend API integration: seamlessly falls back to local orders when backend is not connected
  useEffect(() => {
    let cancelled = false;
    setIsSyncing(true);
    prdApi
      .getCpsOrders({
        scope,
        platform,
        status,
        keyword: debouncedKeyword || undefined,
      })
      .then((res) => {
        if (cancelled) return;
        if (res && Array.isArray(res.items)) {
          setRemoteItems(res.items);
          setRemoteStatusCounts(res.statusCounts ?? null);
        } else {
          setRemoteItems(null);
          setRemoteStatusCounts(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsSyncing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [scope, platform, status, debouncedKeyword, refreshTick]);

  // Local filtered list & counts for immediate fallback / preview
  const localScopedPlatformOrders = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return orders.filter((item) => {
      if (item.scope !== scope) return false;
      if (platform !== 'all' && item.platform !== platform) return false;
      if (q) {
        const hitTitle = item.productTitle.toLowerCase().includes(q);
        const hitOrderNo = item.orderNo.toLowerCase().includes(q);
        const hitBuyer = (item.buyerNickname ?? '').toLowerCase().includes(q);
        if (!hitTitle && !hitOrderNo && !hitBuyer) return false;
      }
      return true;
    });
  }, [orders, scope, platform, keyword]);

  const localStatusCounts = useMemo(() => {
    let pending = 0;
    let settled = 0;
    let invalid = 0;
    for (const item of localScopedPlatformOrders) {
      if (item.status === 'PENDING_SETTLE') pending += 1;
      else if (item.status === 'SETTLED') settled += 1;
      else if (item.status === 'INVALID') invalid += 1;
    }
    return {
      all: localScopedPlatformOrders.length,
      pending,
      settled,
      invalid,
    };
  }, [localScopedPlatformOrders]);

  const visibleOrders = useMemo(() => {
    if (remoteItems !== null) return remoteItems;
    return localScopedPlatformOrders
      .filter((item) => status === 'all' || item.status === status)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [remoteItems, localScopedPlatformOrders, status]);

  const statusCounts = remoteStatusCounts ?? localStatusCounts;

  const summaryCoins = useMemo(() => {
    return visibleOrders.reduce(
      (acc, item) => (item.status === 'INVALID' ? acc : acc + item.rewardCoins),
      0
    );
  }, [visibleOrders]);

  const handleCopyOrderNo = async (order: CpsOrderItem) => {
    await copyTextWithFallback(order.orderNo);
    setCopiedId(order.id);
    onToast?.('订单编号已复制');
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === order.id ? null : prev));
    }, 1800);
  };

  const handleManualRefresh = () => {
    setRefreshTick((t) => t + 1);
    onToast?.('已同步最新商城订单状态');
  };

  const getStatusCount = (key: CpsOrderStatus | 'all'): number => {
    if (key === 'all') return statusCounts.all;
    if (key === 'PENDING_SETTLE') return statusCounts.pending;
    if (key === 'SETTLED') return statusCounts.settled;
    return statusCounts.invalid;
  };

  return (
    <div className="min-h-screen lg:min-h-full bg-[#F6F6F8] text-[#1A1A1A] pb-[max(36px,calc(env(safe-area-inset-bottom)+20px))]">
      {/* Sticky White Header matching reference screenshot */}
      <header className="sticky top-0 z-30 bg-white border-b border-black/[0.05] pt-[env(safe-area-inset-top)]">
        {/* Row 1: Back + Segmented Scope Switch + Report Jump */}
        <div className="flex items-center justify-between px-3 pt-3 pb-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="返回"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#1A1A1A] active:bg-black/5 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Segmented Switch: 我的订单 / 团队订单 */}
          <div className="flex items-center bg-[#F2F2F5] p-[3px] rounded-full border border-black/[0.04]">
            <button
              type="button"
              onClick={() => setScope('self')}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all ${
                scope === 'self'
                  ? 'bg-white text-[#1A1A1A] shadow-[0_2px_6px_-2px_rgba(0,0,0,0.12)]'
                  : 'text-[#666666]'
              }`}
            >
              我的订单
            </button>
            <button
              type="button"
              onClick={() => setScope('team')}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all ${
                scope === 'team'
                  ? 'bg-white text-[#1A1A1A] shadow-[0_2px_6px_-2px_rgba(0,0,0,0.12)]'
                  : 'text-[#666666]'
              }`}
            >
              团队订单
            </button>
          </div>

          {/* Right Quick Action: 收益报表 */}
          <button
            type="button"
            onClick={onOpenReport}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FFF0F4] text-[#FF1E56] text-[12px] font-semibold active:scale-95 transition-transform"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>报表</span>
          </button>
        </div>

        {/* Row 2: Platform Tabs (全部 / 抖音 / 淘宝 / 拼多多 / 京东) */}
        <div className="flex items-center justify-around px-2 border-b border-black/[0.04]">
          {PLATFORM_TABS.map((tab) => {
            const active = platform === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPlatform(tab.key)}
                className={`relative py-2.5 px-2 text-[14px] transition-colors ${
                  active ? 'text-[#1A1A1A] font-bold' : 'text-[#666666] font-medium'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span className="absolute left-1/2 -translate-x-1/2 bottom-0 w-5 h-[3px] rounded-full bg-[#FF1E56]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Row 3: Search Input */}
        <div className="px-3.5 py-2.5 bg-white">
          <div className="flex items-center gap-2 bg-[#F4F4F6] rounded-full px-3.5 h-9 border border-transparent focus-within:border-[#FF1E56]/30 focus-within:bg-white transition-colors">
            <Search className="w-4 h-4 text-[#999999] shrink-0" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={
                scope === 'team'
                  ? '请搜索商品标题、订单编号或好友昵称'
                  : '请搜索商品标题或订单编号'
              }
              className="flex-1 bg-transparent text-[13px] text-[#1A1A1A] placeholder:text-[#999999] focus:outline-none"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                aria-label="清空搜索"
                className="w-5 h-5 rounded-full bg-black/10 flex items-center justify-center text-[#555555]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Row 4: Status Pill Bar (全部 / 即将到账 / 已到账 / 已失效) */}
      <div className="px-3.5 pt-3 pb-2">
        <div className="grid grid-cols-4 gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = status === tab.key;
            const count = getStatusCount(tab.key);
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatus(tab.key)}
                className={`h-8 rounded-full text-[12.5px] transition-all flex items-center justify-center gap-1 ${
                  active
                    ? 'bg-white text-[#1A1A1A] font-bold shadow-[0_2px_8px_-2px_rgba(0,0,0,0.08)]'
                    : 'text-[#666666] font-medium hover:text-[#1A1A1A]'
                }`}
              >
                <span>{tab.label}</span>
                {count > 0 && (
                  <span
                    className={`text-[10.5px] tabular-nums ${
                      active ? 'text-[#FF1E56]' : 'text-[#999999]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Summary & Sync Strip */}
        <div className="mt-2.5 flex items-center justify-between px-1 text-[11.5px] text-[#777777]">
          <div className="flex items-center gap-1.5">
            <span>
              当前共 <strong className="text-[#1A1A1A] tabular-nums">{visibleOrders.length}</strong> 笔
            </span>
            {status !== 'INVALID' && summaryCoins > 0 && (
              <>
                <span className="text-black/20">·</span>
                <span className="inline-flex items-center gap-0.5">
                  有效返利
                  <strong className="text-[#D97706] tabular-nums ml-0.5">
                    {summaryCoins.toLocaleString()}
                  </strong>
                  金币
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="inline-flex items-center gap-1 text-[#666666] active:text-[#FF1E56] transition-colors"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin text-[#FF1E56]' : ''}`} />
            <span>同步订单</span>
          </button>
        </div>
      </div>

      {/* Order List */}
      <main className="px-3.5 space-y-2.5">
        {visibleOrders.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white shadow-[0_4px_16px_-6px_rgba(0,0,0,0.08)] flex items-center justify-center mb-3.5 text-[#D0D0D6]">
              <ReceiptText className="w-8 h-8" />
            </div>
            <p className="text-[14.5px] font-semibold text-[#555555]">暂无相关订单</p>
            <p className="text-[12px] text-[#999999] mt-1.5 leading-relaxed max-w-[240px]">
              {scope === 'team'
                ? '邀请好友通过天天520逛商城下单，好友订单返利分成将自动同步展示在这里'
                : '从抖音、淘宝、拼多多、京东领券下单后，返利金币通常在 1~5 分钟内自动同步'}
            </p>
          </div>
        ) : (
          visibleOrders.map((order) => {
            const isPending = order.status === 'PENDING_SETTLE';
            const isSettled = order.status === 'SETTLED';
            const isInvalid = order.status === 'INVALID';

            const statusBadge = isPending
              ? {
                  label: '即将到账',
                  cls: 'bg-[#FFF7E6] text-[#D97706] border-[#FDE68A]',
                }
              : isSettled
                ? {
                    label: '已到账',
                    cls: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
                  }
                : {
                    label: '已失效',
                    cls: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]',
                  };

            return (
              <article
                key={order.id}
                className="bg-white rounded-[16px] p-3.5 shadow-[0_4px_14px_-8px_rgba(0,0,0,0.08)] border border-black/[0.04]"
              >
                {/* Card Top: Shop + Status Pill */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-black/[0.045]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <PlatformBrandBadge platform={order.platform} size="sm" />
                    <span className="text-[12.5px] font-semibold text-[#222222] truncate">
                      {order.shopName}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge.cls}`}
                  >
                    {statusBadge.label}
                  </span>
                </div>

                {/* Team Attribution Strip (only for 团队订单) */}
                {order.scope === 'team' && (
                  <div className="mt-2.5 px-2.5 py-1.5 rounded-[10px] bg-[#FFF5F7] border border-[#FF1E56]/12 flex items-center justify-between text-[11.5px]">
                    <div className="flex items-center gap-1.5 text-[#8A2340] min-w-0">
                      <Users className="w-3.5 h-3.5 text-[#FF1E56] shrink-0" />
                      <span className="font-semibold shrink-0">
                        {order.teamTier === 'INDIRECT' ? '间推好友' : '直推好友'}
                      </span>
                      <span className="truncate font-medium text-[#1A1A1A]">
                        {order.buyerNickname || '团队成员'}
                      </span>
                    </div>
                    <span className="shrink-0 font-bold text-[#FF1E56] tabular-nums">
                      享 {order.teamRatePct ?? (order.teamTier === 'INDIRECT' ? 5 : 10)}% 分成
                    </span>
                  </div>
                )}

                {/* Product Body */}
                <div className="mt-2.5 flex gap-3">
                  <img
                    src={order.productImage}
                    alt={order.productTitle}
                    loading="lazy"
                    className={`w-[72px] h-[72px] rounded-[10px] object-cover shrink-0 bg-[#F4F4F6] ${
                      isInvalid ? 'opacity-65 grayscale-[0.35]' : ''
                    }`}
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <h3
                      className={`text-[13px] font-semibold leading-[1.38] line-clamp-2 ${
                        isInvalid ? 'text-[#777777]' : 'text-[#1A1A1A]'
                      }`}
                    >
                      <PlatformBrandBadge platform={order.platform} size="inline" />
                      {order.productTitle}
                    </h3>

                    <div className="mt-1.5 space-y-0.5">
                      <div className="flex items-center gap-1 text-[11px] text-[#888888]">
                        <span className="truncate tabular-nums">单号：{order.orderNo}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyOrderNo(order)}
                          className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#F4F4F6] text-[#555555] hover:text-[#1A1A1A] active:scale-95 transition-transform"
                        >
                          {copiedId === order.id ? (
                            <>
                              <Check className="w-2.5 h-2.5 text-[#059669]" />
                              <span className="text-[10px] text-[#059669]">已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-2.5 h-2.5" />
                              <span className="text-[10px]">复制</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-[11px] text-[#999999] tabular-nums">
                        下单时间：{formatDateTime(order.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Financial Footer */}
                <div className="mt-3 pt-2.5 border-t border-black/[0.045] flex items-center justify-between gap-2">
                  <div className="text-[12px] text-[#666666] tabular-nums">
                    实付{' '}
                    <span className="font-bold text-[#1A1A1A]">
                      ¥{formatYuanFromCents(order.payAmountCents)}
                    </span>
                    {order.scope === 'team' && order.orderBaseCoins ? (
                      <span className="ml-1.5 text-[11px] text-[#999999]">
                        (原单返 {order.orderBaseCoins.toLocaleString()} 金币)
                      </span>
                    ) : null}
                  </div>

                  <div className="text-right">
                    {isInvalid ? (
                      <div className="inline-flex items-center gap-1 text-[12px] text-[#9CA3AF] line-through tabular-nums">
                        <span>{order.rewardCoins.toLocaleString()} 金币</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-1">
                        <GoldCoinMicroIcon className="w-3.5 h-3.5" />
                        <span
                          className={`text-[13.5px] font-extrabold tabular-nums ${
                            isSettled ? 'text-[#059669]' : 'text-[#D97706]'
                          }`}
                        >
                          {isSettled ? '已到账 ' : '预计返 '}+{order.rewardCoins.toLocaleString()} 金币
                        </span>
                      </div>
                    )}
                    {!isInvalid && (
                      <p className="text-[10.5px] text-[#999999] tabular-nums mt-0.5">
                        约合 ¥{formatYuanFromCoins(order.rewardCoins)}
                        {isSettled && order.settledAt
                          ? ` · ${formatDateTime(order.settledAt).slice(5)} 到账`
                          : ''}
                      </p>
                    )}
                  </div>
                </div>

                {/* Invalidation Reason Strip */}
                {isInvalid && (
                  <div className="mt-2.5 px-2.5 py-1.5 rounded-[9px] bg-[#F5F5F7] text-[#6B7280] text-[11.5px] flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#9CA3AF]" />
                    <span>{order.invalidReason || '订单已发生退款或取消，预估金币已失效'}</span>
                  </div>
                )}
              </article>
            );
          })
        )}
      </main>
    </div>
  );
};
