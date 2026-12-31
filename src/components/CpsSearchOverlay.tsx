import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  Flame,
  Search,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  CPS_PLATFORMS,
  CPS_PRODUCTS,
  type CpsPlatformKey,
  type CpsProductItem,
} from '../data/cpsProducts';
import {
  buildHighlightSegments,
  clearSearchHistory,
  HOT_SEARCH_KEYWORDS,
  loadSearchHistory,
  saveSearchHistoryItem,
  searchPlatformProducts,
} from '../utils/cpsSearch';
import { calcRebateCoins, GoldCoinMicroIcon, PlatformBrandBadge } from './PlatformLogos';

type SearchSortKey = 'relevance' | 'rebate' | 'price';
type SortDirection = 'asc' | 'desc';

const MALL_ORDER: Array<{ key: CpsPlatformKey; label: string }> = [
  { key: 'douyin', label: '抖音' },
  { key: 'taobao', label: '淘宝' },
  { key: 'pinduoduo', label: '拼多多' },
  { key: 'jd', label: '京东' },
];

const splitPrice = (price: number): { intPart: string; decPart: string } => {
  const formatted = Number.isInteger(price) ? String(price) : price.toFixed(1);
  const dotIdx = formatted.indexOf('.');
  if (dotIdx === -1) return { intPart: formatted, decPart: '' };
  return {
    intPart: formatted.slice(0, dotIdx),
    decPart: formatted.slice(dotIdx),
  };
};

