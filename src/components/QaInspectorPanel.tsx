import React, { useState } from 'react';
import {
  ArrowDownToLine,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  ToggleLeft,
  ToggleRight,
  Users,
  X,
} from 'lucide-react';
import {
  formatBpsPercent,
  resolveProgressFull,
  type ApiTrafficLog,
  type HomeStateResponse,
} from '../types/prd';

interface QaInspectorPanelProps {
  home: HomeStateResponse | null;
  timeOffsetMs: number;
  deviceTamperDays: number;
  apiLogs: ApiTrafficLog[];
  onSetProgress: (bps: number) => void;
  onCompleteMallTask: () => void;
  onSimulateInviteQualified: () => void;
  onCompleteAllTasks: () => void;
  onAdvanceMidnight: () => void;
  onToggleClockTamper: () => void;
  onSimulateIncomingHelp: () => void;
  onFillIncomingLimit: () => void;
  onResetAll: () => void;
  appVersionLabel?: string;
  jpushRegistrationId?: string;
  onSimulateUpdate?: (force: boolean) => void;
  onSimulateJPush?: (preset: 'assist' | 'commission' | 'coins') => void;
  onCloseMobile?: () => void;
}

export const QaInspectorPanel: React.FC<QaInspectorPanelProps> = ({
  home,
  timeOffsetMs,
  deviceTamperDays,
  apiLogs = [],
  onSetProgress,
  onCompleteMallTask,
  onSimulateInviteQualified,
  onCompleteAllTasks,
  onAdvanceMidnight,
  onToggleClockTamper,
  onSimulateIncomingHelp,
  onFillIncomingLimit,
  onResetAll,
  appVersionLabel,
  jpushRegistrationId,
  onSimulateUpdate,
  onSimulateJPush,
  onCloseMobile,
}) => {
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const activeLog = apiLogs.find((l) => l.id === selectedLogId) || apiLogs[0] || null;
  const progressFull = resolveProgressFull(home?.progressFull);
  const nearFullProgress = progressFull - 1;

  return (
    <aside className="bg-white rounded-3xl border border-[#ECE0DD] shadow-[0_12px_36px_-22px_rgba(31,22,24,0.18)] p-5 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#1F1618] tracking-tight flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#E11D48]" />
            《天天520》核心验收控制台
          </h2>
          <p className="text-xs text-[#7A686C] mt-1">
            聚焦验证主链路：三关必做门禁、每日 00:00 全量重置、金币整型进度精度、防篡改倒计时与加速助力。
          </p>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="关闭验收台"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#735F63] hover:bg-[#F5ECEA] lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Live Single Source of Truth Readout */}
      {home && (
        <div className="grid grid-cols-3 gap-3 py-3.5 border-y border-[#F1E7E4]">
          <div>
            <p className="text-[11px] text-[#877276]">taskStatus</p>
            <p className="text-sm font-bold font-mono text-[#E11D48] mt-0.5 truncate">
              {home.taskStatus}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#877276]">整型进度 (金币)</p>
            <p className="text-sm font-bold font-mono tabular-nums text-[#1F1618] mt-0.5">
              {home.progress}/{progressFull} ({formatBpsPercent(home.progress, progressFull)})
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#877276]">服务器日期 / 轮次</p>
            <p className="text-sm font-bold font-mono tabular-nums text-[#1F1618] mt-0.5">
              {home.serverDateKey} · R{home.roundNo}
            </p>
          </div>
        </div>
      )}

      {/* Focused Mode B Acceptance Controls */}
      <div className="space-y-4">
        {/* 1. Precision boundary presets */}
        <div>
          <p className="text-sm font-bold text-[#1F1618]">
            1. 金币进度边界预设（{progressFull} = 100%）
          </p>
          <p className="text-xs text-[#7A686C] mb-2">
            验证 {nearFullProgress} ({formatBpsPercent(nearFullProgress, progressFull)}) 严禁提现，严格{' '}
            {progressFull} 解锁
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              { label: '0% (0)', bps: 0 },
              { label: '65.00%', bps: Math.round(progressFull * 0.65) },
              { label: '84.50% (默认)', bps: Math.round(progressFull * 0.845) },
              {
                label: `${formatBpsPercent(nearFullProgress, progressFull)} (${nearFullProgress} 边界)`,
                bps: nearFullProgress,
              },
              { label: '100.00% (任务三完成)', bps: progressFull },
            ].map((preset) => (
              <button
                key={preset.bps}
                type="button"
                onClick={() => onSetProgress(preset.bps)}
                className={`px-3 min-h-[36px] rounded-xl text-xs font-semibold font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                  home?.progress === preset.bps
                    ? 'bg-[#FFF0F2] border-[#FF3B5C] text-[#D62447]'
                    : 'bg-[#FAF6F5] border-[#EAE0DD] text-[#4A3B3E] hover:border-[#D5C3BF]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onCompleteMallTask}
              className="px-3 min-h-[36px] rounded-xl text-xs font-bold bg-[#FAF2F0] hover:bg-[#F2E5E2] text-[#1F1618] cursor-pointer"
            >
              完成任务一（闲逛30s）
            </button>
            <button
              type="button"
              onClick={onSimulateInviteQualified}
              className="px-3 min-h-[36px] rounded-xl text-xs font-bold bg-[#FAF2F0] hover:bg-[#F2E5E2] text-[#1F1618] cursor-pointer"
            >
              完成任务二（有效新客）
            </button>
            <button
              type="button"
              onClick={onCompleteAllTasks}
              className="px-3 min-h-[36px] rounded-xl text-xs font-extrabold bg-[#ECFDF5] border border-[#6EE7B7] text-[#047857] hover:bg-[#D1FAE5] cursor-pointer"
            >
              一键 3/3 解锁 ¥5.20 提现
            </button>
          </div>
        </div>

        {/* 2. Time & Tamper Defense */}
        <div className="grid sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onAdvanceMidnight}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#FAF2F0] hover:bg-[#F2E5E2] text-[#1F1618] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 text-[#E11D48] shrink-0" />
            <span className="whitespace-nowrap">模拟服务器跨天 00:00</span>
          </button>

          <button
            type="button"
            onClick={onToggleClockTamper}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border cursor-pointer ${
              deviceTamperDays > 0
                ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                : 'bg-[#FAF2F0] border-transparent text-[#1F1618] hover:bg-[#F2E5E2]'
            }`}
          >
            {deviceTamperDays > 0 ? (
              <ToggleRight className="w-4 h-4 text-[#D97706] shrink-0" />
            ) : (
              <ToggleLeft className="w-4 h-4 text-[#877276] shrink-0" />
            )}
            <span className="whitespace-nowrap">
              {deviceTamperDays > 0 ? '系统时间已调快 +1天 (防绕过中)' : '模拟手机时间调快 +1天'}
            </span>
          </button>
        </div>

        <div className="flex items-start gap-2 text-xs text-[#6E5C60] bg-[#FAF7F6] rounded-xl p-3 border border-[#EFE6E3]">
          <Clock className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            客户端基准公式：<span className="font-mono text-[#1F1618]">serverNow = elapsedRealtime + timeOffset</span>
            <span className="block font-mono text-[11px] text-[#877276] mt-0.5">
              timeOffset = {Math.round(timeOffsetMs)} ms · 本地篡改偏移 = +{deviceTamperDays}d（倒计时不受影响）
            </span>
          </div>
        </div>

        {/* 3. Friend help 10-cap & Reset */}
        <div className="grid sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onSimulateIncomingHelp}
            className="min-h-[44px] px-3 rounded-xl bg-[#FFF0F2] hover:bg-[#FFE3E8] text-[#D62447] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">好友为我助力</span>
          </button>

          <button
            type="button"
            onClick={onFillIncomingLimit}
            className="min-h-[44px] px-3 rounded-xl bg-[#FAF2F0] hover:bg-[#F2E5E2] text-[#4A3B3E] text-xs font-bold flex items-center justify-center cursor-pointer"
          >
            <span className="whitespace-nowrap">设为 9/10 测上限</span>
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="min-h-[44px] px-3 rounded-xl bg-white border border-[#E6DAD7] hover:bg-[#FAF6F5] text-[#6E5C60] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">重置数据</span>
          </button>
        </div>

        {/* 4. B-Mode Auto-Update & JPush Preview Triggers */}
        {(onSimulateUpdate || onSimulateJPush) && (
          <div className="pt-3 border-t border-[#F1E7E4] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#1F1618]">
                2. B版版本更新 & 极光推送联调
              </p>
              {appVersionLabel && (
                <span className="text-[11px] font-mono tabular-nums text-[#877276] whitespace-nowrap">
                  {appVersionLabel}
                </span>
              )}
            </div>

            {onSimulateUpdate && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSimulateUpdate(false)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#FAF2F0] hover:bg-[#F2E5E2] text-[#1F1618] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                  <span className="whitespace-nowrap">测试推荐更新</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateUpdate(true)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#FFF0F2] hover:bg-[#FFE3E8] text-[#D62447] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">测试强制更新</span>
                </button>
              </div>
            )}

            {onSimulateJPush && (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onSimulateJPush('assist')}
                  className="min-h-[38px] px-2.5 rounded-xl bg-[#FAF6F5] border border-[#EAE0DD] hover:border-[#D5C3BF] text-[#3F3134] text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                  <span className="whitespace-nowrap">助力推送</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateJPush('commission')}
                  className="min-h-[38px] px-2.5 rounded-xl bg-[#FAF6F5] border border-[#EAE0DD] hover:border-[#D5C3BF] text-[#3F3134] text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  <span className="whitespace-nowrap">分成推送</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateJPush('coins')}
                  className="min-h-[38px] px-2.5 rounded-xl bg-[#FAF6F5] border border-[#EAE0DD] hover:border-[#D5C3BF] text-[#3F3134] text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                  <span className="whitespace-nowrap">金币推送</span>
                </button>
              </div>
            )}

            {jpushRegistrationId && (
              <p className="text-[11px] font-mono text-[#877276] truncate">
                JPush RID: {jpushRegistrationId}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Live API Contract Inspector */}
      <div className="pt-2 border-t border-[#F1E7E4]">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-sm font-bold text-[#1F1618] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
            接口契约与签名 Header 日志
          </h3>
          <span className="text-[11px] font-mono text-[#877276]">最近 {apiLogs.length} 条</span>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-2 soft-scroll">
          {apiLogs.slice(0, 6).map((log) => (
            <button
              key={log.id}
              type="button"
              onClick={() => setSelectedLogId(log.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono whitespace-nowrap shrink-0 border cursor-pointer ${
                activeLog?.id === log.id
                  ? 'bg-[#1F1618] text-white border-[#1F1618]'
                  : 'bg-[#FAF6F5] text-[#4A3B3E] border-[#EAE0DD]'
              }`}
            >
              {log.method} {log.path.replace('/api/v1', '')} · {log.status}
            </button>
          ))}
        </div>

        {activeLog ? (
          <div className="rounded-2xl bg-[#FAF6F5] border border-[#ECE0DD] p-3 space-y-2 text-[11px] font-mono">
            <div className="flex items-center justify-between text-[#6E5C60]">
              <span className="font-bold text-[#1F1618]">
                {activeLog.method} {activeLog.path}
              </span>
              <span className="text-[#0F766E]">{activeLog.status} · {activeLog.durationMs}ms</span>
            </div>
            <div className="text-[#6E5C60] space-y-0.5 border-t border-[#EAE0DD] pt-2">
              {Object.entries(activeLog.headers).map(([k, v]) => (
                <div key={k} className="flex gap-2 truncate">
                  <span className="text-[#9A8489] shrink-0">{k}:</span>
                  <span className="text-[#3F3134] truncate">{v}</span>
                </div>
              ))}
            </div>
            <pre className="max-h-36 overflow-auto soft-scroll bg-white p-2.5 rounded-xl border border-[#EAE0DD] text-[10px] leading-relaxed text-[#2C2426]">
              {JSON.stringify(activeLog.responseBody, null, 2)}
            </pre>
          </div>
        ) : (
          <p className="text-xs text-[#877276] py-3">操作左侧应用后将实时显示 API 报文。</p>
        )}
      </div>

      {/* Focused Mode B Acceptance Checklist */}
      <div className="pt-2 border-t border-[#F1E7E4] space-y-1.5 text-xs text-[#594A4D]">
        <p className="font-bold text-[#1F1618] mb-2">6 项核心业务验收清单</p>
        {[
          `${nearFullProgress}（${formatBpsPercent(nearFullProgress, progressFull)}）禁提现，仅 ${progressFull} 解锁`,
          'IN_PROGRESS 跨天 00:00 保留进度',
          '提现后当日锁定，次日 00:00 重置新一轮',
          '单好友每日助力 10 次上限精确拦截',
          '系统时间调快后倒计时不提前归零',
          '提现连点 5 次共用 requestId 仅生成 1 单',
        ].map((item) => (
          <div key={item} className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" />
            <span>{item}</span>
          </div>
        ))}
      </div>
    </aside>
  );
};
