import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  Gift,
  Play,
  ShieldAlert,
  Sparkles,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  formatBpsPercent,
  type BridgePendingBonus,
  type WithdrawChannel,
  type WithdrawRecord,
} from '../types/prd';
import { APP_ICON_520 } from '../utils/assets';

/* 1. Activity Rules BottomSheet */
export const RulesSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]">
    <div className="w-full sm:max-w-[420px] bg-white rounded-t-3xl sm:rounded-3xl p-5 animate-sheet-up max-h-[85vh] overflow-y-auto soft-scroll">
      <div className="w-10 h-1.5 bg-[#E2D6D3] rounded-full mx-auto mb-3 sm:hidden" />
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-extrabold text-[#1F1618]">活动规则说明</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#735F63] hover:bg-[#F5ECEA] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-3.5 text-sm text-[#4A3B3E] leading-relaxed">
        {[
          {
            num: '01',
            title: '进度跨天保留，绝不清零',
            desc: '未满 100.00% 时（例如 84.50%），跨越次日 00:00 后当前进度完整保留，次日继续累积直至凑满 5.20 元。前后端统一采用金币整型进度（0~5200，5200 金币 = 5.20 元 = 100%）计算，杜绝浮点误差。',
          },
          {
            num: '02',
            title: '满 100.00% 提现 5.20 元',
            desc: '严格达到 5200/5200（100.00%）时解锁提现按钮。若当日未点击提现，状态保留至次日仍可领取。',
          },
          {
            num: '03',
            title: '当日提现后锁定至次日 00:00',
            desc: '无论是当日攒满还是跨天补齐后提现，完成领取后今日额度即领满并锁定，次日 00:00（服务器时间校准）准时开启新一轮。',
          },
          {
            num: '04',
            title: '单好友每日最多助力 10 次',
            desc: '同一好友当日最多可为你助力 10 次，互助回助同样受每日 10 次上限保护，次日 00:00 重置次数。',
          },
          {
            num: '05',
            title: '直推 / 间推团队分成规则',
            desc: '你直接邀请的好友属于【直推】，该好友再邀请的好友属于【间推】。团队成员每次提现成功后，上级按比例获得提成奖励（当前示例比例：直推 10%、间推 5%）。',
          },
        ].map((rule) => (
          <div key={rule.num} className="flex gap-3 p-3.5 rounded-2xl bg-[#FFF8F6] border border-[#F3E2DF]">
            <span className="font-mono font-bold text-[#E11D48] text-sm shrink-0 mt-0.5">
              {rule.num}.
            </span>
            <div>
              <h4 className="font-bold text-[#1F1618]">{rule.title}</h4>
              <p className="text-xs text-[#6E5C60] mt-1 leading-relaxed">{rule.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#FF3B5C] to-[#FF6A3D] text-white text-sm font-bold cursor-pointer"
      >
        我知道了
      </button>
    </div>
  </div>
);

/* 2. Withdraw Records Page/Sheet */
export const RecordsSheet: React.FC<{
  records: WithdrawRecord[];
  onClose: () => void;
}> = ({ records, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]">
    <div className="w-full sm:max-w-[420px] bg-white rounded-t-3xl sm:rounded-3xl p-5 animate-sheet-up max-h-[85vh] flex flex-col">
      <div className="w-10 h-1.5 bg-[#E2D6D3] rounded-full mx-auto mb-3 sm:hidden" />
      <div className="flex items-center justify-between mb-4 shrink-0">
        <h3 className="text-lg font-extrabold text-[#1F1618]">提现记录</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#735F63] hover:bg-[#F5ECEA] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="overflow-y-auto soft-scroll divide-y divide-[#F3E9E7] flex-1">
        {records.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#877276]">暂无提现记录</div>
        ) : (
          records.map((rec) => (
            <div key={rec.orderNo} className="py-3.5 first:pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#1F1618]">
                  第 {rec.roundNo} 轮 · {rec.channel === 'WECHAT' ? '微信零钱' : '支付宝'}
                </span>
                <span className="text-base font-black font-mono tabular-nums text-[#E11D48]">
                  +¥{rec.amount}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-1 text-xs text-[#735F63]">
                <span>{rec.accountHint}</span>
                <span className="font-semibold text-[#0F766E]">
                  {rec.status === 'SUCCESS' ? '已到账' : rec.status === 'PROCESSING' ? '处理中' : '失败'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-[#9A8489] font-mono tabular-nums">
                <span>单号 {rec.orderNo}</span>
                <span>{new Date(rec.createdAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-4 w-full min-h-[48px] rounded-2xl bg-[#F6EEEC] text-[#1F1618] text-sm font-bold shrink-0 cursor-pointer"
      >
        返回首页
      </button>
    </div>
  </div>
);

/* 3. Withdraw Apply Modal (with idempotent requestId & 5x tap test) */
export const WithdrawModal: React.FC<{
  requestId: string;
  isSubmitting: boolean;
  onSubmit: (channel: WithdrawChannel, rapidBurst?: boolean) => void;
  onClose: () => void;
}> = ({ requestId, isSubmitting, onSubmit, onClose }) => {
  const [channel, setChannel] = useState<WithdrawChannel>('WECHAT');

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-[400px] bg-white rounded-t-3xl sm:rounded-3xl p-5 animate-sheet-up">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-extrabold text-[#1F1618]">确认领取 5.20 元</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#735F63] hover:bg-[#F5ECEA] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#FFF8E6] to-[#FFEFBA] border border-[#F5C542]/60 p-4 text-center mb-4">
          <p className="text-xs text-[#92400E] font-medium">预计秒到账金额</p>
          <p className="text-4xl font-black font-mono tabular-nums text-[#78350F] mt-1">
            ¥5.20
          </p>
          <p className="text-[11px] font-mono text-[#92400E]/80 mt-1.5 truncate">
            防重 requestId：{requestId.slice(0, 22)}...
          </p>
        </div>

        <p className="text-xs font-bold text-[#6E5C60] mb-2">选择收款方式</p>
        <div className="grid grid-cols-2 gap-2.5 mb-5">
          {[
            { id: 'WECHAT' as const, label: '微信零钱', hint: '尾号 8391' },
            { id: 'ALIPAY' as const, label: '支付宝', hint: '138****5209' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setChannel(opt.id)}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                channel === opt.id
                  ? 'border-[#FF3B5C] bg-[#FFF5F7] ring-1 ring-[#FF3B5C]'
                  : 'border-[#EAE0DD] bg-white hover:bg-[#FAF6F5]'
              }`}
            >
              <div className="flex items-center justify-between">
                <Wallet className={`w-4 h-4 ${channel === opt.id ? 'text-[#E11D48]' : 'text-[#877276]'}`} />
                {channel === opt.id && <CheckCircle2 className="w-4 h-4 text-[#E11D48]" />}
              </div>
              <p className="text-sm font-bold text-[#1F1618] mt-1.5">{opt.label}</p>
              <p className="text-[11px] text-[#877276] font-mono">{opt.hint}</p>
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onSubmit(channel, false)}
            className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#FF3B5C] to-[#FF6A3D] text-white text-base font-extrabold shadow-lg active:scale-[0.98] transition-transform disabled:opacity-70 cursor-pointer"
          >
            {isSubmitting ? '正在提交防重校验...' : '确认提现 5.20 元'}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onSubmit(channel, true)}
            className="w-full min-h-[42px] rounded-xl bg-[#FAF2F0] hover:bg-[#F2E5E2] text-[#6E5C60] text-xs font-semibold cursor-pointer"
          >
            QA 幂等测试：模拟并发连点 5 次（仅生成 1 笔订单）
          </button>
        </div>
      </div>
    </div>
  );
};

/* 4. Withdraw Celebration Modal */
export const WithdrawSuccessModal: React.FC<{
  orderNo: string;
  onClose: () => void;
}> = ({ orderNo, onClose }) => {
  const confetti = [
    { x: '-110px', y: '-120px', color: '#FFE066', delay: '0ms' },
    { x: '-72px', y: '-150px', color: '#FFFFFF', delay: '60ms' },
    { x: '-30px', y: '-135px', color: '#FDE047', delay: '120ms' },
    { x: '28px', y: '-148px', color: '#FFF3B0', delay: '40ms' },
    { x: '76px', y: '-132px', color: '#FFFFFF', delay: '90ms' },
    { x: '115px', y: '-110px', color: '#FFE066', delay: '140ms' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/55 backdrop-blur-[2px]">
      <div className="relative w-full max-w-[360px] rounded-3xl bg-gradient-to-b from-[#FF2E54] via-[#FF4B5C] to-[#FF6D3B] text-white p-6 text-center shadow-2xl animate-sheet-up overflow-visible">
        {/* Compositor-only confetti burst */}
        <div className="pointer-events-none absolute inset-x-0 top-12 flex justify-center" aria-hidden="true">
          {confetti.map((c, i) => (
            <span
              key={i}
              className="animate-float-coin absolute w-2.5 h-4 rounded-sm"
              style={{
                backgroundColor: c.color,
                ['--tx' as string]: c.x,
                ['--ty' as string]: c.y,
                animationDelay: c.delay,
              }}
            />
          ))}
        </div>

        <div className="w-16 h-16 rounded-full bg-[#FFE066] text-[#92400E] flex items-center justify-center mx-auto shadow-lg">
          <Gift className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-black mt-4 tracking-tight">恭喜完成本轮 5.20 提现！</h3>
        <p className="text-4xl font-black font-mono tabular-nums text-[#FFE885] mt-2">
          +¥5.20
        </p>
        <p className="text-xs font-mono text-white/85 mt-1.5">流水号：{orderNo}</p>

        <div className="mt-4 rounded-2xl bg-black/18 p-3.5 text-xs leading-relaxed text-white/95">
          今日额度已领满，本轮任务已结束，<strong>明日 00:00 开启新一轮</strong>。
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[50px] rounded-2xl bg-[#FFE066] text-[#5C2400] text-sm font-black shadow-md active:scale-[0.98] transition-transform cursor-pointer"
        >
          收下喜报
        </button>
      </div>
    </div>
  );
};

/* 5. Clipboard Share Code Auto-Recognition Dialog */
export const ClipboardInviteModal: React.FC<{
  shareCode: string;
  onConfirm: () => void;
  onClose: () => void;
}> = ({ shareCode, onConfirm, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/50 backdrop-blur-[2px]">
    <div className="w-full max-w-[350px] rounded-3xl bg-white p-5 text-center shadow-2xl animate-sheet-up">
      <div className="w-14 h-14 rounded-2xl bg-[#FFF0F2] text-[#E11D48] flex items-center justify-center mx-auto">
        <ClipboardCheck className="w-7 h-7" />
      </div>
      <h3 className="text-lg font-extrabold text-[#1F1618] mt-3">好友邀请你帮 TA 助力</h3>
      <p className="text-xs text-[#6E5C60] mt-1.5 leading-relaxed">
        已识别到剪贴板专属口令，帮好友加速后，你自己也可获得互助额外进度奖励！
      </p>
      <div className="mt-3 py-2 px-3 rounded-xl bg-[#FAF2F0] font-mono text-sm font-bold text-[#E11D48]">
        {shareCode}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[46px] rounded-xl bg-[#F4ECEA] text-[#6E5C60] text-sm font-bold cursor-pointer"
        >
          暂不处理
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-[46px] rounded-xl bg-gradient-to-r from-[#FF3B5C] to-[#FF6A3D] text-white text-sm font-bold cursor-pointer"
        >
          立即帮 TA 加速
        </button>
      </div>
    </div>
  </div>
);

/* 6. Share Poster Modal */
export const PosterModal: React.FC<{
  shareCode: string;
  progress: number;
  onCopy: () => void;
  onSaved: () => void;
  onClose: () => void;
}> = ({ shareCode, progress, onCopy, onSaved, onClose }) => {
  const handleSavePng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 1040;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm festive red-coral gradient background
    const grad = ctx.createLinearGradient(0, 0, 720, 1040);
    grad.addColorStop(0, '#FF2E54');
    grad.addColorStop(0.55, '#FF4B5C');
    grad.addColorStop(1, '#FF6D3B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 1040);

    // Subtle soft highlight circle
    const radial = ctx.createRadialGradient(580, 140, 20, 580, 140, 340);
    radial.addColorStop(0, 'rgba(255, 232, 133, 0.35)');
    radial.addColorStop(1, 'rgba(255, 232, 133, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 720, 1040);

    // Title
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = 'bold 56px "Noto Sans SC", sans-serif';
    ctx.fillText('天天520', 360, 170);

    ctx.fillStyle = '#FFE885';
    ctx.font = 'bold 38px "Noto Sans SC", sans-serif';
    ctx.fillText('帮我点一下，一起领 5.20 元', 360, 255);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '500 28px "Noto Sans SC", sans-serif';
    ctx.fillText(`我当前进度已达 ${formatBpsPercent(progress)}`, 360, 325);

    // White QR card
    ctx.fillStyle = '#FFFFFF';
    const cardX = 150;
    const cardY = 400;
    const cardW = 420;
    const cardH = 440;
    const r = 36;
    ctx.beginPath();
    ctx.moveTo(cardX + r, cardY);
    ctx.arcTo(cardX + cardW, cardY, cardX + cardW, cardY + cardH, r);
    ctx.arcTo(cardX + cardW, cardY + cardH, cardX, cardY + cardH, r);
    ctx.arcTo(cardX, cardY + cardH, cardX, cardY, r);
    ctx.arcTo(cardX, cardY, cardX + cardW, cardY, r);
    ctx.closePath();
    ctx.fill();

    // Deterministic QR matrix preview
    const grid = 7;
    const cell = 34;
    const startX = 360 - (grid * cell) / 2;
    const startY = 455;
    ctx.fillStyle = '#1F1618';
    for (let row = 0; row < grid; row++) {
      for (let col = 0; col < grid; col++) {
        const corner =
          (row < 2 && col < 2) ||
          (row < 2 && col > grid - 3) ||
          (row > grid - 3 && col < 2);
        const hash = ((row * 13 + col * 7 + shareCode.charCodeAt(row % shareCode.length)) % 3) !== 0;
        if (corner || hash) {
          ctx.fillRect(startX + col * cell + 3, startY + row * cell + 3, cell - 6, cell - 6);
        }
      }
    }

    ctx.fillStyle = '#E11D48';
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.fillText(shareCode, 360, 775);

    ctx.fillStyle = '#735F63';
    ctx.font = '500 22px "Noto Sans SC", sans-serif';
    ctx.fillText('复制口令打开《天天520》即可助力', 360, 815);

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '500 24px "Noto Sans SC", sans-serif';
    ctx.fillText('进度跨天保留 · 满 100% 提现 5.20 元', 360, 935);

    const link = document.createElement('a');
    link.download = `tt520_invite_${shareCode.replace(/[^A-Za-z0-9]/g, '')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/55 backdrop-blur-[2px]">
      <div className="w-full max-w-[340px] rounded-3xl overflow-hidden bg-white shadow-2xl animate-sheet-up">
        <div className="bg-gradient-to-br from-[#FF2E54] via-[#FF4B5C] to-[#FF6D3B] p-5 text-white text-center relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/15 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="w-16 h-16 rounded-2xl mx-auto shadow-lg overflow-hidden">
            <img
              src={APP_ICON_520}
              alt="天天520"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.35]"
            />
          </div>
          <h3 className="text-lg font-black mt-3">帮我点一下，一起领 5.20</h3>
          <p className="text-xs text-white/90 mt-1">
            我当前进度已达 <strong className="font-mono">{formatBpsPercent(progress)}</strong>，只差你助力！
          </p>
          <div className="mt-4 bg-white rounded-2xl p-3 text-[#1F1618] inline-flex flex-col items-center shadow-md">
            <div className="grid grid-cols-5 gap-1 p-1.5 bg-[#FFF8F6] rounded-lg">
              {Array.from({ length: 25 }).map((_, i) => (
                <span
                  key={i}
                  className={`w-2.5 h-2.5 rounded-[2px] ${
                    (i * 7 + 3) % 3 === 0 || i < 5 || i === 24 ? 'bg-[#1F1618]' : 'bg-transparent'
                  }`}
                />
              ))}
            </div>
            <span className="mt-2 font-mono text-xs font-bold text-[#E11D48]">{shareCode}</span>
          </div>
        </div>
        <div className="p-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleSavePng}
            className="min-h-[46px] rounded-xl bg-[#FFF0F2] text-[#D62447] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            保存海报
          </button>
          <button
            type="button"
            onClick={onCopy}
            className="min-h-[46px] rounded-xl bg-gradient-to-r from-[#FF3B5C] to-[#FF6A3D] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            复制口令
          </button>
        </div>
      </div>
    </div>
  );
};

/* 7. Rewarded Video Ad Simulation Modal */
export const AdVideoModal: React.FC<{
  secondsLeft: number;
  onForceFail: () => void;
  onFinishNow: () => void;
}> = ({ secondsLeft, onForceFail, onFinishNow }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#120D0E]/90 backdrop-blur-sm">
    <div className="w-full max-w-[350px] rounded-3xl bg-[#1F1718] border border-white/15 p-5 text-white text-center">
      <div className="flex items-center justify-between text-xs text-white/75 mb-4">
        <span className="flex items-center gap-1.5">
          <Play className="w-3.5 h-3.5 text-[#FFE066] fill-current" />
          激励视频广告
        </span>
        <span className="font-mono tabular-nums flex items-center gap-1 text-[#FFE066]">
          <Clock className="w-3.5 h-3.5" />
          {secondsLeft}s 后发放奖励
        </span>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-[#FF3B5C]/25 to-[#FF6A3D]/25 border border-white/10 py-10 px-4">
        <Sparkles className="w-10 h-10 text-[#FFE066] mx-auto" />
        <p className="text-base font-bold mt-3">观看完整视频，进度大幅加速</p>
        <p className="text-xs text-white/70 mt-1">
          模拟广告聚合回调 onRewardVerify → 服务端入账
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onForceFail}
          className="min-h-[42px] rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white/90 flex items-center justify-center gap-1 cursor-pointer"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
          模拟失败回滚
        </button>
        <button
          type="button"
          onClick={onFinishNow}
          className="min-h-[42px] rounded-xl bg-[#FFE066] text-[#5C2400] text-xs font-extrabold cursor-pointer"
        >
          跳过并校验入账
        </button>
      </div>
    </div>
  </div>
);

/* 8. Matrix Cross-App Return Energy Injection Popup */
export const BridgeEnergyModal: React.FC<{
  bonus: BridgePendingBonus;
  onClose: () => void;
}> = ({ bonus, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/55 backdrop-blur-[2px]">
    <div className="w-full max-w-[350px] rounded-3xl bg-white p-6 text-center shadow-2xl animate-sheet-up">
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#FF3B5C] to-[#FF6A3D] text-white flex items-center justify-center mx-auto shadow-lg">
        <Zap className="w-8 h-8 fill-current" />
      </div>
      <p className="text-xs font-semibold text-[#E11D48] mt-3">外部能量注入成功</p>
      <h3 className="text-lg font-extrabold text-[#1F1618] mt-1">
        完成【{bonus.appName}】体验
      </h3>
      <p className="text-4xl font-black font-mono tabular-nums text-[#E11D48] mt-3">
        +{formatBpsPercent(bonus.addedProgress)}
      </p>
      <p className="text-xs text-[#735F63] mt-1.5">
        主包 onResume 已自动静默刷新并安全入账，无重复发放
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#FF3B5C] to-[#FF6A3D] text-white text-sm font-bold cursor-pointer"
      >
        太棒了，继续冲刺
      </button>
    </div>
  </div>
);
