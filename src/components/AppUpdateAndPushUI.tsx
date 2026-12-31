import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  Bell,
  BellOff,
  CheckCircle2,
  ChevronRight,
  Copy,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';
import type { AppUpdateInfo, JPushMessagePayload } from '../types/prd';
import { APP_ICON_520 } from '../utils/assets';
import {
  startAppUpdateDownload,
  type ApkDownloadProgressEvent,
  type NativeAppVersion,
} from '../utils/nativeBridge';

interface AppUpdateModalProps {
  currentVersion: NativeAppVersion;
  update: AppUpdateInfo;
  onDismiss: () => void;
  onCompleted: (msg: string) => void;
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  currentVersion,
  update,
  onDismiss,
  onCompleted,
}) => {
  const [downloadState, setDownloadState] = useState<ApkDownloadProgressEvent | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const isBusy =
    downloadState?.status === 'downloading' || downloadState?.status === 'installing';
  const isCompleted = downloadState?.status === 'completed';

  const handleStartUpdate = async () => {
    if (isBusy) return;
    cleanupRef.current?.();
    const cancel = await startAppUpdateDownload(
      {
        downloadUrl: update.downloadUrl,
        versionName: update.latestVersionName,
        channel: update.channel,
        sha256: update.sha256,
      },
      (event) => {
        setDownloadState(event);
        if (event.status === 'completed') {
          onCompleted(event.message || `已准备好新版本 v${update.latestVersionName}`);
        }
      }
    );
    cleanupRef.current = cancel;
  };

  return (
    <div
      className="fixed inset-0 z-[70] lg:absolute lg:inset-0 bg-[#1C1417]/60 backdrop-blur-[3px] flex items-center justify-center p-5"
      onClick={() => {
        if (!update.forceUpdate && !isBusy) onDismiss();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={update.title || '发现新版本'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[332px] rounded-[26px] overflow-hidden bg-white shadow-[0_26px_64px_-16px_rgba(28,20,23,0.42)] animate-sheet-up"
      >
        {/* Sculpted Rose-Obsidian Top Header */}
        <div className="relative bg-gradient-to-br from-[#2B1820] via-[#1F1419] to-[#3A1A25] px-5 pt-5 pb-4 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-8 w-36 h-36 rounded-full bg-[radial-gradient(circle,rgba(255,59,92,0.34)_0%,rgba(249,200,107,0.12)_52%,transparent_72%)]"
          />
          {!update.forceUpdate && !isBusy && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="暂不更新"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-12 h-12 rounded-[14px] overflow-hidden ring-2 ring-white/25 shadow-[0_10px_24px_-8px_rgba(255,59,92,0.5)] shrink-0">
              <img
                src={APP_ICON_520}
                alt="天天520"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.35]"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-[17px] font-black tracking-tight text-white leading-tight truncate">
                {update.title || '发现新版本'}
              </h3>
              <div className="mt-1 flex items-center gap-1.5 text-[11.5px] font-mono tabular-nums text-[#E5C9CE]">
                <span>v{currentVersion.versionName}</span>
                <span aria-hidden="true">→</span>
                <span className="font-bold text-[#FCE09B]">v{update.latestVersionName}</span>
                {update.fileSizeText && (
                  <>
                    <span aria-hidden="true" className="text-white/30">
                      ·
                    </span>
                    <span>{update.fileSizeText}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-[#D7BFC4]">
            <span>
              {update.channel === 'HOT_BUNDLE' ? '轻量资源包热更新' : '官方签名 Android 安装包'}
            </span>
            {update.forceUpdate && (
              <span className="inline-flex items-center gap-1 font-bold text-[#FCA5A5]">
                <ShieldAlert className="w-3.5 h-3.5" />
                重要版本需升级
              </span>
            )}
          </div>
        </div>

        {/* Release Notes & Live Progress */}
        <div className="px-5 pt-4 pb-5">
          <p className="text-[12px] font-extrabold text-[#1C1417]">更新内容</p>
          <ul className="mt-2.5 space-y-2 max-h-[156px] overflow-y-auto soft-scroll pr-1">
            {update.releaseNotes.map((note, idx) => (
              <li
                key={`${idx}_${note}`}
                className="flex items-start gap-2 text-[12.5px] leading-[1.55] text-[#4C3E42]"
              >
                <span className="font-mono text-[11px] font-bold text-[#E11D48] mt-[1px] shrink-0">
                  {idx + 1}.
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ul>

          {/* Progress Bar Area */}
          {downloadState && (
            <div className="mt-4 pt-3.5 border-t border-[#F2EAEB]">
              <div className="flex items-center justify-between text-[11.5px] mb-1.5">
                <span
                  className={
                    downloadState.status === 'failed'
                      ? 'text-[#DC2626] font-semibold'
                      : downloadState.status === 'completed'
                        ? 'text-[#059669] font-semibold'
                        : 'text-[#6A585D] font-medium'
                  }
                >
                  {downloadState.message || '正在处理更新…'}
                </span>
                <span className="font-mono tabular-nums font-bold text-[#1C1417]">
                  {downloadState.progress}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#F3EBED] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    downloadState.status === 'failed'
                      ? 'bg-[#EF4444]'
                      : downloadState.status === 'completed'
                        ? 'bg-[#10B981]'
                        : 'bg-gradient-to-r from-[#FF2E54] to-[#FF6A3D]'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, downloadState.progress))}%` }}
                />
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div
            className={`mt-5 grid gap-2.5 ${
              update.forceUpdate && !isCompleted ? 'grid-cols-1' : 'grid-cols-[1fr_1.45fr]'
            }`}
          >
            {(!update.forceUpdate || isCompleted) && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onDismiss}
                className="h-[44px] rounded-full bg-[#F5EFF1] hover:bg-[#ECE4E6] disabled:opacity-50 text-[#5C4C50] text-[13px] font-bold active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                {isCompleted ? '知道了' : '暂不更新'}
              </button>
            )}

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleStartUpdate()}
              className="h-[44px] rounded-full bg-gradient-to-r from-[#FF2E54] to-[#FF6238] disabled:opacity-65 text-white text-[13.5px] font-extrabold shadow-[0_10px_22px_-8px_rgba(255,46,84,0.52)] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              {isBusy ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>正在更新 {downloadState?.progress ?? 0}%</span>
                </>
              ) : isCompleted ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>重新下载</span>
                </>
              ) : (
                <>
                  <ArrowDownToLine className="w-4 h-4" strokeWidth={2.2} />
                  <span>立即升级</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PushBannerToastProps {
  message: JPushMessagePayload;
  onOpen: (msg: JPushMessagePayload) => void;
  onClose: () => void;
}

export const PushBannerToast: React.FC<PushBannerToastProps> = ({
  message,
  onOpen,
  onClose,
}) => {
  return (
    <div className="fixed lg:absolute top-[max(12px,env(safe-area-inset-top))] left-3 right-3 z-[65] pointer-events-none flex justify-center">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(message)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onOpen(message);
        }}
        className="pointer-events-auto w-full max-w-[392px] rounded-[20px] bg-white/95 backdrop-blur-md ring-1 ring-[#EFE3E6] shadow-[0_18px_42px_-12px_rgba(28,20,23,0.28)] px-3.5 py-3 flex items-start gap-3 active:scale-[0.98] transition-transform cursor-pointer animate-sheet-up"
      >
        <div className="w-10 h-10 rounded-[12px] overflow-hidden ring-1 ring-[#FF3B5C]/15 shrink-0 mt-0.5">
          <img
            src={APP_ICON_520}
            alt="天天520"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.35]"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-bold text-[#E11D48] whitespace-nowrap">
                天天520
              </span>
              <span aria-hidden="true" className="text-[#D2C2C6] text-[10px]">
                ·
              </span>
              <span className="text-[10.5px] text-[#9A888D] whitespace-nowrap">刚刚</span>
            </div>
            <button
              type="button"
              aria-label="关闭通知"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="w-6 h-6 -mr-1 -mt-1 rounded-full hover:bg-[#F5EEF0] text-[#9A888D] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[13px] font-extrabold text-[#1C1417] truncate leading-snug mt-0.5">
            {message.title}
          </p>
          <p className="text-[11.5px] text-[#6A5A5E] line-clamp-2 leading-relaxed mt-0.5">
            {message.content}
          </p>
        </div>
      </div>
    </div>
  );
};

interface PushSettingsSheetProps {
  enabled: boolean;
  registrationId: string;
  vendor: string;
  sdkConnected: boolean;
  appVersion: NativeAppVersion;
  onToggleEnable: () => void;
  onOpenSystemSettings: () => void;
  onCopyRegistrationId: () => void;
  onCheckUpdate: () => void;
  onClose: () => void;
}

export const PushSettingsSheet: React.FC<PushSettingsSheetProps> = ({
  enabled,
  registrationId,
  vendor,
  sdkConnected,
  appVersion,
  onToggleEnable,
  onOpenSystemSettings,
  onCopyRegistrationId,
  onCheckUpdate,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-[60] lg:absolute lg:inset-0 bg-[#1C1417]/55 backdrop-blur-[3px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="消息推送与版本设置"
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-[26px] bg-white px-5 pt-3 pb-[max(26px,calc(env(safe-area-inset-bottom)+18px))] shadow-[0_-18px_48px_-12px_rgba(28,20,23,0.34)] animate-sheet-up"
      >
        <div aria-hidden="true" className="w-9 h-1 rounded-full bg-[#E5DCDE] mx-auto mb-3.5" />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-[10px] bg-[#FFF0F3] text-[#E11D48] flex items-center justify-center">
              <Bell className="w-[17px] h-[17px]" strokeWidth={2.1} />
            </span>
            <div>
              <h3 className="text-[15.5px] font-black text-[#1C1417] leading-tight">
                消息推送设置
              </h3>
              <p className="text-[11px] text-[#8E7C81] mt-0.5">
                极光推送通道 · 及时接收助力与到账提醒
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="w-8 h-8 rounded-full bg-[#F5F1F2] hover:bg-[#ECE5E7] text-[#7D6A6F] flex items-center justify-center active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Toggle Row */}
        <div className="mt-4 rounded-2xl bg-[#FAF7F8] border border-[#EFE6E9] divide-y divide-[#EFE6E9]">
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13.5px] font-bold text-[#1C1417]">接收系统推送通知</p>
              <p className="text-[11px] text-[#8A797E] mt-0.5">
                好友助力、提现到账、返金币与每日 00:00 开局提醒
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={onToggleEnable}
              className={`w-[48px] h-[28px] rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                enabled ? 'bg-[#E11D48]' : 'bg-[#D8CDD0]'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                  enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="w-4 h-4 text-[#8E7C81] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-[#8E7C81]">极光 RegistrationID（{vendor}）</p>
                <p className="font-mono tabular-nums text-[12px] font-semibold text-[#1C1417] truncate mt-0.5">
                  {registrationId || '初始化中…'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCopyRegistrationId}
              className="min-h-[32px] px-2.5 rounded-lg bg-white border border-[#E8DDE0] text-[#E11D48] text-[11.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              <Copy className="w-3 h-3" />
              <span>复制</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenSystemSettings}
            className="w-full px-4 py-3 flex items-center justify-between text-[12.5px] text-[#3F3337] hover:bg-[#F4EEF0] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {enabled ? (
                <Bell className="w-4 h-4 text-[#059669]" />
              ) : (
                <BellOff className="w-4 h-4 text-[#9A888D]" />
              )}
              <span>打开手机系统通知权限设置</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#A49398]" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onCheckUpdate();
            }}
            className="w-full px-4 py-3 flex items-center justify-between text-[12.5px] text-[#3F3337] hover:bg-[#F4EEF0] transition-colors cursor-pointer"
          >
            <span>检查新版本（当前 v{appVersion.versionName}）</span>
            <ChevronRight className="w-4 h-4 text-[#A49398]" />
          </button>
        </div>

        <p className="mt-3 text-[11px] text-[#9A888D] text-center">
          {sdkConnected
            ? '极光推送通道已连接，离线与锁屏均可稳定接收提醒'
            : '当前为浏览器预览态；打包 Android 并填入极光 AppKey 后自动启用厂商通道'}
        </p>
      </div>
    </div>
  );
};
