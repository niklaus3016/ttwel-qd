import React, { useState } from 'react';
import { Check, RefreshCw, UserRound, X } from 'lucide-react';
import { APP_ICON_520, MY_WECHAT_PROFILE } from '../utils/assets';
import { isNativeAndroid } from '../utils/nativeBridge';
import {
  performWeChatLogin,
  performWebPreviewLogin,
  type WeChatLoginUser,
} from '../utils/wechatAuth';

export type AuthMode = 'wechat' | 'guest';

interface LoginPageProps {
  onLoginSuccess: (mode: AuthMode, user?: WeChatLoginUser) => void;
  inviteCode?: string;
}

/** Crisp native-style WeChat dual speech-bubble mark */
const WeChatLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M9.4 3.5C5.08 3.5 1.6 6.45 1.6 10.1c0 2.08 1.13 3.93 2.9 5.14l-.73 2.2 2.55-1.27c.94.29 1.98.45 3.08.45.28 0 .56-.01.83-.04a5.5 5.5 0 0 1-.28-1.73c0-3.32 3.12-6.01 6.97-6.01.35 0 .69.03 1.03.07C17.28 5.8 13.71 3.5 9.4 3.5Zm-2.58 5.1a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Zm5.16 0a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z" />
    <path d="M16.92 9.85c-3.36 0-6.08 2.27-6.08 5.07 0 2.8 2.72 5.07 6.08 5.07.72 0 1.42-.11 2.07-.31l2.06 1.03-.58-1.78c1.43-.96 2.35-2.4 2.35-4.01 0-2.8-2.72-5.07-5.9-5.07Zm-2.06 4.18a.92.92 0 1 1 0-1.84.92.92 0 0 1 0 1.84Zm4.12 0a.92.92 0 1 1 0-1.84.92.92 0 0 1 0 1.84Z" />
  </svg>
);

