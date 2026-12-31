import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, FastForward, Timer } from 'lucide-react';
import { formatBpsPercent, type MatrixAppItem } from '../types/prd';
import { MATRIX_ICON_MAP } from '../utils/assets';

interface MatrixBridgeOverlayProps {
  app: MatrixAppItem;
  uid: string;
  onCompleteOnServer: (appId: string) => Promise<void>;
  onReturnToMain: () => void;
}

export const MatrixBridgeOverlay: React.FC<MatrixBridgeOverlayProps> = ({
  app,
  uid,
  onCompleteOnServer,
  onReturnToMain,
}) => {
  const [elapsed, setElapsed] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const cfg = MATRIX_ICON_MAP[app.iconKey];

  useEffect(() => {
    if (completed) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => Math.min(app.durationSec, prev + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [app.durationSec, completed]);

  useEffect(() => {
    if (elapsed >= app.durationSec && !completed && !submitting) {
      let active = true;
      setSubmitting(true);
      void onCompleteOnServer(app.appId)
        .then(() => {
          if (active) setCompleted(true);
        })
        .catch(() => {
          // Non-blocking: allow user to return or retry
        })
        .finally(() => {
          if (active) setSubmitting(false);
        });
      return () => {
        active = false;
      };
    }
  }, [elapsed, app.durationSec, app.appId, completed, submitting, onCompleteOnServer]);

  const bridgeUri = `${app.schemeUrl}?uid=${uid}&token=bt_${app.appId.slice(-4)}&taskId=${app.appId}`;
  const pct = Math.min(100, Math.round((elapsed / app.durationSec) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-[400px] rounded-[28px] overflow-hidden bg-white shadow-2xl flex flex-col max-h-[90vh]">
        {/* Simulated partner app header */}
        <div className={`p-4 text-white bg-gradient-to-r ${cfg.fallbackBg} flex items-center justify-between`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={cfg.src}
              alt={app.appName}
              referrerPolicy="no-referrer"
              className={`w-9 h-9 rounded-xl object-cover ${cfg.scaleClass} shrink-0`}
            />
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">{app.appName}</p>
              <p className="text-[11px] opacity-90 truncate">正在模拟外部矩阵 App 体验态</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onReturnToMain}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-black/20 hover:bg-black/30 whitespace-nowrap shrink-0 cursor-pointer"
          >
            提前返回
          </button>
        </div>

        {/* Floating mini countdown pill (core PRD bridge feature) */}
        <div className="px-4 pt-4">
          <div
            className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold shadow-sm border ${
              completed
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                : 'bg-[#FFF3F5] border-[#FECDD3] text-[#D62447]'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {completed ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <Timer className="w-4 h-4 shrink-0" />
              )}
              {completed
                ? '加速成功！点击返回《天天520》领进度'
                : `正在为天天520加速：${elapsed}/${app.durationSec}秒`}
            </span>
            {!completed && (
              <span className="font-mono tabular-nums shrink-0">
                +{formatBpsPercent(app.rewardProgress)}
              </span>
            )}
          </div>
        </div>

        {/* Mocked partner app body */}
        <div className="p-5 space-y-4 flex-1">
          <div className="rounded-2xl bg-[#F8F5F4] p-4 space-y-2.5">
            <p className="text-xs font-bold text-[#6E5C60]">Intent 透传参数（无感免登录）</p>
            <p className="text-[11px] font-mono break-all text-[#3F3134] bg-white p-2.5 rounded-xl border border-[#ECE4E2]">
              {bridgeUri}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#6E5C60]">
              <span>任务进度</span>
              <span className="font-mono tabular-nums font-bold">{pct}%</span>
            </div>
            <div className="h-3 rounded-full bg-[#EFE7E5] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  completed ? 'bg-[#10B981]' : 'bg-gradient-to-r from-[#FF3B5C] to-[#FF6A3D]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            {!completed ? (
              <button
                type="button"
                onClick={() => setElapsed(app.durationSec)}
                className="w-full min-h-[46px] rounded-2xl bg-[#FAF2F0] hover:bg-[#F2E5E2] text-[#3F3134] text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FastForward className="w-4 h-4" />
                QA 快进：立即完成体验倒计时
              </button>
            ) : (
              <button
                type="button"
                onClick={onReturnToMain}
                className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#FF3B5C] to-[#FF6A3D] text-white text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                返回《天天520》领 +{formatBpsPercent(app.rewardProgress)} 进度
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
