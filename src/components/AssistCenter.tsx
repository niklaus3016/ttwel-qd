import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Plus, Users, Volume2 } from 'lucide-react';
import {
  formatBpsPercent,
  resolveProgressFull,
  type AssistFeedItem,
  type AssistSlot,
  type AssistedPartner,
} from '../types/prd';
import { WeChatAvatar } from './WeChatAvatar';

interface AssistCenterProps {
  dailyMaxPerFriend: number;
  dailyMaxTotal: number;
  todayHelpedCount: number;
  todayTotalCount: number;
  slots: AssistSlot[];
  feed: AssistFeedItem[];
  partners: AssistedPartner[];
  progressFull?: number;
  onInviteAction: (channel: 'wechat' | 'poster' | 'copy') => void;
  onOpenFriendsDrawer: () => void;
}

interface MergedAssistSlot extends AssistSlot {
  count: number;
}

const MAX_COLLAPSED_AVATARS = 10;

/** Highlight trailing +X.XX% boost value inside live feed copy */
function renderHighlightedFeed(text: string): React.ReactNode {
  const match = text.match(/^(.*?)(\+\d+(?:\.\d+)?%)(.*)$/);
  if (!match) return text;
  return (
    <>
      <span>{match[1]}</span>
      <strong className="font-bold tabular-nums text-[#D81B45]">{match[2]}</strong>
      <span>{match[3]}</span>
    </>
  );
}

