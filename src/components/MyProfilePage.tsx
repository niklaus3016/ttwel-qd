import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  BookText,
  Check,
  ChevronRight,
  Copy,
  Gift,
  Headphones,
  LogOut,
  MessageSquarePlus,
  ReceiptText,
  RefreshCw,
  ScanLine,
  ShoppingBag,
  SlidersHorizontal,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import {
  formatCentsYuan,
  type CpsOrderScope,
  type CpsOrderStatus,
  type TaskStatus,
  type TeamSummary,
  type WithdrawRecord,
} from '../types/prd';
import { MY_WECHAT_PROFILE, getWeChatAvatarSrc } from '../utils/assets';
import type { AuthMode } from './LoginPage';
import {
  COINS_PER_YUAN,
  GoldCoinMicroIcon,
  PlatformBrandBadge,
} from './PlatformLogos';

type MallTabKey = 'douyin' | 'taobao' | 'pinduoduo' | 'jd';

interface MyProfilePageProps {
  authMode: AuthMode;
  goldCoins: number;
  cpsOrdersCount: number;
  pendingCpsCoins: number;
  shareCode: string;
  taskStatus: TaskStatus;
  withdrawRecords: WithdrawRecord[];
  team: TeamSummary;
  onCopyShareCode: () => void;
  onOpenWithdrawLedger: (tab: 'withdraw' | 'commission') => void;
  onOpenCpsOrders: (initialScope?: CpsOrderScope, initialStatus?: CpsOrderStatus | 'all') => void;
  onOpenCpsReport: () => void;
  onOpenTeam: () => void;
  onOpenInvitePoster: () => void;
  onGoHomeAssist: () => void;
  onGoHomeWithdraw: () => void;
  onGoDouyinMall: () => void;
  onGoMall?: (tab: MallTabKey) => void;
  onWithdrawCoins: (coins: number) => void;
  onOpenRules: () => void;
  onOpenPushSettings: () => void;
  onCheckUpdate: () => void;
  onSimulateClipboardPaste: () => void;
  onContactSupport: () => void;
  onOpenMobileQa: () => void;
  onLogout: () => void;
  onSwitchToWeChatLogin: () => void;
}


const MALL_SHORTCUTS: Array<{
  key: MallTabKey;
  label: string;
}> = [
  { key: 'douyin', label: '抖音' },
  { key: 'taobao', label: '淘宝' },
  { key: 'pinduoduo', label: '拼多多' },
  { key: 'jd', label: '京东' },
];