/** Reusable Authentic Native WeChat SDK Authorization Bottom Sheet */
const WeChatAuthSheet: React.FC<{
  authorizing: boolean;
  errorMsg?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}> = ({ authorizing, errorMsg, onConfirm, onClose }) => (
  <div
    className="fixed inset-0 z-50 lg:absolute lg:inset-0 bg-[#1F1618]/50 backdrop-blur-[2px] flex items-end justify-center"
    onClick={() => {
      if (!authorizing) onClose();
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label="微信授权登录"
      onClick={(e) => e.stopPropagation()}
      className="w-full rounded-t-[26px] bg-white px-5 pt-5 pb-[max(28px,calc(env(safe-area-inset-bottom)+20px))] shadow-[0_-18px_48px_-12px_rgba(31,22,24,0.3)] animate-sheet-up"
    >
      {/* App Identity Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md overflow-hidden ring-1 ring-black/5 shrink-0">
            <img
              src={APP_ICON_520}
              alt="天天520"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.35]"
            />
          </div>
          <span className="text-[13px] font-bold text-[#1F1618]">天天520</span>
          <span className="text-[12px] text-[#8E7A7E]">申请使用</span>
        </div>
        <button
          type="button"
          disabled={authorizing}
          onClick={onClose}
          aria-label="关闭微信授权"
          className="w-7 h-7 rounded-full hover:bg-[#F5F1F2] text-[#8E7A7E] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <h3 className="mt-3 text-[16.5px] font-extrabold text-[#1F1618]">
        你的微信昵称、头像及零钱提现能力
      </h3>

      {/* WeChat Account Preview Row */}
      <div className="mt-4 py-3 px-3.5 rounded-[16px] bg-[#F7F8FA] border border-[#ECEEF2] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full overflow-hidden ring-2 ring-white shadow-sm shrink-0">
            <img
              src={MY_WECHAT_PROFILE.avatarUrl}
              alt={MY_WECHAT_PROFILE.nickname}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-[#1F1618] truncate">
              {MY_WECHAT_PROFILE.nickname}
            </p>
            <p className="text-[11px] text-[#8C8F96] mt-0.5">微信个人信息</p>
          </div>
        </div>
        <span className="w-5 h-5 rounded-full bg-[#07C160] text-white flex items-center justify-center shrink-0">
          <Check className="w-3 h-3" strokeWidth={3} />
        </span>
      </div>

      {/* Error hint (e.g. WeChat not installed / user cancelled / backend error) */}
      {errorMsg && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-[#FFF1F2] border border-[#FFD9DE] px-3 py-2 text-[12px] leading-relaxed text-[#D41D48] text-center"
        >
          {errorMsg}
        </p>
      )}

      {/* Allow / Deny Buttons */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={authorizing}
          onClick={onClose}
          className="h-[44px] rounded-xl bg-[#F2F3F5] hover:bg-[#E8EAEE] text-[#4E5969] text-[14.5px] font-bold transition-colors cursor-pointer"
        >
          拒绝
        </button>
        <button
          type="button"
          disabled={authorizing}
          onClick={onConfirm}
          className="h-[44px] rounded-xl bg-[#07C160] hover:bg-[#06AD56] text-white text-[14.5px] font-bold flex items-center justify-center gap-1.5 shadow-[0_6px_16px_-6px_rgba(7,193,96,0.5)] active:scale-[0.98] transition-all cursor-pointer"
        >
          {authorizing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              授权中...
            </>
          ) : (
            '允许'
          )}
        </button>
      </div>
    </div>
  </div>
);

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, inviteCode }) => {
  const [agreed, setAgreed] = useState(false);
  const [shakeAgree, setShakeAgree] = useState(false);
  const [pendingAction, setPendingAction] = useState<AuthMode | null>(null);
  const [showAgreementPrompt, setShowAgreementPrompt] = useState(false);
  const [showWeChatAuthSheet, setShowWeChatAuthSheet] = useState(false);
  const [authorizing, setAuthorizing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [policyDoc, setPolicyDoc] = useState<'terms' | 'privacy' | null>(null);

  const triggerShake = () => {
    setShakeAgree(false);
    window.requestAnimationFrame(() => setShakeAgree(true));
    window.setTimeout(() => setShakeAgree(false), 380);
  };

  const startNativeWeChatLogin = async () => {
    if (authorizing) return;
    setAuthorizing(true);
    setAuthError(null);
    try {
      // Android 原生端：直接拉起微信客户端授权 -> 后端用 code 换 token 与用户信息
      const user = await performWeChatLogin(inviteCode);
      setAuthorizing(false);
      onLoginSuccess('wechat', user);
    } catch (err) {
      setAuthorizing(false);
      setAuthError(err instanceof Error ? err.message : '微信登录失败，请重试');
    }
  };

  const proceedAuth = (mode: AuthMode) => {
    if (mode === 'wechat') {
      setAuthError(null);
      if (isNativeAndroid()) {
        // 原生端直接拉起微信，不再展示模拟授权弹窗
        void startNativeWeChatLogin();
      } else {
        // Web 预览无微信客户端：展示模拟授权面板
        setShowWeChatAuthSheet(true);
      }
    } else {
      onLoginSuccess('guest');
    }
  };

  const handleSelectMode = (mode: AuthMode) => {
    if (!agreed) {
      setPendingAction(mode);
      setShowAgreementPrompt(true);
      triggerShake();
      return;
    }
    proceedAuth(mode);
  };

  const handleConfirmWeChatAuth = async () => {
    if (authorizing) return;
    if (isNativeAndroid()) {
      await startNativeWeChatLogin();
      return;
    }
    setAuthorizing(true);
    setAuthError(null);
    try {
      // Web 预览无微信客户端：向后端 mock 登录换取 token；后端不可用时回退演示登录
      const user = await performWebPreviewLogin(inviteCode);
      setAuthorizing(false);
      setShowWeChatAuthSheet(false);
      onLoginSuccess('wechat', user ?? undefined);
    } catch (err) {
      setAuthorizing(false);
      setAuthError(err instanceof Error ? err.message : '微信登录失败，请重试');
    }
  };

  return (
    <div className="min-h-screen lg:min-h-full lg:h-full rp-splash-canvas relative overflow-hidden flex flex-col justify-between px-6 pt-14 pb-[max(34px,calc(env(safe-area-inset-bottom)+24px))] select-none">
      {/* Delicate Concentric Rose-Gold Orbit Rings (Seamless continuation of Splash) */}
      <svg
        viewBox="0 0 390 640"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-75"
      >
        <defs>
          <linearGradient id="loginOrbitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.13" />
            <stop offset="100%" stopColor="#E11D48" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <circle cx="195" cy="215" r="102" fill="none" stroke="url(#loginOrbitGrad)" strokeWidth="1" />
        <circle
          cx="195"
          cy="215"
          r="152"
          fill="none"
          stroke="url(#loginOrbitGrad)"
          strokeWidth="0.9"
          strokeDasharray="3 5"
        />
        <circle
          cx="195"
          cy="215"
          r="212"
          fill="none"
          stroke="url(#loginOrbitGrad)"
          strokeWidth="0.7"
          opacity="0.65"
        />
      </svg>

      {/* Upper Brand Hero Stage */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center pt-4 pb-6 rp-splash-enter">
        <div className="relative flex items-center justify-center">
          {/* Soft Breathing Rose-Gold Aura */}
          <div
            aria-hidden="true"
            className="rp-splash-halo absolute -inset-5 rounded-full bg-[radial-gradient(circle,rgba(255,86,120,0.28)_0%,rgba(255,196,120,0.16)_48%,transparent_72%)] blur-md"
          />
          {/* Frosted Pearl & Champagne Outer Bezel */}
          <div className="relative p-[4px] rounded-[29px] bg-gradient-to-br from-white via-[#FFF7F8] to-[#FFE7D9] ring-1 ring-white/95 shadow-[0_22px_46px_-14px_rgba(225,29,72,0.34),0_8px_18px_-6px_rgba(245,158,11,0.18)]">
            <div className="relative w-[84px] h-[84px] rounded-[25px] overflow-hidden brand-icon-sheen ring-1 ring-[#FF3B5C]/12">
              <img
                src={APP_ICON_520}
                alt="天天520"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.35]"
              />
            </div>
          </div>
        </div>

        <h1 className="mt-5 text-[31px] font-black tracking-[0.06em] leading-[1.15] py-0.5 brand-unified-wordmark">
          天天520
        </h1>

        <div className="mt-2 flex items-center justify-center gap-2.5">
          <span
            aria-hidden="true"
            className="w-5 h-[1px] bg-gradient-to-r from-transparent to-[#E29DA9]"
          />
          <p className="text-[12.5px] font-medium tracking-[0.26em] text-[#9A727A] pl-[0.26em]">
            天天能赚钱
          </p>
          <span
            aria-hidden="true"
            className="w-5 h-[1px] bg-gradient-to-l from-transparent to-[#E29DA9]"
          />
        </div>

        {/* Quiet Unboxed Editorial Value Strip (Zero Pill Clutter) */}
        <div className="mt-6 flex items-center justify-center gap-2 text-[11.5px] text-[#8E6F74] font-medium whitespace-nowrap">
          <span>每日领 5.20 元</span>
          <span aria-hidden="true" className="text-[#DDBCC3]">
            ·
          </span>
          <span>好友互助加速</span>
          <span aria-hidden="true" className="text-[#DDBCC3]">
            ·
          </span>
          <span>微信零钱秒到</span>
        </div>
      </div>

      {/* Lower Ergonomic Thumb-Zone Login Stage */}
      <div className="relative z-10 w-full space-y-3">
        <div className="w-full max-w-[276px] mx-auto space-y-3">
          {/* Primary CTA: WeChat One-Tap SDK Login */}
          <button
            type="button"
            disabled={authorizing}
            onClick={() => handleSelectMode('wechat')}
            className="rp-wechat-btn w-full h-[50px] rounded-full text-white text-[15.5px] font-bold tracking-[0.04em] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-80"
          >
            {authorizing ? (
              <>
                <RefreshCw className="w-[19px] h-[19px] shrink-0 animate-spin" />
                <span>正在拉起微信...</span>
              </>
            ) : (
              <>
                <WeChatLogoIcon className="w-[21px] h-[21px] shrink-0" />
                <span>微信一键登录</span>
              </>
            )}
          </button>

          {authError && !showWeChatAuthSheet && (
            <p
              role="alert"
              className="rounded-xl bg-[#FFF1F2] border border-[#FFD9DE] px-3 py-2 text-[12px] leading-relaxed text-[#D41D48] text-center"
            >
              {authError}
            </p>
          )}

          {/* Secondary CTA: Guest Preview Mode */}
          <button
            type="button"
            onClick={() => handleSelectMode('guest')}
            className="rp-guest-btn w-full h-[46px] rounded-full text-[#6E3921] text-[14px] font-bold tracking-[0.03em] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <UserRound className="w-[16px] h-[16px] text-[#B66A78] shrink-0" strokeWidth={2.2} />
            <span>游客模式先逛逛</span>
          </button>
        </div>

        {/* WeChat Benefit Subtle Note */}
        <p className="text-center text-[11px] text-[#A2848A] pt-0.5">
          微信登录可同步红包进度与好友榜
        </p>

        {/* Mandatory Agreement Checkbox Row (Mathematically Center-Aligned) */}
        <div
          className={`pt-2 flex items-center justify-center ${shakeAgree ? 'rp-shake-x' : ''}`}
        >
          <div className="inline-flex items-center justify-center gap-2 whitespace-nowrap">
            <button
              type="button"
              role="checkbox"
              aria-checked={agreed}
              aria-label="同意用户协议与隐私政策"
              onClick={() => setAgreed((v) => !v)}
              className="relative w-[16px] h-[16px] shrink-0 flex items-center justify-center cursor-pointer before:content-[''] before:absolute before:-inset-2.5"
            >
              <span
                className={`w-[16px] h-[16px] rounded-full flex items-center justify-center transition-all ${
                  agreed
                    ? 'bg-gradient-to-br from-[#FF4669] to-[#E11D48] border border-[#E11D48] text-white shadow-[0_2px_6px_rgba(225,29,72,0.34)]'
                    : 'bg-white/90 border-[1.5px] border-[#D8BCC3]'
                }`}
              >
                {agreed && <Check className="w-2.5 h-2.5" strokeWidth={3.2} />}
              </span>
            </button>
            <p className="text-[11px] leading-none text-[#8E757A]">
              我已阅读并同意
              <button
                type="button"
                onClick={() => setPolicyDoc('terms')}
                className="text-[#C82349] font-semibold hover:underline mx-0.5 cursor-pointer"
              >
                《用户协议》
              </button>
              和
              <button
                type="button"
                onClick={() => setPolicyDoc('privacy')}
                className="text-[#C82349] font-semibold hover:underline ml-0.5 cursor-pointer"
              >
                《隐私政策》
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Flagship Sculpted Rose-Pearl Agreement Quick-Confirm Dialog */}
      {showAgreementPrompt && (
        <div
          className="fixed inset-0 z-50 lg:absolute lg:inset-0 bg-[#1F1618]/50 backdrop-blur-[4px] flex items-center justify-center p-6"
          onClick={() => setShowAgreementPrompt(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="服务协议及隐私保护指引"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[306px] rounded-[28px] bg-gradient-to-b from-[#FFF9FA] via-white to-[#FFFCFD] border border-[#FBE3E8] ring-1 ring-white/95 px-6 pt-7 pb-5 shadow-[0_28px_64px_-16px_rgba(31,22,24,0.38),0_4px_14px_-4px_rgba(225,29,72,0.1)] text-center overflow-hidden animate-sheet-up"
          >
            {/* Soft Top Silk Rose-Champagne Atmospheric Wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_85%_75%_at_50%_0%,rgba(255,212,223,0.48)_0%,rgba(255,238,224,0.22)_54%,transparent_84%)]"
            />

            {/* Bespoke 3D Jewel Shield Medallion */}
            <div className="relative mx-auto w-[56px] h-[56px] flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -inset-2 rounded-full bg-[radial-gradient(circle,rgba(244,63,94,0.22)_0%,rgba(251,146,60,0.1)_52%,transparent_74%)] blur-[4px]"
              />
              <div className="relative w-[54px] h-[54px] p-[3px] rounded-[19px] bg-gradient-to-br from-white via-[#FFF7F8] to-[#FFE8DE] ring-1 ring-[#FFD9E3] shadow-[0_12px_24px_-8px_rgba(225,29,72,0.34),inset_0_1px_1px_rgba(255,255,255,0.95)] flex items-center justify-center">
                <div className="w-full h-full rounded-[16px] bg-gradient-to-br from-[#FF4772] via-[#E82352] to-[#FB6843] shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.42)] flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-[26px] h-[26px] drop-shadow-[0_2px_4px_rgba(136,19,55,0.28)]"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="shieldPearlFill" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FFFFFF" />
                        <stop offset="100%" stopColor="#FFE9EE" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M12 2.4 4.8 5.25v5.65c0 4.65 3.02 8.9 7.2 10.6 4.18-1.7 7.2-5.95 7.2-10.6V5.25L12 2.4Z"
                      fill="url(#shieldPearlFill)"
                    />
                    <path
                      d="M9.15 11.95 11.1 13.9l4.05-4.25"
                      fill="none"
                      stroke="#E11D48"
                      strokeWidth="2.35"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <h2 className="relative mt-4 text-[17px] font-extrabold text-[#1F1618] tracking-[0.02em]">
              服务协议及隐私保护
            </h2>

            <p className="relative mt-2 text-[12.5px] leading-[1.65] text-[#78656A]">
              为保障您的账号与红包收益安全
              <br />
              请先阅读并同意以下条款
            </p>

            {/* Refined Tappable Legal Terms Inset Bar */}
            <div className="relative mt-3.5 rounded-[14px] bg-[#FFF6F8] border border-[#FCE4EA] px-3 py-2.5 flex items-center justify-center gap-2.5 text-[12.5px]">
              <button
                type="button"
                onClick={() => {
                  setShowAgreementPrompt(false);
                  setPolicyDoc('terms');
                }}
                className="text-[#D41D48] hover:text-[#B5143A] font-semibold transition-colors cursor-pointer"
              >
                《用户协议》
              </button>
              <span aria-hidden="true" className="w-[3px] h-[3px] rounded-full bg-[#E5B8C3]" />
              <button
                type="button"
                onClick={() => {
                  setShowAgreementPrompt(false);
                  setPolicyDoc('privacy');
                }}
                className="text-[#D41D48] hover:text-[#B5143A] font-semibold transition-colors cursor-pointer"
              >
                《隐私政策》
              </button>
            </div>

            {/* Silky Tactile Actions */}
            <div className="relative mt-5 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAgreed(true);
                  setShowAgreementPrompt(false);
                  const next = pendingAction;
                  setPendingAction(null);
                  if (next) proceedAuth(next);
                }}
                className="w-full h-[44px] rounded-full bg-gradient-to-r from-[#FF3366] via-[#F02A58] to-[#FF6745] text-white text-[14px] font-bold tracking-[0.04em] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.42),0_10px_22px_-8px_rgba(225,29,72,0.52)] active:scale-[0.98] transition-all cursor-pointer"
              >
                同意并继续
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAgreementPrompt(false);
                  setPendingAction(null);
                }}
                className="w-full h-[36px] rounded-full text-[12.5px] font-medium text-[#9B8489] hover:text-[#5B474C] hover:bg-[#FAF2F4] transition-colors cursor-pointer"
              >
                暂不同意
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Authentic Native WeChat SDK Authorization Bottom Sheet */}
      {showWeChatAuthSheet && (
        <WeChatAuthSheet
          authorizing={authorizing}
          errorMsg={authError}
          onConfirm={() => void handleConfirmWeChatAuth()}
          onClose={() => {
            if (authorizing) return;
            setShowWeChatAuthSheet(false);
            setAuthError(null);
          }}
        />
      )}

      {/* User Agreement / Privacy Policy Reader Modal */}
      {policyDoc && (
        <div
          className="fixed inset-0 z-50 lg:absolute lg:inset-0 bg-[#1F1618]/50 backdrop-blur-[2px] flex items-end justify-center"
          onClick={() => setPolicyDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={policyDoc === 'terms' ? '用户协议' : '隐私政策'}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[72%] rounded-t-[26px] bg-white flex flex-col overflow-hidden shadow-[0_-18px_48px_-12px_rgba(31,22,24,0.3)] animate-sheet-up"
          >
            <div className="px-5 py-4 border-b border-[#F3EBED] flex items-center justify-between">
              <h3 className="text-[15.5px] font-extrabold text-[#1F1618]">
                {policyDoc === 'terms' ? '天天520 用户协议' : '天天520 隐私政策'}
              </h3>
              <button
                type="button"
                onClick={() => setPolicyDoc(null)}
                aria-label="关闭"
                className="w-7 h-7 rounded-full hover:bg-[#F5F1F2] text-[#8E7A7E] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto soft-scroll px-5 py-4 space-y-3 text-[12.5px] leading-relaxed text-[#5E4B4F]">
              {policyDoc === 'terms' ? (
                <>
                  <p>
                    欢迎使用「天天520」。在使用本服务前，请您仔细阅读并充分理解本协议内容。
                  </p>
                  <p>
                    1. 账号登录：您可通过微信授权登录同步每日任务进度、好友助力关系与零钱提现能力；也可选择游客模式先行体验，游客模式下数据仅保存在当前设备。
                  </p>
                  <p>
                    2. 活动规则：每日完成指定任务并满足条件后可申请提现 5.20 元，每日进度于服务器时间 00:00 重置。禁止使用脚本、多开等作弊方式刷取奖励。
                  </p>
                  <p>
                    3. 好友互助：每位用户每天最多可为同一位好友助力 10 次，好友排行依据累计领取红包次数实时排序。
                  </p>
                </>
              ) : (
                <>
                  <p>
                    我们高度重视您的个人信息与隐私安全，仅在为您提供服务所必需的范围内收集和使用信息。
                  </p>
                  <p>
                    1. 微信登录信息：当您主动授权微信登录时，我们将获取您的微信公开昵称、头像及唯一标识，用于展示好友排行及提现打款校验。
                  </p>
                  <p>
                    2. 游客模式说明：选择游客模式时，我们不会获取您的微信个人信息，仅在本地保留浏览与体验记录。
                  </p>
                  <p>
                    3. 信息保护：您的提现记录与账号数据均采用加密传输，您可以随时在「我的」页面退出登录或撤回授权。
                  </p>
                </>
              )}
            </div>
            <div className="px-5 pt-3 pb-[max(24px,calc(env(safe-area-inset-bottom)+16px))] border-t border-[#F3EBED]">
              <button
                type="button"
                onClick={() => {
                  setAgreed(true);
                  setPolicyDoc(null);
                }}
                className="w-full h-[42px] rounded-full rp-task-cta text-white text-[14px] font-bold cursor-pointer"
              >
                我已阅读并同意
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/** Modal triggered whenever a Guest taps any interactive feature in the app */
export const GuestWeChatLoginModal: React.FC<{
  onWeChatLoginSuccess: (user?: WeChatLoginUser) => void;
  onBackToLogin: () => void;
  onClose: () => void;
  inviteCode?: string;
}> = ({ onWeChatLoginSuccess, onBackToLogin, onClose, inviteCode }) => {
  const [step, setStep] = useState<'prompt' | 'wechatSheet'>('prompt');
  const [authorizing, setAuthorizing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleConfirmWeChat = async () => {
    if (authorizing) return;
    setAuthorizing(true);
    setAuthError(null);
    try {
      if (isNativeAndroid()) {
        const user = await performWeChatLogin(inviteCode);
        setAuthorizing(false);
        onWeChatLoginSuccess(user);
      } else {
        const user = await performWebPreviewLogin(inviteCode);
        setAuthorizing(false);
        onWeChatLoginSuccess(user ?? undefined);
      }
    } catch (err) {
      setAuthorizing(false);
      setAuthError(err instanceof Error ? err.message : '微信登录失败，请重试');
    }
  };

  const handleClickWeChatButton = () => {
    if (isNativeAndroid()) {
      // 原生端直接拉起微信，不再展示模拟授权面板
      void handleConfirmWeChat();
    } else {
      setStep('wechatSheet');
    }
  };

  if (step === 'wechatSheet') {
    return (
      <WeChatAuthSheet
        authorizing={authorizing}
        errorMsg={authError}
        onConfirm={() => void handleConfirmWeChat()}
        onClose={() => {
          if (authorizing) return;
          setAuthError(null);
          setStep('prompt');
        }}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 lg:absolute lg:inset-0 bg-[#1F1618]/52 backdrop-blur-[3px] flex items-center justify-center p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="请先微信登录"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[316px] rounded-[26px] bg-gradient-to-b from-[#FFF9FA] to-white border border-white px-6 pt-6 pb-5 shadow-[0_24px_60px_-14px_rgba(31,22,24,0.36)] text-center animate-sheet-up"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full hover:bg-[#F5EEF0] text-[#9A8589] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Mini Brand Emblem */}
        <div className="mx-auto w-[58px] h-[58px] p-[3px] rounded-[19px] bg-gradient-to-br from-white via-[#FFF7F8] to-[#FFE7D9] ring-1 ring-[#FFE0E6] shadow-[0_12px_26px_-10px_rgba(225,29,72,0.34)]">
          <div className="w-full h-full rounded-[16px] overflow-hidden">
            <img
              src={APP_ICON_520}
              alt="天天520"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.35]"
            />
          </div>
        </div>

        <h2 className="mt-4 text-[17px] font-extrabold text-[#1F1618] tracking-tight">
          请先使用微信登录
        </h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-[#7E6B70]">
          游客模式下仅支持浏览页面，微信一键登录后即可开启每日领 5.20 元红包与好友互助。
        </p>

        {authError && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-[#FFF1F2] border border-[#FFD9DE] px-3 py-2 text-[12px] leading-relaxed text-[#D41D48] text-center"
          >
            {authError}
          </p>
        )}

        <button
          type="button"
          disabled={authorizing}
          onClick={handleClickWeChatButton}
          className="mt-5 rp-wechat-btn w-full h-[46px] rounded-full text-white text-[14.5px] font-bold tracking-[0.03em] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-80"
        >
          {authorizing ? (
            <>
              <RefreshCw className="w-[17px] h-[17px] shrink-0 animate-spin" />
              <span>正在拉起微信...</span>
            </>
          ) : (
            <>
              <WeChatLogoIcon className="w-[19px] h-[19px] shrink-0" />
              <span>微信一键登录</span>
            </>
          )}
        </button>

        <div className="mt-3 flex items-center justify-center gap-4 text-[12px] text-[#947E83]">
          <button
            type="button"
            onClick={onClose}
            className="py-1 px-2 hover:text-[#4E3C40] transition-colors cursor-pointer"
          >
            继续逛逛
          </button>
          <span aria-hidden="true" className="text-[#E2D3D6]">
            |
          </span>
          <button
            type="button"
            onClick={onBackToLogin}
            className="py-1 px-2 hover:text-[#C82349] transition-colors cursor-pointer"
          >
            返回登录页
          </button>
        </div>
      </div>
    </div>
  );
};