export const AssistCenter: React.FC<AssistCenterProps> = ({
  dailyMaxPerFriend,
  dailyMaxTotal,
  todayHelpedCount,
  todayTotalCount,
  slots,
  feed,
  partners,
  progressFull,
  onInviteAction,
  onOpenFriendsDrawer,
}) => {
  const fullProgress = resolveProgressFull(progressFull);
  const [activeTab, setActiveTab] = useState<'mine' | 'helped'>('mine');
  const [feedIdx, setFeedIdx] = useState(0);
  const [showAllIncoming, setShowAllIncoming] = useState(false);
  const [showAllHelped, setShowAllHelped] = useState(false);

  // Smooth auto-rotating live assist ticker
  useEffect(() => {
    if (feed.length <= 1) return;
    const id = window.setInterval(() => {
      setFeedIdx((prev) => (prev + 1) % feed.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [feed.length]);

  // Left tab: deduplicate today's incoming helpers by helperUid (1 friend = 1 avatar)
  const mergedIncomingSlots = useMemo<MergedAssistSlot[]>(() => {
    const map = new Map<string, MergedAssistSlot>();
    for (const slot of slots) {
      const existing = map.get(slot.helperUid);
      if (existing) {
        existing.addedProgress += slot.addedProgress;
        existing.count += 1;
        if (slot.timestamp > existing.timestamp) {
          existing.timestamp = slot.timestamp;
        }
      } else {
        map.set(slot.helperUid, { ...slot, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);
  }, [slots]);

  // Right tab: strictly friends I helped TODAY (symmetric mirror of left tab)
  const todayHelpedPartners = useMemo(() => {
    return partners
      .filter((p) => p.todayHelpedByMe > 0)
      .sort((a, b) => b.todayHelpedByMe - a.todayHelpedByMe || b.partnerProgress - a.partnerProgress);
  }, [partners]);

  const todayHelpedTotalCount = useMemo(
    () => todayHelpedPartners.reduce((sum, p) => sum + p.todayHelpedByMe, 0),
    [todayHelpedPartners]
  );

  const visibleIncoming =
    showAllIncoming || mergedIncomingSlots.length <= MAX_COLLAPSED_AVATARS
      ? mergedIncomingSlots
      : mergedIncomingSlots.slice(0, MAX_COLLAPSED_AVATARS);

  const visibleHelped =
    showAllHelped || todayHelpedPartners.length <= MAX_COLLAPSED_AVATARS
      ? todayHelpedPartners
      : todayHelpedPartners.slice(0, MAX_COLLAPSED_AVATARS);

  const currentFeedItem = feed[feedIdx % Math.max(1, feed.length)];
  const currentFeedText = (() => {
    if (!currentFeedItem) return '今日暂无好友助力动态，喊好友一起加速吧';
    const text = currentFeedItem.text;
    const match = text.match(/^(.*?)(\+\d+(?:\.\d+)?%)(.*)$/);
    if (!match || !text.includes('帮你助力')) return text;
    const matchedSlot =
      slots.find((s) => s.timestamp === currentFeedItem.timestamp) ||
      slots.find((s) => text.includes(`[${s.nickname}]`));
    if (!matchedSlot) return text;
    return `${match[1]}+${formatBpsPercent(matchedSlot.addedProgress, fullProgress)}${match[3]}`;
  })();

  return (
    <section
      id="assist-center"
      className="relative rounded-[22px] bg-white border border-[#FCE5EB] ring-1 ring-white/95 shadow-[0_14px_34px_-18px_rgba(190,24,60,0.16),0_4px_12px_-6px_rgba(31,22,24,0.05)] overflow-hidden"
    >
      {/* Luminous Silk Rose-Champagne S-Curve Wave Tab Ribbon */}
      <div className="relative h-[44px] w-full overflow-hidden bg-gradient-to-b from-[#FFF4F6] via-[#FDE8EE] to-[#FADCE5]">
        <svg
          viewBox="0 0 390 44"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
          style={{
            transform: activeTab === 'helped' ? 'scaleX(-1)' : undefined,
          }}
        >
          <path
            d="M 0,1.5 L 170,1.5 C 193,1.5 197,41.5 220,41.5 L 390,41.5"
            fill="none"
            stroke="rgba(190, 24, 60, 0.055)"
            strokeWidth="3"
          />
          <path
            d="M 0,44 L 0,1.5 L 170,1.5 C 193,1.5 197,41.5 220,41.5 L 390,41.5 L 390,44 Z"
            fill="#FFFFFF"
          />
          <path
            d="M 0,1.5 L 170,1.5 C 193,1.5 197,41.5 220,41.5 L 390,41.5"
            fill="none"
            stroke="rgba(255, 255, 255, 0.96)"
            strokeWidth="1.2"
          />
        </svg>

        <div
          role="tablist"
          aria-label="今日互助视图切换"
          className="relative z-10 grid grid-cols-2 h-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mine'}
            onClick={() => setActiveTab('mine')}
            className="relative h-full flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
          >
            <span
              className={`leading-none tracking-[0.01em] ${
                activeTab === 'mine'
                  ? 'text-[14px] font-extrabold text-[#2A181C]'
                  : 'text-[13px] font-semibold text-[#7A6167] hover:text-[#453136]'
              }`}
            >
              好友助力
            </span>
            <span
              className={`min-w-[18px] h-[16px] px-1.5 rounded-full text-[10px] leading-none tabular-nums inline-flex items-center justify-center ${
                activeTab === 'mine'
                  ? 'bg-gradient-to-r from-[#FFE6EE] to-[#FFEEE6] text-[#D81B45] font-bold border border-[#FFD1DF]'
                  : 'bg-white/85 text-[#8A7177] font-semibold border border-white'
              }`}
            >
              {mergedIncomingSlots.length}
            </span>
            {activeTab === 'mine' && (
              <span
                aria-hidden="true"
                className="absolute bottom-[5px] left-1/2 -translate-x-1/2 w-[20px] h-[3px] rounded-full bg-gradient-to-r from-[#FF3B64] to-[#FA623D] shadow-[0_2px_6px_rgba(244,63,94,0.38)]"
              />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'helped'}
            onClick={() => setActiveTab('helped')}
            className="relative h-full flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
          >
            <span
              className={`leading-none tracking-[0.01em] ${
                activeTab === 'helped'
                  ? 'text-[14px] font-extrabold text-[#2A181C]'
                  : 'text-[13px] font-semibold text-[#7A6167] hover:text-[#453136]'
              }`}
            >
              我协助的
            </span>
            <span
              className={`min-w-[18px] h-[16px] px-1.5 rounded-full text-[10px] leading-none tabular-nums inline-flex items-center justify-center ${
                activeTab === 'helped'
                  ? 'bg-gradient-to-r from-[#FFE6EE] to-[#FFEEE6] text-[#D81B45] font-bold border border-[#FFD1DF]'
                  : 'bg-white/85 text-[#8A7177] font-semibold border border-white'
              }`}
            >
              {todayHelpedPartners.length}
            </span>
            {activeTab === 'helped' && (
              <span
                aria-hidden="true"
                className="absolute bottom-[5px] left-1/2 -translate-x-1/2 w-[20px] h-[3px] rounded-full bg-gradient-to-r from-[#FF3B64] to-[#FA623D] shadow-[0_2px_6px_rgba(244,63,94,0.38)]"
              />
            )}
          </button>
        </div>
      </div>

      {/* Seamless Pure-White Sculpted Card Body */}
      <div className="bg-gradient-to-b from-white via-white to-[#FFFCFD] px-3.5 pt-3 pb-3.5 -mt-[1px]">
        {activeTab === 'mine' ? (
          <div className="space-y-3">
            {/* Refined Summary Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#FAF0F2]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-[6px] h-[6px] rounded-full bg-gradient-to-br from-[#FF466E] to-[#FB7142] shadow-[0_0_6px_rgba(244,63,94,0.45)] shrink-0"
                />
                <span className="text-[11.5px] text-[#5C474C] font-medium whitespace-nowrap">
                  今日已获
                  <strong className="tabular-nums text-[13px] text-[#D81B45] mx-1 font-extrabold">
                    {todayTotalCount}
                  </strong>
                  次助力
                  {mergedIncomingSlots.length > 0 && (
                    <span className="text-[#967F84] font-normal ml-1">
                      · {mergedIncomingSlots.length}位好友
                    </span>
                  )}
                </span>
              </div>
              <span className="text-[10.5px] text-[#9A8388] whitespace-nowrap shrink-0 tabular-nums">
                限 <strong className="font-semibold text-[#4B363B]">{dailyMaxPerFriend}</strong>{' '}
                次/人/天
              </span>
            </div>

            {visibleIncoming.length === 0 ? (
              <div className="py-4 px-3 rounded-[16px] bg-gradient-to-b from-[#FFF9FA] to-[#FFF4F6]/80 border border-[#FDE2E8]/90 flex flex-col items-center text-center">
                <svg
                  viewBox="0 0 40 40"
                  className="w-9 h-9 mb-1.5"
                  aria-hidden="true"
                >
                  <circle cx="20" cy="20" r="19" fill="#FFEAF0" />
                  <path
                    d="M20 27.2C20 27.2 12.2 22.3 12.2 16.9C12.2 14.3 14.2 12.5 16.5 12.5C18.1 12.5 19.3 13.4 20 14.6C20.7 13.4 21.9 12.5 23.5 12.5C25.8 12.5 27.8 14.3 27.8 16.9C27.8 22.3 20 27.2 20 27.2Z"
                    fill="url(#emptyHeartGrad)"
                  />
                  <defs>
                    <linearGradient id="emptyHeartGrad" x1="12" y1="12" x2="28" y2="27" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FF5478" />
                      <stop offset="1" stopColor="#F96846" />
                    </linearGradient>
                  </defs>
                </svg>
                <p className="text-[12px] font-medium text-[#5E4B4F]">
                  今天暂无好友为你助力，快去喊他们来加速吧
                </p>
                <button
                  type="button"
                  onClick={() => onInviteAction('poster')}
                  className="mt-2.5 h-[28px] px-4 rounded-full rp-task-cta text-white text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  去喊好友助力
                </button>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-5 gap-y-3 gap-x-1.5 pt-0.5">
                  {visibleIncoming.map((slot) => (
                    <div
                      key={slot.helperUid}
                      className="flex flex-col items-center"
                    >
                      <div className="relative">
                        <div className="p-[2px] rounded-full bg-gradient-to-br from-[#FFD4DF] via-white to-[#FFE5D2] shadow-[0_6px_14px_-6px_rgba(225,29,72,0.24)]">
                          <WeChatAvatar
                            uid={slot.helperUid}
                            nickname={slot.nickname}
                            avatarText={slot.avatarText}
                            avatarColor={slot.avatarColor}
                            src={slot.avatarUrl}
                            className="w-[40px] h-[40px] ring-[1.5px] ring-white"
                            title={`${slot.nickname} 今日累计帮你助力 +${formatBpsPercent(slot.addedProgress, fullProgress)}`}
                          />
                        </div>
                        {slot.count > 1 && (
                          <span className="absolute -top-0.5 -right-1 min-w-[18px] h-[15px] px-1 rounded-full bg-gradient-to-br from-[#FF3D68] to-[#D81B45] text-white text-[9px] font-extrabold leading-none flex items-center justify-center ring-[1.8px] ring-white shadow-[0_3px_8px_-2px_rgba(225,29,72,0.48)] tabular-nums">
                            ×{slot.count}
                          </span>
                        )}
                      </div>
                      <span className="text-[10.5px] font-semibold text-[#3A272C] mt-1.5 truncate max-w-[58px] leading-tight">
                        {slot.nickname}
                      </span>
                      <span className="mt-1 px-1.5 py-[1.5px] rounded-full bg-[#FFF2F5] border border-[#FFE1E8] text-[9.5px] tabular-nums font-bold text-[#DF1D48] leading-none">
                        +{formatBpsPercent(slot.addedProgress, fullProgress)}
                      </span>
                    </div>
                  ))}

                  {/* Graceful Invite Action Slot when fewer than 5 helpers */}
                  {visibleIncoming.length < 5 && (
                    <button
                      type="button"
                      onClick={() => onInviteAction('poster')}
                      className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
                    >
                      <span className="w-[44px] h-[44px] rounded-full bg-[#FFF7F9] border-[1.5px] border-dashed border-[#F7B8C8] group-hover:border-[#EE3E68] group-hover:bg-[#FFF0F4] text-[#DF4E70] flex items-center justify-center transition-colors">
                        <Plus className="w-4 h-4" strokeWidth={2.4} />
                      </span>
                      <span className="text-[10.5px] font-semibold text-[#8A6D74] group-hover:text-[#D81B45] mt-1.5 leading-tight transition-colors">
                        邀好友
                      </span>
                      <span className="mt-1 text-[9.5px] font-medium text-[#B89BA2] leading-none">
                        可加速
                      </span>
                    </button>
                  )}
                </div>

                {mergedIncomingSlots.length > MAX_COLLAPSED_AVATARS && (
                  <button
                    type="button"
                    onClick={() => setShowAllIncoming((v) => !v)}
                    className="mt-2.5 w-full py-1 text-[11px] font-semibold text-[#D62447] hover:bg-[#FFF5F7] rounded-full transition-colors cursor-pointer"
                  >
                    {showAllIncoming
                      ? '收起部分好友'
                      : `展开全部 ${mergedIncomingSlots.length} 位助力好友`}
                  </button>
                )}
              </div>
            )}

            {/* Warm Silk Rose-Pearl Live Dynamic Ticker */}
            <div className="flex items-center justify-between gap-2 pl-2 pr-2.5 py-1.5 rounded-full bg-gradient-to-r from-[#FFF5F7] via-[#FFF9F7] to-[#FFF4F6] border border-[#FBE3E9] shadow-[inset_0_1px_0_rgba(255,255,255,0.92)]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-[18px] h-[18px] rounded-full bg-gradient-to-br from-[#FF466D] to-[#FA6543] text-white flex items-center justify-center shadow-[0_3px_8px_-2px_rgba(225,29,72,0.45)] shrink-0">
                  <Volume2 className="w-[10px] h-[10px]" strokeWidth={2.5} />
                </span>
                <p className="text-[10.5px] text-[#5C474C] truncate transition-opacity duration-300">
                  {renderHighlightedFeed(currentFeedText)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onInviteAction('poster')}
                className="text-[10px] font-bold text-[#D81B45] hover:text-[#B81439] flex items-center shrink-0 whitespace-nowrap cursor-pointer"
              >
                去邀请
                <ChevronRight className="w-3 h-3 -ml-0.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Symmetric Refined Summary Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#FAF0F2]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-[6px] h-[6px] rounded-full bg-gradient-to-br from-[#FF466E] to-[#FB7142] shadow-[0_0_6px_rgba(244,63,94,0.45)] shrink-0"
                />
                <span className="text-[11.5px] text-[#5C474C] font-medium whitespace-nowrap">
                  今日已协助
                  <strong className="tabular-nums text-[13px] text-[#D81B45] mx-1 font-extrabold">
                    {todayHelpedTotalCount}
                  </strong>
                  次
                  {todayHelpedPartners.length > 0 && (
                    <span className="text-[#967F84] font-normal ml-1">
                      · {todayHelpedPartners.length}位好友
                    </span>
                  )}
                </span>
              </div>
              <span className="text-[10.5px] text-[#9A8388] whitespace-nowrap shrink-0 tabular-nums">
                限 <strong className="font-semibold text-[#4B363B]">{dailyMaxPerFriend}</strong>{' '}
                次/人 · 今日{' '}
                <strong className="font-semibold text-[#4B363B]">
                  {todayHelpedCount}/{dailyMaxTotal}
                </strong>
              </span>
            </div>

            {visibleHelped.length === 0 ? (
              <div className="py-4 px-3 rounded-[16px] bg-gradient-to-b from-[#FFF9FA] to-[#FFF4F6]/80 border border-[#FDE2E8]/90 flex flex-col items-center text-center">
                <svg
                  viewBox="0 0 40 40"
                  className="w-9 h-9 mb-1.5"
                  aria-hidden="true"
                >
                  <circle cx="20" cy="20" r="19" fill="#FFEAF0" />
                  <path
                    d="M15.8 18.2a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Zm8.6.7a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Zm-8.6 1.5c-3.1 0-5.6 1.7-5.6 4.2 0 .6.4 1 1 1h9.2c.6 0 1-.4 1-1 0-2.5-2.5-4.2-5.6-4.2Zm8.6.9c-.8 0-1.6.2-2.2.5.9.9 1.4 2 1.4 3.4 0 .2 0 .3-.1.4h4.7c.6 0 1-.4 1-1 0-1.9-2.1-3.3-4.8-3.3Z"
                    fill="url(#emptyFriendsGrad)"
                  />
                  <defs>
                    <linearGradient id="emptyFriendsGrad" x1="10" y1="12" x2="30" y2="27" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FF5478" />
                      <stop offset="1" stopColor="#F96846" />
                    </linearGradient>
                  </defs>
                </svg>
                <p className="text-[12px] font-medium text-[#5E4B4F]">
                  今天还没有协助过好友，快去好友榜帮 TA 加速吧
                </p>
                <button
                  type="button"
                  onClick={onOpenFriendsDrawer}
                  className="mt-2.5 h-[28px] px-4 rounded-full rp-task-cta text-white text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  去好友榜助力
                </button>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-5 gap-y-3 gap-x-1.5 pt-0.5">
                  {visibleHelped.map((partner) => (
                    <button
                      key={partner.uid}
                      type="button"
                      onClick={onOpenFriendsDrawer}
                      className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
                      title={`今日已为 ${partner.nickname} 助力 ${partner.todayHelpedByMe} 次，点击打开好友榜`}
                    >
                      <div className="relative">
                        <div className="p-[2px] rounded-full bg-gradient-to-br from-[#FFD4DF] via-white to-[#FFE5D2] shadow-[0_6px_14px_-6px_rgba(225,29,72,0.24)] group-hover:from-[#FF9BB3] group-hover:to-[#FFCC9E] transition-colors">
                          <WeChatAvatar
                            uid={partner.uid}
                            nickname={partner.nickname}
                            avatarText={partner.avatarText}
                            avatarColor={partner.avatarColor}
                            src={partner.avatarUrl}
                            className="w-[40px] h-[40px] ring-[1.5px] ring-white"
                          />
                        </div>
                        {partner.todayHelpedByMe > 1 && (
                          <span className="absolute -top-0.5 -right-1 min-w-[18px] h-[15px] px-1 rounded-full bg-gradient-to-br from-[#FF3D68] to-[#D81B45] text-white text-[9px] font-extrabold leading-none flex items-center justify-center ring-[1.8px] ring-white shadow-[0_3px_8px_-2px_rgba(225,29,72,0.48)] tabular-nums">
                            ×{partner.todayHelpedByMe}
                          </span>
                        )}
                      </div>
                      <span className="text-[10.5px] font-semibold text-[#3A272C] mt-1.5 truncate max-w-[58px] leading-tight">
                        {partner.nickname}
                      </span>
                      <span className="mt-1 px-1.5 py-[1.5px] rounded-full bg-[#FFF2F5] border border-[#FFE1E8] text-[9.5px] tabular-nums font-bold text-[#DF1D48] leading-none">
                        已助 {partner.todayHelpedByMe}次
                      </span>
                    </button>
                  ))}

                  {/* Graceful Dashed Action Slot filling rhythm when fewer than 5 helped friends */}
                  {visibleHelped.length < 5 && (
                    <button
                      type="button"
                      onClick={onOpenFriendsDrawer}
                      className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
                    >
                      <span className="w-[44px] h-[44px] rounded-full bg-[#FFF7F9] border-[1.5px] border-dashed border-[#F7B8C8] group-hover:border-[#EE3E68] group-hover:bg-[#FFF0F4] text-[#DF4E70] flex items-center justify-center transition-colors">
                        <Plus className="w-4 h-4" strokeWidth={2.4} />
                      </span>
                      <span className="text-[10.5px] font-semibold text-[#8A6D74] group-hover:text-[#D81B45] mt-1.5 leading-tight transition-colors">
                        去助力
                      </span>
                      <span className="mt-1 text-[9.5px] font-medium text-[#B89BA2] leading-none">
                        互助加速
                      </span>
                    </button>
                  )}
                </div>

                {todayHelpedPartners.length > MAX_COLLAPSED_AVATARS && (
                  <button
                    type="button"
                    onClick={() => setShowAllHelped((v) => !v)}
                    className="mt-2.5 w-full py-1 text-[11px] font-semibold text-[#D62447] hover:bg-[#FFF5F7] rounded-full transition-colors cursor-pointer"
                  >
                    {showAllHelped
                      ? '收起部分好友'
                      : `展开全部 ${todayHelpedPartners.length} 位已协助好友`}
                  </button>
                )}
              </div>
            )}

            {/* Matching Warm Silk Rose-Pearl Footer Strip linking to Friends Leaderboard */}
            <button
              type="button"
              onClick={onOpenFriendsDrawer}
              className="w-full flex items-center justify-between gap-2 pl-2 pr-2 py-1.5 rounded-full bg-gradient-to-r from-[#FFF5F7] via-[#FFF9F7] to-[#FFF4F6] border border-[#FBE3E9] hover:border-[#F8C8D5] shadow-[inset_0_1px_0_rgba(255,255,255,0.92)] transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-[18px] h-[18px] rounded-full bg-gradient-to-br from-[#FF466D] to-[#FA6543] text-white flex items-center justify-center shadow-[0_3px_8px_-2px_rgba(225,29,72,0.45)] shrink-0">
                  <Users className="w-[10px] h-[10px]" strokeWidth={2.5} />
                </span>
                <p className="text-[10.5px] text-[#5C474C] truncate">
                  共有 <strong className="font-bold text-[#2A181C] tabular-nums">{partners.length}</strong> 位好友可互相加速
                </p>
              </div>
              <span className="h-[22px] pl-2.5 pr-1.5 rounded-full bg-white border border-[#FAD4DE] text-[10px] font-bold text-[#D81B45] group-hover:bg-[#FFF0F4] shadow-[0_2px_6px_-3px_rgba(225,29,72,0.22)] flex items-center shrink-0 whitespace-nowrap transition-colors">
                好友榜
                <ChevronRight className="w-3 h-3 -ml-0.5" />
              </span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
