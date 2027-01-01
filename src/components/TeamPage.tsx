import React, { useMemo, useState } from 'react';
import { ChevronLeft, Copy, Search, X } from 'lucide-react';
import { formatCentsYuan, type TeamSummary } from '../types/prd';
import { WeChatAvatar } from './WeChatAvatar';

interface TeamPageProps {
  team: TeamSummary;
  onBack: () => void;
  onCopyUid: (uid: string) => void;
}

type SortKey = 'default' | 'withdraw' | 'commission' | 'recent';
type FilterKey = 'all' | 'direct' | 'indirect' | 'recent';

const formatInviteDate = (ms: number) => {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}.${m}.${day}`;
};

export const TeamPage: React.FC<TeamPageProps> = ({ team, onBack, onCopyUid }) => {
  const [searchInput, setSearchInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [filterBy, setFilterBy] = useState<FilterKey>('all');

  const todayMs = Date.now() - 1000 * 60 * 60 * 24;

  const filteredList = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    let list = team.members.filter((m) => {
      if (filterBy === 'direct' && m.tier !== 'DIRECT') return false;
      if (filterBy === 'indirect' && m.tier !== 'INDIRECT') return false;
      if (filterBy === 'recent' && m.joinedAt < todayMs) return false;
      if (!q) return true;
      return (
        m.nickname.toLowerCase().includes(q) ||
        m.uid.toLowerCase().includes(q) ||
        (m.inviterName || '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'withdraw') {
      list = [...list].sort((a, b) => b.totalWithdrawCents - a.totalWithdrawCents);
    } else if (sortBy === 'commission') {
      list = [...list].sort((a, b) => b.contributedCommissionCents - a.contributedCommissionCents);
    } else if (sortBy === 'recent') {
      list = [...list].sort((a, b) => b.joinedAt - a.joinedAt);
    }
    return list;
  }, [filterBy, keyword, sortBy, team.members, todayMs]);

  const sortOptions: Array<{ key: SortKey; label: string }> = [
    { key: 'default', label: '默认排序' },
    { key: 'withdraw', label: '累计提现' },
    { key: 'commission', label: '贡献提成' },
    { key: 'recent', label: '最新加入' },
  ];

  const filterOptions: Array<{ key: FilterKey; label: string }> = [
    { key: 'all', label: '全部' },
    { key: 'direct', label: '直推' },
    { key: 'indirect', label: '间推' },
    { key: 'recent', label: '近24小时' },
  ];

  return (
    <div className="min-h-full bg-[#F6F4F4] flex flex-col">
      {/* Clean White Sticky Top Controls */}
      <div className="sticky top-0 z-20 bg-white border-b border-[#EFEAE9] pt-[env(safe-area-inset-top)]">
        {/* Search Header */}
        <div className="h-[52px] px-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="返回"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#1F1618] hover:bg-[#F5F1F0] shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setKeyword(searchInput);
            }}
            className="flex-1 flex items-center gap-2 min-w-0"
          >
            <div className="flex-1 h-9 px-3 rounded-full bg-[#F5F3F3] flex items-center gap-1.5 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#9A8F92] shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (!e.target.value) setKeyword('');
                }}
                placeholder="输入昵称 / UID / 邀请人"
                className="w-full bg-transparent text-xs text-[#1F1618] placeholder:text-[#9A8F92] outline-none min-w-0"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setKeyword('');
                  }}
                  aria-label="清空"
                  className="text-[#9A8F92] hover:text-[#1F1618] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="text-xs font-semibold text-[#1F1618] px-1.5 py-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              搜索
            </button>
          </form>
        </div>

        {/* Sort Row */}
        <div className="px-4 py-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar min-w-0">
            {sortOptions.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSortBy(opt.key)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  sortBy === opt.key ? 'font-bold text-[#1F1618]' : 'text-[#8C8083]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="text-[#8C8083] font-mono tabular-nums whitespace-nowrap shrink-0">
            共 {filteredList.length} 位
          </span>
        </div>

        {/* Filter Buttons Row (HaoSheng obsidian active button style) */}
        <div className="px-4 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {filterOptions.map((opt) => {
            const active = filterBy === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilterBy(opt.key)}
                className={`min-h-[30px] px-3.5 rounded-full text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1F1618] text-white font-semibold'
                    : 'bg-[#F5F3F3] text-[#5E5255] hover:bg-[#ECE8E7]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Member Cards List */}
      <div className="p-3 space-y-2.5 pb-10 flex-1">
        {filteredList.length === 0 ? (
          <div className="py-20 text-center text-xs text-[#9A8F92]">暂无符合条件的成员</div>
        ) : (
          filteredList.map((member) => {
            const isDirect = member.tier === 'DIRECT';
            return (
              <article
                key={member.uid}
                className="bg-white rounded-2xl p-4 shadow-[0_2px_10px_-6px_rgba(31,22,24,0.08)]"
              >
                <div className="flex items-start gap-3">
                  <WeChatAvatar
                    uid={member.uid}
                    nickname={member.nickname}
                    avatarText={member.avatarText}
                    avatarColor={member.avatarColor}
                    src={member.avatarUrl}
                    className="w-10 h-10 ring-1 ring-[#F4EAEB]"
                    textClassName="text-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-[5px] whitespace-nowrap shrink-0 ${
                          isDirect
                            ? 'bg-[#FFF0F3] text-[#E11D48]'
                            : 'bg-[#F2EFEF] text-[#5E5255]'
                        }`}
                      >
                        {isDirect ? '直推' : '间推'}
                      </span>
                      <h3 className="text-[14px] font-bold text-[#1F1618] truncate">
                        {member.nickname}
                      </h3>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#8C8083] flex-wrap">
                      <span className="font-mono tabular-nums">UID {member.uid}</span>
                      <button
                        type="button"
                        onClick={() => onCopyUid(member.uid)}
                        className="inline-flex items-center gap-0.5 text-[#5E5255] font-semibold hover:text-[#1F1618] cursor-pointer"
                      >
                        <Copy className="w-2.5 h-2.5" />
                        复制
                      </button>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatInviteDate(member.joinedAt)} 邀请
                        {!isDirect && member.inviterName ? `（${member.inviterName}）` : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4-Column Aligned Metrics */}
                <div className="grid grid-cols-4 gap-2 mt-3.5 pt-3 border-t border-[#F4F0EF] text-center">
                  <div>
                    <p className="text-[13.5px] font-bold font-mono tabular-nums text-[#1F1618]">
                      ¥{formatCentsYuan(member.totalWithdrawCents)}
                    </p>
                    <p className="text-[10.5px] text-[#9A8F92] mt-0.5">累计提现</p>
                  </div>
                  <div>
                    <p className="text-[13.5px] font-bold font-mono tabular-nums text-[#E11D48]">
                      ¥{formatCentsYuan(member.contributedCommissionCents)}
                    </p>
                    <p className="text-[10.5px] text-[#9A8F92] mt-0.5">贡献提成</p>
                  </div>
                  <div>
                    <p className="text-[13.5px] font-bold font-mono tabular-nums text-[#1F1618]">
                      {member.withdrawCount}
                    </p>
                    <p className="text-[10.5px] text-[#9A8F92] mt-0.5">提现次数</p>
                  </div>
                  <div>
                    <p className="text-[13.5px] font-bold font-mono tabular-nums text-[#1F1618]">
                      {member.commissionRatePct}%
                    </p>
                    <p className="text-[10.5px] text-[#9A8F92] mt-0.5">分成比例</p>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
