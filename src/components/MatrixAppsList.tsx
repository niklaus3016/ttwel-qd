import React, { useState } from 'react';
import { Check, Download, Zap } from 'lucide-react';
import { type MatrixAppItem } from '../types/prd';
import { MATRIX_ICON_MAP } from '../utils/assets';

interface MatrixAppsListProps {
  apps: MatrixAppItem[];
  onLaunchApp: (app: MatrixAppItem) => void;
  onToggleInstalled: (appId: string) => void;
}

const MatrixIcon: React.FC<{ iconKey: MatrixAppItem['iconKey']; name: string }> = ({
  iconKey,
  name,
}) => {
  const [failed, setFailed] = useState(false);
  const cfg = MATRIX_ICON_MAP[iconKey];

  return (
    <div
      className={`w-9 h-9 rounded-[10px] overflow-hidden shrink-0 shadow-sm bg-gradient-to-br ${cfg.fallbackBg} flex items-center justify-center ring-1 ring-inset ring-black/5`}
    >
      {!failed ? (
        <img
          src={cfg.src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover ${cfg.scaleClass}`}
        />
      ) : (
        <span className="text-white text-sm font-black">{cfg.label}</span>
      )}
    </div>
  );
};

export const MatrixAppsList: React.FC<MatrixAppsListProps> = ({
  apps,
  onLaunchApp,
}) => {
  return (
    <section className="lg-card rounded-[22px] p-3.5">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#1F1618]/[0.055] mb-0.5">
        <div className="min-w-0">
          <h2 className="text-[13.5px] font-bold text-[#1F1618] tracking-[-0.01em] whitespace-nowrap">
            合作应用
          </h2>
          <p className="text-[10.5px] text-[#8A767A] mt-0.5">
            体验可额外加速进度条
          </p>
        </div>
      </div>

      <div className="divide-y divide-[#1F1618]/[0.05]">
        {apps.map((app) => {
          const btnState = app.completedToday
            ? 'done'
            : app.installed
              ? 'launch'
              : 'download';

          return (
            <div
              key={app.appId}
              className={`py-2.5 last:pb-0.5 transition-opacity ${
                app.completedToday ? 'opacity-72' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MatrixIcon iconKey={app.iconKey} name={app.appName} />
                  <h3 className="text-[13px] font-bold text-[#1F1618] truncate">{app.appName}</h3>
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchApp(app)}
                  disabled={btnState === 'done'}
                  className={`h-[26px] px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-all ${
                    btnState === 'done'
                      ? 'bg-[#1F1618]/[0.05] text-[#8C7B7E] cursor-not-allowed'
                      : btnState === 'launch'
                        ? 'bg-gradient-to-r from-[#E11D48] to-[#FB6038] text-white shadow-[0_4px_10px_-4px_rgba(225,29,72,0.4),inset_0_0.5px_0_rgba(255,255,255,0.4)] active:scale-[0.95] cursor-pointer'
                        : 'bg-[#FFF0F3] text-[#C81E45] border border-[#FECDD3] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.92)] hover:bg-[#FFE4EA] active:scale-[0.95] cursor-pointer'
                  }`}
                >
                  {btnState === 'done' && <Check className="w-3 h-3" />}
                  {btnState === 'launch' && <Zap className="w-3 h-3 fill-current" />}
                  {btnState === 'download' && <Download className="w-2.5 h-2.5" />}
                  <span>
                    {btnState === 'done'
                      ? '已领加速'
                      : btnState === 'launch'
                        ? '去加速'
                        : '下载加速'}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