export const MyProfilePage: React.FC<MyProfilePageProps> = ({
  authMode,
  goldCoins,
  cpsOrdersCount,
  pendingCpsCoins,
  shareCode,
  taskStatus,
  withdrawRecords,
  team,
  onCopyShareCode,
  onOpenWithdrawLedger,
  onOpenCpsOrders,
  onOpenCpsReport,
  onOpenTeam,
  onOpenInvitePoster,
  onGoHomeAssist,
  onGoHomeWithdraw,
  onGoDouyinMall,
  onGoMall,
  onWithdrawCoins,
  onOpenRules,
  onOpenPushSettings,
  onCheckUpdate,
  onSimulateClipboardPaste,
  onContactSupport,
  onOpenMobileQa,
  onLogout,
  onSwitchToWeChatLogin,
}) => {
  const isGuest = authMode === 'guest';
  const [showCoinWithdraw, setShowCoinWithdraw] = useState(false);
  const [selectedYuan, setSelectedYuan] = useState<number>(10);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [useLocalAvatar, setUseLocalAvatar] = useState(false);
  const avatarSrc = useLocalAvatar
    ? getWeChatAvatarSrc(MY_WECHAT_PROFILE.uid)
    : MY_WECHAT_PROFILE.avatarUrl;

  const redeemableYuan = goldCoins / COINS_PER_YUAN;
  const maxWholeYuan = Math.floor(redeemableYuan);
  const coinPresetOptions = [5, 10, 20, 50];

  const totalWithdrawnCents = withdrawRecords
    .filter((r) => r.status === 'SUCCESS')
    .reduce((sum, r) => sum + Math.round(Number(r.amount || 0) * 100), 0);

  const totalTeamCount = team.directCount + team.indirectCount;
  const isReadyToWithdraw = taskStatus === 'READY_WITHDRAW';

  const handleOpenMall = (tab: MallTabKey = 'douyin') => {
    if (onGoMall) {
      onGoMall(tab);
    } else {
      onGoDouyinMall();
    }
  };

  const quickEntries = [
    {
      label: '购物订单',
      sub: `${cpsOrdersCount}笔订单`,
      Icon: ShoppingBag,
      iconBg: 'bg-gradient-to-br from-[#FFF0F3] to-[#FFE1E8]',
      iconColor: 'text-[#E11D48]',
      onClick: () => onOpenCpsOrders('self', 'all'),
    },
    {
      label: '收益报表',
      sub:
        pendingCpsCoins > 0
          ? `待返¥${(pendingCpsCoins / COINS_PER_YUAN).toFixed(1)}`
          : '四商城',
      Icon: BarChart3,
      iconBg: 'bg-gradient-to-br from-[#FFF6E5] to-[#FDEAC7]',
      iconColor: 'text-[#C26A09]',
      onClick: onOpenCpsReport,
    },
    {
      label: '提现记录',
      sub: `${withdrawRecords.length}笔`,
      Icon: ReceiptText,
      iconBg: 'bg-gradient-to-br from-[#F7F1FF] to-[#EDE2FF]',
      iconColor: 'text-[#7C3AED]',
      onClick: () => onOpenWithdrawLedger('withdraw'),
    },
    {
      label: '我的团队',
      sub: `${totalTeamCount}位好友`,
      Icon: Users,
      iconBg: 'bg-gradient-to-br from-[#FFF1EB] to-[#FFE0D4]',
      iconColor: 'text-[#E04F25]',
      onClick: onOpenTeam,
    },
  ];

  const toolItems = [
    { label: '好友助力', Icon: MessageSquarePlus, onClick: onGoHomeAssist },
    { label: '购物返金', Icon: ShoppingBag, onClick: () => handleOpenMall('douyin') },
    { label: '口令识别', Icon: ScanLine, onClick: onSimulateClipboardPaste },
    { label: '复制口令', Icon: Copy, onClick: onCopyShareCode },
    { label: '消息推送', Icon: Bell, onClick: onOpenPushSettings },
    { label: '检查更新', Icon: RefreshCw, onClick: onCheckUpdate },
    { label: '活动规则', Icon: BookText, onClick: onOpenRules },
    { label: '官方客服', Icon: Headphones, onClick: onContactSupport },
  ];

  return (
    <div className="min-h-full bg-[#F6F5F7] pb-[104px]">
      {/* Soft Rose-Pearl Ambient Canopy */}
      <div className="bg-gradient-to-b from-[#FFE6EC] via-[#FFF4F6] to-[#F6F5F7] px-4 pt-5 pb-3.5">
        {/* 1. Crisp Editorial User Profile Header */}
        <header className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            {isGuest || avatarFailed ? (
              <div className="w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#FFF2F5] to-[#FFE0E8] ring-[2.5px] ring-white shadow-[0_8px_20px_-8px_rgba(225,29,72,0.28)] flex items-center justify-center shrink-0">
                <UserRound className="w-6 h-6 text-[#D84A69]" strokeWidth={2} />
              </div>
            ) : (
              <div className="w-[52px] h-[52px] rounded-full overflow-hidden ring-[2.5px] ring-white shadow-[0_8px_20px_-8px_rgba(225,29,72,0.34)] shrink-0">
                <img
                  src={avatarSrc}
                  alt={MY_WECHAT_PROFILE.nickname}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (!useLocalAvatar) {
                      setUseLocalAvatar(true);
                    } else {
                      setAvatarFailed(true);
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-baseline gap-2 min-w-0">
                <h1 className="text-[18px] font-black text-[#1C1417] tracking-tight truncate leading-tight">
                  {isGuest ? '游客用户' : MY_WECHAT_PROFILE.nickname}
                </h1>
                {!isGuest && (
                  <span className="text-[11px] font-mono tabular-nums text-[#9B858B] whitespace-nowrap shrink-0">
                    ID {MY_WECHAT_PROFILE.uid || '--'}
                  </span>
                )}
              </div>

              {isGuest ? (
                <p className="mt-1 text-[11.5px] text-[#8E777C] truncate">
                  本地游客体验中 · 绑定微信可随时提现
                </p>
              ) : (
                <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[#7D6A6F]">
                  <span className="truncate font-mono tabular-nums">
                    口令 {shareCode}
                  </span>
                  <span aria-hidden="true" className="text-[#C8B8BC]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={onCopyShareCode}
                    className="inline-flex items-center gap-0.5 text-[#E11D48] font-bold whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 active:scale-95 transition-all"
                  >
                    <Copy className="w-3 h-3" strokeWidth={2.2} />
                    <span>复制</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isGuest && (
              <button
                type="button"
                onClick={onSwitchToWeChatLogin}
                className="min-h-[34px] px-3.5 rounded-full bg-[#07C160] hover:bg-[#06AD56] text-white text-[12px] font-bold shadow-[0_6px_14px_-4px_rgba(7,193,96,0.48)] active:scale-95 transition-all whitespace-nowrap cursor-pointer"
              >
                微信登录
              </button>
            )}
            <button
              type="button"
              onClick={onOpenMobileQa}
              aria-label="打开验收台"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#5D4C51] hover:bg-white/75 active:scale-95 transition-all lg:hidden shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={1.85} />
            </button>
          </div>
        </header>

        {/* 2. Unified Flagship Asset Vault Card (Obsidian-Gold Top + Porcelain White Earnings Dock) */}
        <section
          aria-label="我的资产与收益总览"
          className="rounded-[22px] overflow-hidden bg-white shadow-[0_14px_34px_-18px_rgba(31,20,24,0.28)] ring-1 ring-[#EFE6E9]"
        >
          {/* Upper Vault: Obsidian-Burgundy Gold Coin Wallet */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[#271A1F] via-[#1C1418] to-[#2F1D24] px-4 pt-4 pb-3.5 text-white">
            {/* Subtle ambient specular gold glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-[radial-gradient(circle,rgba(249,200,107,0.24)_0%,rgba(225,29,72,0.08)_48%,transparent_72%)]"
            />

            {/* Top metadata line: unboxed, clean separator */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <GoldCoinMicroIcon className="w-[17px] h-[17px] shrink-0" />
                <span className="text-[13px] font-bold text-[#FCE8C3] tracking-tight whitespace-nowrap">
                  我的金币
                </span>
                <span aria-hidden="true" className="text-white/25 text-[11px]">
                  ·
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[#C9B39B] whitespace-nowrap">
                  1000金币 = 1元
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenWithdrawLedger('withdraw')}
                className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-[#D2BEC3] hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <span>账单明细</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Hero Gold Coin Balance + Primary Luminous Gold Withdraw CTA */}
            <div className="relative z-10 mt-3 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <p className="text-[31px] font-black font-mono tabular-nums leading-none tracking-[-0.02em] bg-gradient-to-b from-[#FFF3D1] via-[#FAD285] to-[#E9A643] bg-clip-text text-transparent">
                    {goldCoins.toLocaleString()}
                  </p>
                  <span className="text-[11.5px] font-bold text-[#E6C58D]">金币</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#C6B1B7] tabular-nums">
                  <span>
                    约可提现{' '}
                    <strong className="font-mono font-bold text-[#FCE2AC]">
                      ¥{redeemableYuan.toFixed(2)}
                    </strong>{' '}
                    元
                  </span>
                  {pendingCpsCoins > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenCpsOrders('self', 'PENDING_SETTLE')}
                      className="inline-flex items-center gap-0.5 text-[#FAD285] hover:text-[#FFF0C2] font-semibold cursor-pointer active:opacity-80 transition-opacity"
                    >
                      <span>待到账 {pendingCpsCoins.toLocaleString()}</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedYuan(maxWholeYuan >= 10 ? 10 : Math.max(1, maxWholeYuan));
                  setShowCoinWithdraw(true);
                }}
                className="min-h-[38px] px-4 rounded-full bg-gradient-to-r from-[#FCE09B] via-[#F5B952] to-[#EB9528] hover:brightness-105 text-[#2C1604] text-[12.5px] font-black shadow-[0_8px_20px_-6px_rgba(245,185,82,0.55)] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                金币提现
              </button>
            </div>

            {/* Interactive 4-Platform Rebate Quick Strip */}
            <div className="relative z-10 mt-3.5 pt-2.5 border-t border-white/[0.09] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="flex items-center gap-1 shrink-0">
                  {MALL_SHORTCUTS.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => handleOpenMall(m.key)}
                      title={`去${m.label}下单返金币`}
                      className="inline-flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                    >
                      <PlatformBrandBadge platform={m.key} size="tile" />
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-[#C8B5BA] truncate">
                  四平台购物下单自动返金币
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleOpenMall('douyin')}
                className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#FAD285] hover:text-[#FFF0C2] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>去赚金币</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Lower Seamless Porcelain Dock: Cash Earnings + 4-Column Flat KPI Strip */}
          <div className="bg-white">
            {/* Cash Withdrawal Summary Row */}
            <div className="px-4 py-3.5 flex items-center justify-between gap-3 border-b border-[#F4EEF0]">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#8B797E]">
                  {isReadyToWithdraw ? '天天520 · 今日可提现 (元)' : '天天520 · 累计已提现 (元)'}
                </p>
                <div className="mt-0.5 flex items-baseline gap-1">
                  <span className="text-[13px] font-bold text-[#1C1417]">¥</span>
                  <span className="text-[22px] font-black font-mono tabular-nums text-[#1C1417] leading-tight tracking-tight">
                    {isReadyToWithdraw ? '5.20' : formatCentsYuan(totalWithdrawnCents)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={
                  isReadyToWithdraw
                    ? onGoHomeWithdraw
                    : () => onOpenWithdrawLedger('withdraw')
                }
                className={
                  isReadyToWithdraw
                    ? 'min-h-[36px] px-4 rounded-full bg-gradient-to-r from-[#FF2E54] to-[#FF6238] text-white text-[12px] font-bold shadow-[0_6px_16px_-6px_rgba(255,46,84,0.52)] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer'
                    : 'min-h-[34px] px-3.5 rounded-full bg-[#FFF2F5] hover:bg-[#FFE6EC] text-[#D81B4A] text-[12px] font-bold inline-flex items-center gap-0.5 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer'
                }
              >
                <span>{isReadyToWithdraw ? '立即提现' : '提现记录'}</span>
                {!isReadyToWithdraw && <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Flat 4-Column Hairline-Divided Metric Strip (No nested cards) */}
            <div className="grid grid-cols-4 divide-x divide-[#F3ECEE] py-3">
              <button
                type="button"
                onClick={() => onOpenWithdrawLedger('commission')}
                className="px-1.5 py-0.5 text-center group cursor-pointer active:opacity-70 transition-opacity"
              >
                <p className="text-[15.5px] font-extrabold font-mono tabular-nums text-[#1C1417] group-hover:text-[#E11D48] transition-colors leading-tight">
                  {formatCentsYuan(team.todayCommissionCents)}
                </p>
                <p className="text-[10.5px] text-[#8E7C81] mt-1 whitespace-nowrap">今日分成</p>
              </button>
              <button
                type="button"
                onClick={() => onOpenWithdrawLedger('commission')}
                className="px-1.5 py-0.5 text-center group cursor-pointer active:opacity-70 transition-opacity"
              >
                <p className="text-[15.5px] font-extrabold font-mono tabular-nums text-[#1C1417] group-hover:text-[#E11D48] transition-colors leading-tight">
                  {formatCentsYuan(team.totalCommissionCents)}
                </p>
                <p className="text-[10.5px] text-[#8E7C81] mt-1 whitespace-nowrap">累计分成</p>
              </button>
              <button
                type="button"
                onClick={onOpenTeam}
                className="px-1.5 py-0.5 text-center group cursor-pointer active:opacity-70 transition-opacity"
              >
                <p className="text-[15.5px] font-extrabold font-mono tabular-nums text-[#1C1417] group-hover:text-[#E11D48] transition-colors leading-tight">
                  {team.directCount}
                </p>
                <p className="text-[10.5px] text-[#8E7C81] mt-1 whitespace-nowrap">
                  直推 {team.directRatePct}%
                </p>
              </button>
              <button
                type="button"
                onClick={onOpenTeam}
                className="px-1.5 py-0.5 text-center group cursor-pointer active:opacity-70 transition-opacity"
              >
                <p className="text-[15.5px] font-extrabold font-mono tabular-nums text-[#1C1417] group-hover:text-[#E11D48] transition-colors leading-tight">
                  {team.indirectCount}
                </p>
                <p className="text-[10.5px] text-[#8E7C81] mt-1 whitespace-nowrap">
                  间推 {team.indirectRatePct}%
                </p>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Main Content Stack */}
      <div className="px-4 space-y-3">
        {/* 3. Core Personal Account Hub (4-Column Sculpted Tinted Squircle Strip) */}
        <section className="rounded-[20px] bg-white px-3 py-4 shadow-[0_4px_18px_-12px_rgba(31,20,24,0.12)] ring-1 ring-[#F1EAEB]">
          <div className="flex items-center justify-between px-1 mb-3">
            <h2 className="text-[14px] font-extrabold text-[#1C1417] tracking-tight">
              我的数据
            </h2>
            <span className="text-[11px] text-[#9A888D]">实时同步账单与团队</span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {quickEntries.map(({ label, sub, Icon, iconBg, iconColor, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className="flex flex-col items-center py-1.5 px-1 rounded-2xl hover:bg-[#FAF7F8] active:scale-95 transition-all cursor-pointer"
              >
                <span
                  className={`w-[42px] h-[42px] rounded-[14px] ${iconBg} ${iconColor} flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]`}
                >
                  <Icon className="w-[20px] h-[20px]" strokeWidth={2} />
                </span>
                <span className="mt-2 text-[12px] font-bold text-[#1C1417] whitespace-nowrap leading-none">
                  {label}
                </span>
                <span className="mt-1 text-[10.5px] font-mono tabular-nums text-[#9B898E] whitespace-nowrap leading-none">
                  {sub}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 4. Compact Editorial Invite & Commission Strip */}
        <button
          type="button"
          onClick={onOpenInvitePoster}
          className="w-full rounded-[18px] bg-gradient-to-r from-[#FFF3F6] via-[#FFF8F5] to-[#FFFFFF] ring-1 ring-[#FADBE3] px-4 py-3.5 shadow-[0_6px_18px_-14px_rgba(225,29,72,0.22)] flex items-center justify-between gap-3 hover:brightness-[0.99] active:scale-[0.99] transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-[13px] bg-gradient-to-br from-[#FF3B5C] to-[#FF6A3D] text-white flex items-center justify-center shadow-[0_6px_14px_-6px_rgba(255,59,92,0.55)] shrink-0">
              <Gift className="w-[19px] h-[19px]" strokeWidth={2} />
            </span>
            <div className="text-left min-w-0">
              <p className="text-[13.5px] font-extrabold text-[#1C1417] truncate leading-snug">
                邀请好友加入 · 共享两级分成
              </p>
              <p className="text-[11px] text-[#8E747A] mt-0.5 truncate tabular-nums">
                直推提现享 {team.directRatePct}% · 间推提现享 {team.indirectRatePct}%
              </p>
            </div>
          </div>
          <span className="min-h-[32px] px-3.5 rounded-full bg-[#1C1417] text-[#FCE4B3] text-[11.5px] font-bold flex items-center shrink-0 whitespace-nowrap">
            去邀请
          </span>
        </button>

        {/* 5. Clean 4-Column Refined Utility Grid */}
        <section className="rounded-[20px] bg-white px-2.5 py-4 shadow-[0_4px_18px_-12px_rgba(31,20,24,0.12)] ring-1 ring-[#F1EAEB]">
          <div className="flex items-center justify-between px-2 mb-3">
            <h2 className="text-[14px] font-extrabold text-[#1C1417] tracking-tight">
              常用工具
            </h2>
            <span className="text-[11px] text-[#9A888D]">助力与规则服务</span>
          </div>
          <div className="grid grid-cols-4 gap-y-4 gap-x-1">
            {toolItems.map(({ label, Icon, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className="min-h-[58px] flex flex-col items-center justify-center gap-1.5 py-1.5 rounded-xl hover:bg-[#FAF7F8] active:scale-95 transition-all cursor-pointer"
              >
                <Icon className="w-[21px] h-[21px] text-[#32262A]" strokeWidth={1.75} />
                <span className="text-[11.5px] font-medium text-[#4A3D41] whitespace-nowrap">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 6. Understated Account Switch / Sign Out Bar */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[46px] rounded-[16px] bg-white hover:bg-[#FFFDFD] ring-1 ring-[#EFE6E9] text-[#78656A] hover:text-[#1C1417] text-[13px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.99] transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-[#9B858B]" strokeWidth={1.85} />
          <span>{isGuest ? '返回登录页 · 切换微信登录' : '退出登录 / 切换账号'}</span>
        </button>
      </div>

      {/* Gold Coin 1000:1 Withdrawal Bottom Sheet */}
      {showCoinWithdraw && (
        <div
          className="fixed inset-0 z-50 lg:absolute lg:inset-0 bg-[#1C1417]/55 backdrop-blur-[3px] flex items-end justify-center"
          onClick={() => setShowCoinWithdraw(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="金币提现"
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-[26px] bg-white px-5 pt-3 pb-[max(26px,calc(env(safe-area-inset-bottom)+18px))] shadow-[0_-18px_48px_-12px_rgba(28,20,23,0.34)] animate-sheet-up"
          >
            {/* Drag handle affordance */}
            <div
              aria-hidden="true"
              className="w-9 h-1 rounded-full bg-[#E5DCDE] mx-auto mb-3.5"
            />

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GoldCoinMicroIcon className="w-5 h-5" />
                <h3 className="text-[16px] font-black text-[#1C1417] tracking-tight">
                  金币提现到微信零钱
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCoinWithdraw(false)}
                aria-label="关闭"
                className="w-8 h-8 rounded-full bg-[#F5F1F2] hover:bg-[#ECE5E7] text-[#7D6A6F] flex items-center justify-center active:scale-95 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Split Ticket Summary Card */}
            <div className="mt-4 rounded-2xl bg-gradient-to-r from-[#FFF9EB] via-[#FFFDF7] to-[#FFF8EA] border border-[#F5DFAF] px-4 py-3.5 grid grid-cols-2 divide-x divide-dashed divide-[#EBD09B]">
              <div className="pr-3">
                <p className="text-[11px] text-[#9A6B2F]">当前可用金币</p>
                <p className="text-[21px] font-black font-mono tabular-nums text-[#B45309] leading-tight mt-0.5">
                  {goldCoins.toLocaleString()}
                </p>
              </div>
              <div className="pl-4 text-right">
                <p className="text-[11px] text-[#9A6B2F]">可兑现金 · 1000:1</p>
                <p className="text-[21px] font-black font-mono tabular-nums text-[#1C1417] leading-tight mt-0.5">
                  ¥{redeemableYuan.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <p className="text-[12.5px] font-extrabold text-[#1C1417]">选择提现档位</p>
              <span className="text-[11px] text-[#9A888D]">极速到账微信零钱</span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              {coinPresetOptions.map((yuan) => {
                const needCoins = yuan * COINS_PER_YUAN;
                const affordable = goldCoins >= needCoins;
                const active = selectedYuan === yuan && affordable;
                return (
                  <button
                    key={yuan}
                    type="button"
                    disabled={!affordable}
                    onClick={() => setSelectedYuan(yuan)}
                    className={`relative rounded-[14px] py-3 px-3.5 text-left border transition-all ${
                      active
                        ? 'bg-[#FFF8EA] border-[#EB9528] ring-1 ring-[#EB9528]/35 cursor-pointer'
                        : affordable
                          ? 'bg-white border-[#ECE4E6] hover:border-[#EFC176] cursor-pointer'
                          : 'bg-[#F8F6F7] border-[#F0EAEB] opacity-50 cursor-not-allowed'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-2.5 right-2.5 w-[18px] h-[18px] rounded-full bg-[#EB9528] text-white flex items-center justify-center">
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                    )}
                    <p className="text-[18px] font-black font-mono tabular-nums text-[#1C1417] leading-none">
                      ¥{yuan}
                      <span className="text-[11px] font-medium text-[#8C7B7E] ml-0.5">元</span>
                    </p>
                    <p className="text-[11px] text-[#B45309] font-semibold mt-1.5 tabular-nums">
                      消耗 {needCoins.toLocaleString()} 金币
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={goldCoins < COINS_PER_YUAN}
              onClick={() => {
                const coinsToWithdraw = Math.min(goldCoins, selectedYuan * COINS_PER_YUAN);
                const validCoins =
                  coinsToWithdraw >= COINS_PER_YUAN
                    ? coinsToWithdraw
                    : Math.floor(goldCoins / COINS_PER_YUAN) * COINS_PER_YUAN;
                if (validCoins < COINS_PER_YUAN) return;
                onWithdrawCoins(validCoins);
                setShowCoinWithdraw(false);
              }}
              className="mt-5 w-full h-[48px] rounded-full bg-gradient-to-r from-[#F5B041] via-[#F28C28] to-[#E66A19] disabled:opacity-45 text-white text-[14.5px] font-extrabold shadow-[0_10px_24px_-8px_rgba(230,106,25,0.52)] active:scale-[0.98] transition-all cursor-pointer"
            >
              {goldCoins >= selectedYuan * COINS_PER_YUAN
                ? `确认提现 ¥${selectedYuan}（消耗 ${(selectedYuan * COINS_PER_YUAN).toLocaleString()} 金币）`
                : maxWholeYuan >= 1
                  ? `全部提现 ¥${maxWholeYuan}（消耗 ${(maxWholeYuan * COINS_PER_YUAN).toLocaleString()} 金币）`
                  : '金币不足 1,000（去商城下单赚金币）'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