interface CpsSearchOverlayProps {
  initialPlatform: CpsPlatformKey;
  initialQuery?: string;
  onClose: () => void;
  onSelectProduct: (item: CpsProductItem) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const CpsSearchOverlay: React.FC<CpsSearchOverlayProps> = ({
  initialPlatform,
  initialQuery = '',
  onClose,
  onSelectProduct,
  onToast,
}) => {
  const [activePlatform, setActivePlatform] = useState<CpsPlatformKey>(initialPlatform);
  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery.trim());
  const [history, setHistory] = useState<string[]>(() => loadSearchHistory());
  const [sortKey, setSortKey] = useState<SearchSortKey>('relevance');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!initialQuery.trim()) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [initialQuery]);

  const activeMeta = CPS_PLATFORMS[activePlatform];
  const shortMallName =
    MALL_ORDER.find((m) => m.key === activePlatform)?.label ?? activeMeta.name;

  // Relevance-ranked pattern matches for the active platform
  const relevanceHits = useMemo(() => {
    if (!submittedQuery) return [];
    return searchPlatformProducts(CPS_PRODUCTS, activePlatform, submittedQuery);
  }, [activePlatform, submittedQuery]);

  // Live instant fuzzy suggestions while user is typing (before submitting)
  const liveSuggestions = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed || submittedQuery) return [];
    return searchPlatformProducts(CPS_PRODUCTS, activePlatform, trimmed).slice(0, 6);
  }, [activePlatform, query, submittedQuery]);

  // Final ordered result list according to Sort Bar (default = strict relevance descending)
  const sortedResults = useMemo(() => {
    if (sortKey === 'relevance') {
      return relevanceHits;
    }
    const copy = [...relevanceHits];
    copy.sort((a, b) => {
      if (sortKey === 'rebate') {
        const diff = a.item.commissionYuan - b.item.commissionYuan;
        return sortDir === 'desc' ? -diff : diff;
      }
      const priceA =
        a.item.couponAmount > 0 ? a.item.priceAfterCoupon : a.item.originalPrice;
      const priceB =
        b.item.couponAmount > 0 ? b.item.priceAfterCoupon : b.item.originalPrice;
      const diff = priceA - priceB;
      return sortDir === 'asc' ? diff : -diff;
    });
    return copy;
  }, [relevanceHits, sortKey, sortDir]);

  // Cross-mall match counts for empty-state helpful jump pills
  const otherMallMatchCounts = useMemo(() => {
    if (!submittedQuery || relevanceHits.length > 0) return [];
    return MALL_ORDER.filter((m) => m.key !== activePlatform)
      .map((m) => ({
        ...m,
        count: searchPlatformProducts(CPS_PRODUCTS, m.key, submittedQuery).length,
      }))
      .filter((m) => m.count > 0);
  }, [activePlatform, relevanceHits.length, submittedQuery]);

  const executeSearch = (rawKeyword: string, targetPlatform: CpsPlatformKey = activePlatform) => {
    const cleaned = rawKeyword.trim();
    if (!cleaned) {
      setSubmittedQuery('');
      inputRef.current?.focus();
      return;
    }

    // Smart share-code / link recognition
    const looksLikeCode = /[¥₴￥]|520#|https?:\/\//i.test(cleaned);
    if (looksLikeCode) {
      const sample = CPS_PRODUCTS.find((p) => p.platform === targetPlatform) ?? CPS_PRODUCTS[0];
      const targetMeta = CPS_PLATFORMS[targetPlatform];
      onToast(`已识别${targetMeta.name}商品口令，已为你查到返金币好价！`, 'success');
      onSelectProduct(sample);
      return;
    }

    setQuery(cleaned);
    setSubmittedQuery(cleaned);
    setSortKey('relevance');
    setSortDir('desc');
    setHistory(saveSearchHistoryItem(cleaned));
    inputRef.current?.blur();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  const handleClearInput = () => {
    setQuery('');
    setSubmittedQuery('');
    setSortKey('relevance');
    window.setTimeout(() => inputRef.current?.focus(), 20);
  };

  const handleClearHistory = () => {
    clearSearchHistory();
    setHistory([]);
    onToast('已清空历史搜索记录', 'info');
  };

  const handleToggleSort = (nextKey: SearchSortKey) => {
    if (nextKey === 'relevance') {
      setSortKey('relevance');
      setSortDir('desc');
      return;
    }
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(nextKey);
      setSortDir(nextKey === 'price' ? 'asc' : 'desc');
    }
  };

  const handleSwitchPlatform = (nextPlatform: CpsPlatformKey) => {
    setActivePlatform(nextPlatform);
    setSortKey('relevance');
    setSortDir('desc');
  };

  const getSearchButtonGradient = (p: CpsPlatformKey) => {
    if (p === 'jd') return 'from-[#F22E24] to-[#D41910]';
    if (p === 'pinduoduo') return 'from-[#F0382C] to-[#D61E15]';
    if (p === 'taobao') return 'from-[#FF7D00] to-[#FF4B00]';
    return 'from-[#FF2657] to-[#FE3C54]';
  };

  return (
    <div className="min-h-screen lg:min-h-full bg-[#F5F4F6] text-[#1A1517] flex flex-col">
      {/* Sticky Top Search Header + Cross-Mall Switcher */}
      <div className="sticky top-0 z-30 bg-[#F8F7F9]/96 backdrop-blur-md pt-[max(12px,env(safe-area-inset-top))] border-b border-black/[0.04]">
        {/* Row 1: Back Arrow + Brand-Bordered Search Input Pill + Search CTA */}
        <div className="px-2.5 pb-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="返回商城"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#2B2326] hover:bg-black/[0.05] active:scale-90 transition-all shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-[22px] h-[22px]" strokeWidth={2.2} />
          </button>

          <form
            onSubmit={handleSubmit}
            className="flex-1 min-w-0 h-[38px] rounded-full bg-white border-[1.5px] pl-3 pr-1 flex items-center gap-1.5 shadow-[0_4px_14px_-10px_rgba(20,16,20,0.22)] transition-colors"
            style={{ borderColor: activeMeta.accentColor }}
          >
            <Search className="w-[15px] h-[15px] text-[#9A8E92] shrink-0" strokeWidth={2.2} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                const nextVal = e.target.value;
                setQuery(nextVal);
                if (!nextVal.trim()) {
                  setSubmittedQuery('');
                }
              }}
              onFocus={() => {
                // Keep results if already submitted; user can edit freely
              }}
              placeholder={`搜${shortMallName}商品标题查优惠返金币`}
              className="flex-1 min-w-0 bg-transparent text-[13px] text-[#1A1517] placeholder:text-[#A09498] outline-none"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={handleClearInput}
                aria-label="清空搜索词"
                className="w-5 h-5 rounded-full bg-[#D8D2D5] hover:bg-[#C7BFC3] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-3 h-3" strokeWidth={2.8} />
              </button>
            )}
            <button
              type="submit"
              className={`h-[30px] px-3.5 rounded-full bg-gradient-to-r ${getSearchButtonGradient(
                activePlatform
              )} text-white text-[12px] font-bold shrink-0 active:scale-95 transition-transform cursor-pointer`}
            >
              搜索
            </button>
          </form>
        </div>

        {/* Row 2: Active Mall Name & Selectable Cross-Mall Switcher Strip */}
        <div
          role="tablist"
          aria-label="选择搜索商城"
          className="px-3 pt-0.5 pb-1.5 flex items-center justify-between gap-1"
        >
          {MALL_ORDER.map((m) => {
            const selected = m.key === activePlatform;
            const mMeta = CPS_PLATFORMS[m.key];
            return (
              <button
                key={m.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleSwitchPlatform(m.key)}
                className="relative flex-1 py-1.5 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
              >
                <PlatformBrandBadge
                  platform={m.key}
                  size="inline"
                  className={`!mr-0 !align-middle transition-all duration-200 ${
                    selected ? 'opacity-100 grayscale-0 scale-105' : 'opacity-50 grayscale'
                  }`}
                />
                <span
                  className={`text-[14px] leading-none whitespace-nowrap transition-colors ${
                    selected ? 'font-black' : 'font-medium text-[#4A4145]'
                  }`}
                  style={selected ? { color: mMeta.accentColor } : undefined}
                >
                  {m.label}
                </span>
                {selected && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-[2.5px] rounded-full"
                    style={{ backgroundColor: mMeta.accentColor }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area: Either Pre-Search (History + Hot / Suggestions) OR Row-by-Row Result List */}
      {!submittedQuery ? (
        <div className="flex-1 flex flex-col pt-2">
          {/* Active Mall Search Identity Banner */}
          <div className="mx-3 mb-2.5 px-3.5 py-2.5 rounded-[14px] bg-white border border-black/[0.04] flex items-center justify-between gap-2 shadow-[0_4px_14px_-12px_rgba(20,16,20,0.16)]">
            <div className="flex items-center gap-2 min-w-0">
              <PlatformBrandBadge platform={activePlatform} size="tile" />
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-[#1D171A] leading-tight truncate">
                  正在搜索「{activeMeta.name}」
                </p>
                <p className="text-[10.5px] text-[#968B90] mt-0.5 truncate">
                  支持关键词模糊匹配或粘贴商品口令查返金币
                </p>
              </div>
            </div>
            <span
              className="text-[10px] font-bold px-2 py-1 rounded-full shrink-0"
              style={{
                backgroundColor: activeMeta.accentSoftBg,
                color: activeMeta.accentText,
              }}
            >
              下单返金币
            </span>
          </div>

          {/* Live Fuzzy Suggestions while typing */}
          {liveSuggestions.length > 0 && (
            <div className="mx-3 mb-2.5 rounded-[16px] bg-white border border-black/[0.04] overflow-hidden divide-y divide-[#F4F0F2] shadow-[0_6px_18px_-14px_rgba(20,16,20,0.15)]">
              {liveSuggestions.map(({ item }) => {
                const segments = buildHighlightSegments(item.title, query);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const cleaned = query.trim();
                      if (cleaned) {
                        setHistory(saveSearchHistoryItem(cleaned));
                      }
                      inputRef.current?.blur();
                      onSelectProduct(item);
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:bg-[#FAF8F9] active:bg-[#F4F1F3] transition-colors cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5 text-[#ABA0A5] shrink-0" />
                    <span className="flex-1 min-w-0 text-[12.5px] text-[#2C2427] truncate">
                      {segments.map((seg, i) =>
                        seg.matched ? (
                          <strong
                            key={i}
                            className="font-bold"
                            style={{ color: activeMeta.accentColor }}
                          >
                            {seg.text}
                          </strong>
                        ) : (
                          <React.Fragment key={i}>{seg.text}</React.Fragment>
                        )
                      )}
                    </span>
                    <span className="text-[10px] text-[#A2979C] shrink-0">
                      返{calcRebateCoins(item.commissionYuan).toLocaleString()}金币
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* History Search & Hot Discovery Surface (Matches Reference Screenshot 2) */}
          <div className="flex-1 rounded-t-[22px] bg-white px-4 pt-4 pb-8 shadow-[0_-6px_22px_-18px_rgba(20,16,20,0.14)]">
            {/* 历史搜索 Section */}
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-extrabold text-[#1A1517] tracking-tight">
                历史搜索
              </h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  aria-label="清空历史搜索"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[#9C9196] hover:text-[#5E5458] hover:bg-[#F4F2F4] active:scale-90 transition-all cursor-pointer"
                >
                  <Trash2 className="w-[15px] h-[15px]" strokeWidth={1.85} />
                </button>
              )}
            </div>

            {history.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {history.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => executeSearch(kw)}
                    className="px-3.5 py-1.5 rounded-full bg-[#F4F3F5] hover:bg-[#ECEAEF] active:scale-95 text-[12.5px] font-medium text-[#2E272A] transition-all cursor-pointer max-w-[200px] truncate"
                  >
                    {kw}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2.5 text-[12px] text-[#A2979C]">
                暂无历史搜索，输入关键词后会自动保存在这里
              </p>
            )}

            {/* 热门搜索 Section */}
            <div className="mt-6 pt-5 border-t border-[#F4F0F2]">
              <div className="flex items-center gap-1.5">
                <Flame
                  className="w-4 h-4 shrink-0"
                  style={{ color: activeMeta.accentColor }}
                />
                <h2 className="text-[14px] font-extrabold text-[#1A1517] tracking-tight">
                  猜你想搜
                </h2>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {HOT_SEARCH_KEYWORDS.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => executeSearch(kw)}
                    className="px-3.5 py-1.5 rounded-full bg-[#F8F6F7] border border-[#EFEAEC] hover:bg-[#F2EEF0] active:scale-95 text-[12.5px] font-medium text-[#3B3236] transition-all cursor-pointer"
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Search Results Mode: Sort Bar + Row-by-Row Horizontal List (Matches Reference Screenshot 1) */
        <div className="flex-1 flex flex-col">
          {/* Sort Bar: 综合 (Relevance) | 返金币 ⇅ | 价格 ⇅ */}
          <div className="bg-white rounded-t-[18px] mt-1.5 px-4 py-2.5 border-b border-[#F2EEF0] flex items-center justify-between gap-2">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => handleToggleSort('relevance')}
                className={`text-[13px] transition-colors cursor-pointer ${
                  sortKey === 'relevance' ? 'font-extrabold' : 'font-medium text-[#5A5054]'
                }`}
                style={sortKey === 'relevance' ? { color: activeMeta.accentColor } : undefined}
              >
                综合
              </button>

              <button
                type="button"
                onClick={() => handleToggleSort('rebate')}
                className={`inline-flex items-center gap-0.5 text-[13px] transition-colors cursor-pointer ${
                  sortKey === 'rebate' ? 'font-extrabold' : 'font-medium text-[#5A5054]'
                }`}
                style={sortKey === 'rebate' ? { color: activeMeta.accentColor } : undefined}
              >
                <span>返金币</span>
                {sortKey === 'rebate' ? (
                  sortDir === 'desc' ? (
                    <ArrowDown className="w-3 h-3" strokeWidth={2.4} />
                  ) : (
                    <ArrowUp className="w-3 h-3" strokeWidth={2.4} />
                  )
                ) : (
                  <ArrowUpDown className="w-3 h-3 text-[#ABA1A5]" strokeWidth={2} />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleToggleSort('price')}
                className={`inline-flex items-center gap-0.5 text-[13px] transition-colors cursor-pointer ${
                  sortKey === 'price' ? 'font-extrabold' : 'font-medium text-[#5A5054]'
                }`}
                style={sortKey === 'price' ? { color: activeMeta.accentColor } : undefined}
              >
                <span>价格</span>
                {sortKey === 'price' ? (
                  sortDir === 'asc' ? (
                    <ArrowUp className="w-3 h-3" strokeWidth={2.4} />
                  ) : (
                    <ArrowDown className="w-3 h-3" strokeWidth={2.4} />
                  )
                ) : (
                  <ArrowUpDown className="w-3 h-3 text-[#ABA1A5]" strokeWidth={2} />
                )}
              </button>
            </div>

            <span className="text-[11px] text-[#9B9095] tabular-nums whitespace-nowrap">
              共 {sortedResults.length} 件
            </span>
          </div>

          {/* Row-by-Row Horizontal Product List (Never 2-column grid cards) */}
          {sortedResults.length > 0 ? (
            <div className="px-3 pt-2.5 pb-10 flex flex-col gap-2.5">
              {sortedResults.map(({ item }) => {
                const hasCoupon = item.couponAmount > 0;
                const displayPrice = hasCoupon ? item.priceAfterCoupon : item.originalPrice;
                const { intPart, decPart } = splitPrice(displayPrice);
                const rebateCoins = calcRebateCoins(item.commissionYuan);
                const titleSegments = buildHighlightSegments(item.title, submittedQuery);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectProduct(item)}
                    className="group w-full bg-white rounded-[16px] p-2.5 text-left border border-black/[0.035] shadow-[0_6px_18px_-14px_rgba(20,16,20,0.18)] active:scale-[0.99] transition-transform cursor-pointer flex items-stretch gap-3"
                  >
                    {/* Left Square Product Thumbnail */}
                    <div className="w-[106px] h-[106px] rounded-[12px] overflow-hidden shrink-0 bg-[#F4F3F5] ring-1 ring-black/[0.04]">
                      <img
                        src={item.image}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>

                    {/* Right Single-Row Information Stack */}
                    <div className="flex-1 min-w-0 min-h-[106px] flex flex-col justify-between py-[1px]">
                      {/* Top: Logo + Highlighted 2-Line Title + Shop Name */}
                      <div className="min-w-0">
                        <h3 className="text-[13.5px] font-bold text-[#1A1517] leading-[1.38] tracking-[-0.01em] line-clamp-2">
                          <PlatformBrandBadge platform={item.platform} size="inline" />
                          {titleSegments.map((seg, i) =>
                            seg.matched ? (
                              <span
                                key={i}
                                style={{ color: activeMeta.accentColor }}
                              >
                                {seg.text}
                              </span>
                            ) : (
                              <React.Fragment key={i}>{seg.text}</React.Fragment>
                            )
                          )}
                        </h3>

                        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-[#8E8488] leading-none">
                          <Store className="w-3 h-3 text-[#A2989C] shrink-0" strokeWidth={1.9} />
                          <span className="truncate">{item.shopName}</span>
                        </div>
                      </div>

                      {/* Bottom: Rebate Gold Coins + Coupon Tag + Price & Sales Row */}
                      <div className="mt-auto pt-1.5 flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] bg-gradient-to-r from-[#FFF8E2] via-[#FFFBF0] to-[#FFF1CC] border border-[#F6D38C]/90 leading-none whitespace-nowrap">
                            <GoldCoinMicroIcon className="w-[12px] h-[12px]" />
                            <span className="text-[9.5px] font-semibold text-[#B86812]">
                              预估返
                            </span>
                            <span className="text-[10.5px] font-extrabold text-[#9A4904] tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                              {rebateCoins.toLocaleString()}
                            </span>
                            <span className="text-[9.5px] font-semibold text-[#B86812]">金币</span>
                          </span>

                          {hasCoupon && (
                            <span
                              className="px-1.5 py-[2.5px] rounded-[5px] text-[9.5px] font-bold leading-none whitespace-nowrap tabular-nums"
                              style={{
                                backgroundColor: activeMeta.accentSoftBg,
                                color: activeMeta.accentText,
                              }}
                            >
                              券¥{item.couponAmount}
                            </span>
                          )}
                        </div>

                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-1.5 min-w-0">
                            <div
                              className="flex items-baseline tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]"
                              style={{ color: activeMeta.accentColor }}
                            >
                              <span className="text-[11px] font-extrabold mr-[1px]">¥</span>
                              <span className="text-[19px] font-black leading-none tracking-[-0.02em]">
                                {intPart}
                              </span>
                              {decPart && (
                                <span className="text-[12.5px] font-extrabold leading-none">
                                  {decPart}
                                </span>
                              )}
                            </div>
                            {hasCoupon && (
                              <span className="text-[10.5px] text-[#A49A9E] line-through tabular-nums font-['Nunito','Plus_Jakarta_Sans',sans-serif]">
                                ¥{item.originalPrice}
                              </span>
                            )}
                          </div>

                          <span className="text-[10.5px] text-[#9A9095] truncate shrink-0 max-w-[110px]">
                            {item.salesText}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            /* Clean Empty State with Cross-Mall Switch & Hot Keywords */
            <div className="flex-1 bg-white px-5 pt-14 pb-10 flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#F5F3F5] flex items-center justify-center text-[#ABA1A6]">
                <Search className="w-5 h-5" />
              </div>
              <p className="mt-3.5 text-[14px] font-bold text-[#2A2225]">
                在「{activeMeta.name}」未找到“{submittedQuery}”相关商品
              </p>
              <p className="mt-1 text-[12px] text-[#9A8F94]">
                可切换上方其他商城，或试试简化关键词重新搜索
              </p>

              {otherMallMatchCounts.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {otherMallMatchCounts.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => handleSwitchPlatform(m.key)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F4F6] hover:bg-[#EEEAEF] text-[12px] font-semibold text-[#2E2629] cursor-pointer"
                    >
                      <PlatformBrandBadge platform={m.key} size="inline" className="!mr-0" />
                      <span>
                        去{m.label}查看 ({m.count}件)
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 max-w-[300px]">
                {HOT_SEARCH_KEYWORDS.slice(0, 6).map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => executeSearch(kw)}
                    className="px-3 py-1 rounded-full bg-[#F7F5F7] text-[12px] text-[#594F53] hover:bg-[#EFEBEF] cursor-pointer"
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
