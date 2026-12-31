import type { CpsPlatformKey, CpsProductItem } from '../data/cpsProducts';

export interface CpsSearchHit {
  item: CpsProductItem;
  score: number;
}

const HISTORY_STORAGE_KEY = 'tt520_cps_search_history_v1';
const MAX_HISTORY_ITEMS = 12;

export const HOT_SEARCH_KEYWORDS: string[] = [
  '蓝牙耳机',
  '玻尿酸精华',
  '吹风机',
  '托特包',
  '咖啡机',
  '每日坚果',
  '草莓礼盒',
  '收纳袋',
];

export function loadSearchHistory(): string[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveSearchHistoryItem(keyword: string): string[] {
  const clean = keyword.trim();
  if (!clean) return loadSearchHistory();
  const prev = loadSearchHistory().filter(
    (entry) => entry.toLowerCase() !== clean.toLowerCase()
  );
  const next = [clean, ...prev].slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
  return next;
}

export function clearSearchHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\s·\-_/【】[\]()（）,，。!！?？:：]+/g, ' ')
    .trim();
}

function compactText(input: string): string {
  return normalizeText(input).replace(/\s+/g, '');
}

/**
 * Finds the tightest character span where all chars of `needle` appear in order in `haystack`.
 * Returns null if `needle` is not an ordered subsequence of `haystack`.
 */
function findShortestSubsequenceSpan(needle: string, haystack: string): { start: number; span: number } | null {
  if (!needle || !haystack || needle.length > haystack.length) return null;
  let best: { start: number; span: number } | null = null;
  const firstChar = needle[0];

  for (let i = 0; i < haystack.length; i += 1) {
    if (haystack[i] !== firstChar) continue;
    let ni = 1;
    let hi = i + 1;
    while (ni < needle.length && hi < haystack.length) {
      if (haystack[hi] === needle[ni]) {
        ni += 1;
      }
      hi += 1;
    }
    if (ni === needle.length) {
      const span = hi - i;
      if (!best || span < best.span) {
        best = { start: i, span };
      }
    }
  }
  return best;
}

function extractBigrams(text: string): string[] {
  if (text.length < 2) return [];
  const bigrams: string[] = [];
  for (let i = 0; i < text.length - 1; i += 1) {
    bigrams.push(text.slice(i, i + 2));
  }
  return bigrams;
}

function scoreFieldMatch(
  rawQuery: string,
  tokens: string[],
  compactQuery: string,
  queryBigrams: string[],
  uniqueChars: string[],
  fieldText: string,
  fieldWeight: number
): number {
  const normField = normalizeText(fieldText);
  const compField = normField.replace(/\s+/g, '');
  if (!compField) return 0;

  let score = 0;

  // 1. Single-character query: exact substring match
  if (compactQuery.length === 1) {
    const idx = compField.indexOf(compactQuery);
    if (idx === -1) return 0;
    const positionBonus = Math.max(0, 100 - idx * 4);
    return (600 + positionBonus) * fieldWeight;
  }

  // 2. Full exact substring match (highest relevance)
  const exactIdx = compField.indexOf(compactQuery);
  if (exactIdx !== -1) {
    const startBonus = exactIdx === 0 ? 180 : Math.max(0, 120 - exactIdx * 5);
    const densityBonus = Math.min(120, (compactQuery.length / compField.length) * 220);
    score += 1000 + startBonus + densityBonus;
  }

  // 3. Space-separated multi-token matching (e.g., "蓝牙 耳机" / "补水 精华")
  let matchedTokenCount = 0;
  if (tokens.length > 1) {
    for (const tk of tokens) {
      if (compField.includes(tk)) {
        matchedTokenCount += 1;
        score += 240 * (tk.length / compactQuery.length);
      }
    }
    if (matchedTokenCount === tokens.length) {
      score += 360;
    }
  } else if (rawQuery.trim().length >= 2 && normField.includes(normalizeText(rawQuery))) {
    score += 120;
  }

  // 4. Ordered fuzzy subsequence pattern match (e.g., "无线耳" -> "真无线蓝牙耳机", "托包" -> "托特包")
  const subseq = findShortestSubsequenceSpan(compactQuery, compField);
  if (subseq) {
    const tightness = compactQuery.length / subseq.span; // 1.0 when contiguous
    const posBonus = Math.max(0, 60 - subseq.start * 3);
    score += 220 + tightness * 260 + posBonus;
  }

  // 5. Contiguous bigram coverage (handles reordered phrases & partial Chinese patterns, e.g., "耳机蓝牙", "坚果礼盒")
  let bigramHits = 0;
  if (queryBigrams.length > 0) {
    for (const bg of queryBigrams) {
      if (compField.includes(bg)) {
        bigramHits += 1;
      }
    }
    if (bigramHits > 0) {
      score += (bigramHits / queryBigrams.length) * 340 + bigramHits * 45;
    }
  }

  // 6. Unordered character coverage fallback (only when strong overlap >= 60% and >= 2 chars)
  let charHits = 0;
  for (const ch of uniqueChars) {
    if (compField.includes(ch)) {
      charHits += 1;
    }
  }
  const charCoverage = uniqueChars.length > 0 ? charHits / uniqueChars.length : 0;

  if (score === 0) {
    if (uniqueChars.length >= 2 && charHits >= 2 && charCoverage >= 0.6) {
      score += charCoverage * 180;
    } else {
      return 0;
    }
  } else if (charCoverage > 0) {
    score += charCoverage * 60;
  }

  return score * fieldWeight;
}

