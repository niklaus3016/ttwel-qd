import React, { useState } from 'react';
import { RefreshCw, ShieldCheck, UserPlus, X } from 'lucide-react';
import { APP_ICON_520 } from '../utils/assets';
import { prdApi } from '../utils/api';

interface InviteBindGateProps {
  mode: 'gate' | 'prompt';
  officialInviterUid: string;
  onBound: (result: { inviterUid: string; inviterNickname?: string }) => void;
  onSkip?: () => void;
  onClose?: () => void;
}

export const InviteBindGate: React.FC<InviteBindGateProps> = ({
  mode,
  officialInviterUid,
  onBound,
  onSkip,
  onClose,
}) => {
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (target?: string) => {
    if (submitting) return;
    const code = (target ?? value).trim();
    const isOfficial = !!officialInviterUid && code === officialInviterUid;
    if (!isOfficial && !/^[1-9]\d{5}$/.test(code)) {
      setError('请输入正确的 6 位邀请人 ID');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { status, data } = await prdApi.bindInviter({ inviterUid: code });
      if (status >= 400 || !data || data.success === false || data.rejectMsg) {
        setError(data?.rejectMsg || '绑定失败，请检查邀请人 ID 是否正确');
        return;
      }
      onBound({
        inviterUid: data.inviterUid || code,
        inviterNickname: data.inviterNickname,
      });
    } catch {
      setError('网络异常，绑定失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOfficialInvite = () => {
    if (!officialInviterUid) return;
    setValue(officialInviterUid);
    void submit(officialInviterUid);
  };

  const form = (
    <div className="w-full">
      <div className="rounded-[20px] bg-white border border-[#F7E3E7] px-4 py-4 shadow-[0_12px_30px_-18px_rgba(225,29,72,0.35)]">
        <label className="block text-left text-[11.5px] font-semibold text-[#8E6F74] mb-2">
          邀请人 ID
        </label>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          value={value}
          onChange={(e) => {
            setValue(e.target.value.replace(/\D/g, '').slice(0, 6));
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submit();
          }}
          placeholder="请输入 6 位邀请人 ID"
          className="w-full h-[50px] rounded-[14px] bg-[#FFF7F8] border border-[#F3DCE1] px-4 text-center font-mono text-[22px] font-black tracking-[0.18em] text-[#1F1618] placeholder:text-[13px] placeholder:font-sans placeholder:font-medium placeholder:tracking-normal placeholder:text-[#B99A9F] outline-none focus:border-[#E11D48] focus:bg-white transition-colors"
        />
        {error && (
          <p
            role="alert"
            className="mt-2.5 rounded-xl bg-[#FFF1F2] border border-[#FFD9DE] px-3 py-2 text-[12px] leading-relaxed text-[#D41D48] text-left"
          >
            {error}
          </p>
        )}
        <button
          type="button"
          disabled={submitting || !value.trim()}
          onClick={() => void submit()}
          className="mt-3.5 w-full h-[46px] rounded-full bg-gradient-to-r from-[#FF3366] via-[#F02A58] to-[#FF6745] text-white text-[14.5px] font-bold tracking-[0.03em] inline-flex items-center justify-center gap-2 shadow-[0_10px_22px_-8px_rgba(225,29,72,0.5)] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              正在绑定...
            </>
          ) : (
            '确认绑定'
          )}
        </button>
        {officialInviterUid && (
          <button
            type="button"
            disabled={submitting}
            onClick={handleOfficialInvite}
            className="mt-3 w-full h-[38px] rounded-full text-[12px] font-semibold text-[#B14A63] hover:text-[#8F2742] hover:bg-[#FFF3F6] transition-colors cursor-pointer disabled:opacity-50"
          >
            没有邀请人？使用官方邀请 ID {officialInviterUid}
          </button>
        )}
      </div>
      <p className="mt-3 text-center text-[11px] leading-relaxed text-[#A2848A]">
        填写后将永久绑定邀请关系，后续购物返利与团队分成将归属于邀请人
      </p>
    </div>
  );

  if (mode === 'prompt') {
    return (
      <div
        className="fixed inset-0 z-[80] lg:absolute lg:inset-0 bg-[#1F1618]/55 backdrop-blur-[3px] flex items-center justify-center p-5"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="请填写邀请人 ID"
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[330px] rounded-[28px] bg-gradient-to-b from-[#FFF9FA] to-white border border-white px-5 pt-6 pb-5 shadow-[0_24px_60px_-14px_rgba(31,22,24,0.36)] animate-sheet-up"
        >
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full hover:bg-[#F5EEF0] text-[#9A8589] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="mx-auto w-[52px] h-[52px] rounded-[17px] bg-gradient-to-br from-[#FF4772] via-[#E82352] to-[#FB6843] flex items-center justify-center shadow-[0_12px_24px_-8px_rgba(225,29,72,0.42)]">
            <UserPlus className="w-6 h-6 text-white" />
          </div>
          <h2 className="mt-3.5 text-center text-[17px] font-extrabold text-[#1F1618] tracking-tight">
            请填写邀请人 ID
          </h2>
          <p className="mt-1.5 mb-4 text-center text-[12px] leading-relaxed text-[#7E6B70]">
            填写邀请人 ID 后即可解锁任务、广告、逛商城与提现功能
          </p>
          {form}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full h-[36px] rounded-full text-[12.5px] font-medium text-[#9B8489] hover:text-[#5B474C] hover:bg-[#FAF2F4] transition-colors cursor-pointer"
            >
              继续浏览
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:min-h-full lg:h-full relative overflow-hidden flex flex-col justify-between bg-gradient-to-b from-[#FFF1F3] via-[#FFF8F7] to-[#FFE9EC] px-6 pt-[max(44px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      <svg
        viewBox="0 0 390 640"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-70"
      >
        <circle cx="195" cy="230" r="110" fill="none" stroke="#F4A6B5" strokeWidth="1" />
        <circle
          cx="195"
          cy="230"
          r="165"
          fill="none"
          stroke="#F4C1C9"
          strokeWidth="0.9"
          strokeDasharray="3 5"
        />
        <circle cx="195" cy="230" r="225" fill="none" stroke="#F7D6DB" strokeWidth="0.7" />
      </svg>

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center">
        <div className="w-[64px] h-[64px] rounded-[21px] overflow-hidden ring-1 ring-white shadow-[0_16px_32px_-12px_rgba(225,29,72,0.34)]">
          <img
            src={APP_ICON_520}
            alt="天天520"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.35]"
          />
        </div>
        <h1 className="mt-4 text-[24px] font-black text-[#1F1618] tracking-tight">
          填写邀请人 ID
        </h1>
        <p className="mt-2 max-w-[280px] text-[12.5px] leading-relaxed text-[#806B70]">
          这是你首次微信登录，请填写邀请你的好友 ID 完成绑定，即可开启每日领 5.20 元红包。
        </p>
        <div className="mt-5 w-full max-w-[320px]">{form}</div>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] text-[#9A8488]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#C07A89]" />
          <span>邀请关系绑定后永久有效</span>
        </div>
        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="h-[36px] px-5 rounded-full text-[12px] font-medium text-[#8E7A7E] hover:text-[#5B474C] hover:bg-white/70 transition-colors cursor-pointer"
          >
            暂时跳过
          </button>
        )}
      </div>
    </div>
  );
};
