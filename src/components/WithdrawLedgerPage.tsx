import React, { useMemo, useState } from 'react';
import { ChevronLeft, Copy, Wallet } from 'lucide-react';
import {
  formatCentsYuan,
  type TaskStatus,
  type TeamSummary,
  type WithdrawRecord,
} from '../types/prd';

export type LedgerTab = 'withdraw' | 'commission';

interface WithdrawLedgerPageProps {
  initialTab: LedgerTab;
  taskStatus: TaskStatus;
  withdrawRecords: WithdrawRecord[];
  team: TeamSummary;
  onBack: () => void;
  onGoHomeWithdraw: () => void;
  onCopyOrderNo: (orderNo: string) => void;
}

const getMonthKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}年${String(d.getMonth() + 1).padStart(2, '0')}月`;
};

const formatDateTime = (ms: number) =>
  new Date(ms).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

export const WithdrawLedgerPage: React.FC<WithdrawLedgerPageProps> = ({
  initialTab,
  taskStatus,
  withdrawRecords,
  team,
  onBack,
  onGoHomeWithdraw,
  onCopyOrderNo,
}) => {
  const [tab, setTab] = useState<LedgerTab>(initialTab);

  const totalWithdrawnCents = useMemo(
    () =>
      withdrawRecords
        .filter((r) => r.status === 'SUCCESS')
        .reduce((sum, r) => sum + Math.round(Number(r.amount || 0) * 100), 0),
    [withdrawRecords]
  );

  const groupedWithdraws = useMemo(() => {
    const map = new Map<string, WithdrawRecord[]>();
    withdrawRecords.forEach((rec) => {
      const k = getMonthKey(rec.createdAt);
      const arr = map.get(k) || [];
      arr.push(rec);
      map.set(k, arr);
    });
    return Array.from(map.entries());
  }, [withdrawRecords]);

  const groupedCommissions = useMemo(() => {
    const map = new Map<string, typeof team.commissionRecords>();
    team.commissionRecords.forEach((item) => {
      const k = getMonthKey(item.createdAt);
      const arr = map.get(k) || [];
      arr.push(item);
      map.set(k, arr);
    });
    return Array.from(map.entries());
  }, [team.commissionRecords]);

  const isReadyToWithdraw = taskStatus === 'READY_WITHDRAW';

  return (
    <div className="min-h-full bg-[#F6F4F4] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#EFEAE9] pt-[env(safe-area-inset-top)]">
        <div className="h-[52px] px-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="返回"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#1F1618] hover:bg-[#F5F1F0] cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-bold text-[#1F1618] whitespace-nowrap">
          {tab === 'withdraw' ? '提现与结算记录' : '团队分成明细'}
        </h1>
        <span className="w-9" aria-hidden="true" />
        </div>
      </header>

      {/* Hero Summary (HaoSheng light centered block + obsidian button) */}
      <div className="bg-gradient-to-b from-[#FFF1F3] to-[#F6F4F4] px-4 pt-6 pb-5 text-center">
        <p className="text-xs text-[#6E5E62]">
          {tab === 'withdraw' ? '累计已提现 (元)' : '累计团队分成 (元)'}
        </p>
        <p className="mt-1 font-mono tabular-nums text-[#1F1618]">
          <span className="text-xl font-bold mr-0.5">¥</span>
          <span className="text-[36px] font-extrabold leading-none tracking-tight">
            {tab === 'withdraw'
              ? formatCentsYuan(totalWithdrawnCents)
              : formatCentsYuan(team.totalCommissionCents)}
          </span>
        </p>
        <button
          type="button"
          onClick={onGoHomeWithdraw}
          className="mt-4 min-h-[42px] px-8 rounded-full bg-[#1F1618] hover:bg-[#35262A] text-white text-xs font-bold active:scale-[0.98] transition-all cursor-pointer"
        >
          {isReadyToWithdraw ? '立即领取 5.20 元' : '返回首页继续攒 5.20'}
        </button>
      </div>

      {/* Switch Tabs */}
      <div className="px-4 pb-3">
        <div className="grid grid-cols-2 gap-1 p-1 bg-white rounded-xl border border-[#EFEAE9]">
          <button
            type="button"
            onClick={() => setTab('withdraw')}
            className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === 'withdraw'
                ? 'bg-[#1F1618] text-white'
                : 'text-[#6E5E62] hover:text-[#1F1618]'
            }`}
          >
            5.20 提现记录
          </button>
          <button
            type="button"
            onClick={() => setTab('commission')}
            className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === 'commission'
                ? 'bg-[#1F1618] text-white'
                : 'text-[#6E5E62] hover:text-[#1F1618]'
            }`}
          >
            团队分成明细
          </button>
        </div>
      </div>

      {/* Monthly Grouped Ledger */}
      <div className="px-4 pb-10 space-y-4 flex-1">
        {tab === 'withdraw' ? (
          groupedWithdraws.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#9A8F92]">暂无提现记录</div>
          ) : (
            groupedWithdraws.map(([month, records]) => {
              const monthTotalCents = records
                .filter((r) => r.status === 'SUCCESS')
                .reduce((s, r) => s + Math.round(Number(r.amount || 0) * 100), 0);
              return (
                <section key={month}>
                  <div className="flex items-baseline justify-between mb-2 px-1">
                    <h2 className="text-[13.5px] font-bold text-[#1F1618]">{month}</h2>
                    <span className="text-[11px] text-[#8C8083] font-mono tabular-nums">
                      到账 ¥{formatCentsYuan(monthTotalCents)} · 共 {records.length} 笔
                    </span>
                  </div>
                  <div className="bg-white rounded-2xl divide-y divide-[#F4F0EF] overflow-hidden shadow-[0_2px_10px_-6px_rgba(31,22,24,0.06)]">
                    {records.map((rec) => (
                      <div key={rec.orderNo} className="px-4 py-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-[#FFF0F3] text-[#E11D48] flex items-center justify-center shrink-0">
                              <Wallet className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[13.5px] font-semibold text-[#1F1618] truncate">
                                第 {rec.roundNo} 轮 · {rec.channel === 'WECHAT' ? '微信零钱' : '支付宝'}
                              </p>
                              <p className="text-[11px] text-[#9A8F92] mt-0.5 tabular-nums truncate">
                                {formatDateTime(rec.createdAt)} · {rec.accountHint}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-[15px] font-extrabold font-mono tabular-nums text-[#E11D48]">
                              +{rec.amount}
                            </p>
                            <p className="text-[10.5px] text-[#0F766E] font-medium">
                              {rec.status === 'SUCCESS'
                                ? '已到账'
                                : rec.status === 'PROCESSING'
                                  ? '处理中'
                                  : '失败'}
                            </p>
                          </div>
                        </div>
                        <div className="mt-1.5 pl-11 flex items-center justify-between text-[10.5px] text-[#A2979A]">
                          <span className="font-mono tabular-nums truncate">
                            单号 {rec.orderNo}
                          </span>
                          <button
                            type="button"
                            onClick={() => onCopyOrderNo(rec.orderNo)}
                            className="inline-flex items-center gap-0.5 text-[#6E5E62] hover:text-[#1F1618] shrink-0 cursor-pointer"
                          >
                            <Copy className="w-2.5 h-2.5" />
                            复制
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })
          )
        ) : groupedCommissions.length === 0 ? (
          <div className="py-16 text-center text-xs text-[#9A8F92]">暂无分成明细</div>
        ) : (
          groupedCommissions.map(([month, items]) => {
            const monthSum = items.reduce((s, i) => s + i.commissionCents, 0);
            return (
              <section key={month}>
                <div className="flex items-baseline justify-between mb-2 px-1">
                  <h2 className="text-[13.5px] font-bold text-[#1F1618]">{month}</h2>
                  <span className="text-[11px] text-[#8C8083] font-mono tabular-nums">
                    合计 ¥{formatCentsYuan(monthSum)} · 共 {items.length} 笔
                  </span>
                </div>
                <div className="bg-white rounded-2xl divide-y divide-[#F4F0EF] overflow-hidden shadow-[0_2px_10px_-6px_rgba(31,22,24,0.06)]">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-[#FFF0F3] text-[#E11D48] text-xs font-extrabold flex items-center justify-center shrink-0">
                          ¥
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[#1F1618] truncate">
                            {item.fromNickname} 提现 ¥{formatCentsYuan(item.sourceWithdrawCents)}
                          </p>
                          <p className="text-[11px] text-[#9A8F92] mt-0.5 tabular-nums">
                            {item.tier === 'DIRECT' ? '直推' : '间推'} {item.ratePct}% 分成 ·{' '}
                            {formatDateTime(item.createdAt)}
                          </p>
                        </div>
                      </div>
                      <p className="text-[15px] font-extrabold font-mono tabular-nums text-[#E11D48] shrink-0">
                        +{formatCentsYuan(item.commissionCents)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>
    </div>
  );
};