/**
 * Pattern-matching fuzzy search for a specific CPS platform, sorted strictly by relevance score descending.
 */
export function searchPlatformProducts(
  products: CpsProductItem[],
  platform: CpsPlatformKey,
  rawQuery: string
): CpsSearchHit[] {
  const normQuery = normalizeText(rawQuery);
  const compactQuery = compactText(rawQuery);
  if (!compactQuery) return [];

  const tokens = normQuery.split(/\s+/).filter(Boolean);
  const queryBigrams = extractBigrams(compactQuery);
  const uniqueChars = Array.from(new Set(Array.from(compactQuery)));

  const hits: CpsSearchHit[] = [];

  for (const item of products) {
    if (item.platform !== platform) continue;

    const titleScore = scoreFieldMatch(
      rawQuery,
      tokens,
      compactQuery,
      queryBigrams,
      uniqueChars,
      item.title,
      1.0
    );
    const categoryScore = scoreFieldMatch(
      rawQuery,
      tokens,
      compactQuery,
      queryBigrams,
      uniqueChars,
      item.category,
      0.72
    );
    const tagScore = scoreFieldMatch(
      rawQuery,
      tokens,
      compactQuery,
      queryBigrams,
      uniqueChars,
      item.tag,
      0.55
    );
    const shopScore = scoreFieldMatch(
      rawQuery,
      tokens,
      compactQuery,
      queryBigrams,
      uniqueChars,
      item.shopName,
      0.45
    );
    const combinedScore = scoreFieldMatch(
      rawQuery,
      tokens,
      compactQuery,
      queryBigrams,
      uniqueChars,
      `${item.title} ${item.category} ${item.tag} ${item.shopName}`,
      0.35
    );

    const bestPrimary = Math.max(titleScore, categoryScore, tagScore, shopScore);
    // Avoid noisy single-char cross-field false positives; require a meaningful field hit or strong combined pattern hit
    const totalScore =
      bestPrimary > 0
        ? titleScore * 1.15 + categoryScore * 0.45 + tagScore * 0.3 + shopScore * 0.25 + combinedScore * 0.2
        : combinedScore >= 120
          ? combinedScore
          : 0;

    if (totalScore > 0) {
      hits.push({ item, score: totalScore });
    }
  }

  hits.sort((a, b) => {
    if (Math.abs(b.score - a.score) > 0.01) return b.score - a.score;
    return b.item.commissionYuan - a.item.commissionYuan;
  });

  return hits;
}

/**
 * Splits a product title into highlighted and normal segments matching query terms/characters.
 */
export function buildHighlightSegments(
  title: string,
  rawQuery: string
): Array<{ text: string; matched: boolean }> {
  const compactQuery = compactText(rawQuery);
  if (!compactQuery) return [{ text: title, matched: false }];

  const lowerTitle = title.toLowerCase();
  const matchedFlags = new Array<boolean>(title.length).fill(false);

  // Mark exact full query or space-separated tokens first
  const tokens = normalizeText(rawQuery)
    .split(/\s+/)
    .filter((t) => t.length > 0);
  const terms = Array.from(new Set([compactQuery, ...tokens, ...extractBigrams(compactQuery)])).sort(
    (a, b) => b.length - a.length
  );

  let anySpanMatched = false;
  for (const term of terms) {
    if (!term) continue;
    let idx = lowerTitle.indexOf(term);
    while (idx !== -1) {
      anySpanMatched = true;
      for (let k = idx; k < idx + term.length; k += 1) {
        matchedFlags[k] = true;
      }
      idx = lowerTitle.indexOf(term, idx + term.length);
    }
  }

  // Fallback for ordered fuzzy subsequence characters (e.g. "托包" -> highlights 托 and 包)
  if (!anySpanMatched) {
    const queryChars = new Set(Array.from(compactQuery));
    for (let i = 0; i < lowerTitle.length; i += 1) {
      if (queryChars.has(lowerTitle[i])) {
        matchedFlags[i] = true;
      }
    }
  }

  const segments: Array<{ text: string; matched: boolean }> = [];
  let start = 0;
  for (let i = 1; i <= title.length; i += 1) {
    if (i === title.length || matchedFlags[i] !== matchedFlags[start]) {
      segments.push({
        text: title.slice(start, i),
        matched: matchedFlags[start],
      });
      start = i;
    }
  }
  return segments;
}
