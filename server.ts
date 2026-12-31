import express, { type Request, type Response } from 'express';
import { randomBytes } from 'crypto';
import fs from 'fs';
import http from 'http';
import https from 'https';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type {
  AbMode,
  ApiTrafficLog,
  AssistFeedItem,
  AssistSlot,
  AssistedPartner,
  BridgePendingBonus,
  CommissionRecord,
  HomeStateResponse,
  MatrixAppItem,
  TaskStatus,
  TeamMember,
  TeamSummary,
  ValidInviteCandidate,
  WithdrawChannel,
  WithdrawRecord,
} from './src/types/prd.ts';

// 加载 .env.development（联调代理地址等），已存在的环境变量优先
try {
  const devEnvFile = path.resolve(process.cwd(), '.env.development');
  if (fs.existsSync(devEnvFile)) {
    for (const line of fs.readFileSync(devEnvFile, 'utf-8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx <= 0) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (key && process.env[key] === undefined) process.env[key] = val;
    }
  }
} catch {
  // Ignore env file errors
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

interface ServerState {
  abMode: AbMode;
  simulatedOffsetMs: number;
  roundNo: number;
  taskStatus: TaskStatus;
  progress: number; // STRICT integer 0..10000
  lockExpireAt: number;
  todayWatchedCount: number;
  mallBrowseCompleted: boolean;
  mallBrowseCompletedAt: number;
  dailyInviteCandidates: ValidInviteCandidate[];
  shareCode: string;
  myAssistSlots: AssistSlot[];
  myAssistFeed: AssistFeedItem[];
  incomingAssistByFriend: Record<string, number>;
  assistedPartners: AssistedPartner[];
  matrixApps: MatrixAppItem[];
  withdrawRecords: WithdrawRecord[];
  teamMembers: TeamMember[];
  commissionRecords: CommissionRecord[];
  processedRequestIds: Record<string, WithdrawRecord>;
  processedAdTransIds: string[];
  bridgePending: BridgePendingBonus | null;
  lastServerDateKey: string;
  apiLogs: ApiTrafficLog[];
  // 微信登录（演示版仅记录最近一次登录的微信资料；生产按 wx_openid 建用户）
  wechatOpenId?: string;
  wechatNickname?: string;
  wechatAvatarUrl?: string;
}

const DIRECT_RATE_PCT = 10;
const INDIRECT_RATE_PCT = 5;

function createSeedTeam(now: number): {
  teamMembers: TeamMember[];
  commissionRecords: CommissionRecord[];
} {
  const day = 1000 * 60 * 60 * 24;
  return {
    teamMembers: [
      {
        uid: '2001',
        nickname: '钱多多',
        avatarText: '钱',
        avatarColor: '#E11D48',
        tier: 'DIRECT',
        joinedAt: now - day * 6,
        withdrawCount: 3,
        totalWithdrawCents: 1560,
        commissionRatePct: DIRECT_RATE_PCT,
        contributedCommissionCents: 156,
      },
      {
        uid: '2002',
        nickname: '桃子汽水',
        avatarText: '桃',
        avatarColor: '#EA580C',
        tier: 'DIRECT',
        joinedAt: now - day * 5,
        withdrawCount: 2,
        totalWithdrawCents: 1040,
        commissionRatePct: DIRECT_RATE_PCT,
        contributedCommissionCents: 104,
      },
      {
        uid: '2003',
        nickname: '山野清风',
        avatarText: '山',
        avatarColor: '#0284C7',
        tier: 'DIRECT',
        joinedAt: now - day * 3,
        withdrawCount: 1,
        totalWithdrawCents: 520,
        commissionRatePct: DIRECT_RATE_PCT,
        contributedCommissionCents: 52,
      },
      {
        uid: '2004',
        nickname: 'Momo.',
        avatarText: 'M',
        avatarColor: '#059669',
        tier: 'DIRECT',
        joinedAt: now - day * 1,
        withdrawCount: 0,
        totalWithdrawCents: 0,
        commissionRatePct: DIRECT_RATE_PCT,
        contributedCommissionCents: 0,
      },
      {
        uid: '3001',
        nickname: '大川',
        avatarText: '川',
        avatarColor: '#7C3AED',
        tier: 'INDIRECT',
        inviterName: '钱多多',
        joinedAt: now - day * 4,
        withdrawCount: 2,
        totalWithdrawCents: 1040,
        commissionRatePct: INDIRECT_RATE_PCT,
        contributedCommissionCents: 52,
      },
      {
        uid: '3002',
        nickname: '小鹿乱撞',
        avatarText: '鹿',
        avatarColor: '#DB2777',
        tier: 'INDIRECT',
        inviterName: '桃子汽水',
        joinedAt: now - day * 2,
        withdrawCount: 1,
        totalWithdrawCents: 520,
        commissionRatePct: INDIRECT_RATE_PCT,
        contributedCommissionCents: 26,
      },
      {
        uid: '3003',
        nickname: '星辰大海',
        avatarText: '星',
        avatarColor: '#0D9488',
        tier: 'INDIRECT',
        inviterName: '山野清风',
        joinedAt: now - 1000 * 60 * 60 * 14,
        withdrawCount: 0,
        totalWithdrawCents: 0,
        commissionRatePct: INDIRECT_RATE_PCT,
        contributedCommissionCents: 0,
      },
    ],
    commissionRecords: [
      {
        id: 'cm_101',
        fromUid: '2003',
        fromNickname: '山野清风',
        tier: 'DIRECT',
        sourceWithdrawCents: 520,
        ratePct: DIRECT_RATE_PCT,
        commissionCents: 52,
        createdAt: now - 1000 * 60 * 52,
      },
      {
        id: 'cm_102',
        fromUid: '3002',
        fromNickname: '小鹿乱撞',
        tier: 'INDIRECT',
        sourceWithdrawCents: 520,
        ratePct: INDIRECT_RATE_PCT,
        commissionCents: 26,
        createdAt: now - 1000 * 60 * 140,
      },
      {
        id: 'cm_103',
        fromUid: '2001',
        fromNickname: '钱多多',
        tier: 'DIRECT',
        sourceWithdrawCents: 520,
        ratePct: DIRECT_RATE_PCT,
        commissionCents: 52,
        createdAt: now - day,
      },
      {
        id: 'cm_104',
        fromUid: '3001',
        fromNickname: '大川',
        tier: 'INDIRECT',
        sourceWithdrawCents: 520,
        ratePct: INDIRECT_RATE_PCT,
        commissionCents: 26,
        createdAt: now - day - 1000 * 60 * 95,
      },
      {
        id: 'cm_105',
        fromUid: '2002',
        fromNickname: '桃子汽水',
        tier: 'DIRECT',
        sourceWithdrawCents: 520,
        ratePct: DIRECT_RATE_PCT,
        commissionCents: 52,
        createdAt: now - day * 2,
      },
    ],
  };
}

function getDateKeyFromMs(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getNextMidnightMs(nowMs: number): number {
  const d = new Date(nowMs);
  d.setHours(24, 0, 0, 0);
  return d.getTime();
}

function getServerNow(state: ServerState): number {
  return Date.now() + state.simulatedOffsetMs;
}

function clampBps(v: number): number {
  return Math.max(0, Math.min(10000, Math.trunc(v)));
}

function createInitialState(): ServerState {
  const now = Date.now();
  return {
    abMode: 'B',
    simulatedOffsetMs: 0,
    roundNo: 3,
    taskStatus: 'IN_PROGRESS',
    progress: 8450, // 84.50%
    lockExpireAt: 0,
    todayWatchedCount: 4,
    mallBrowseCompleted: false,
    mallBrowseCompletedAt: 0,
    dailyInviteCandidates: [
      {
        uid: '4001',
        nickname: 'Momo.',
        avatarText: 'M',
        avatarColor: '#059669',
        status: 'REGISTERED_NO_AD',
        registeredAt: now - 1000 * 60 * 35,
        watchedAd: false,
      },
    ],
    shareCode: '520#A8K9P2X1#',
    myAssistSlots: [
      {
        helperUid: '2001',
        nickname: '钱多多',
        avatarText: '钱',
        avatarColor: '#E11D48',
        addedProgress: 350,
        timestamp: now - 1000 * 60 * 12,
      },
      {
        helperUid: '2002',
        nickname: '桃子汽水',
        avatarText: '桃',
        avatarColor: '#EA580C',
        addedProgress: 280,
        timestamp: now - 1000 * 60 * 48,
      },
      {
        helperUid: '2003',
        nickname: '山野清风',
        avatarText: '山',
        avatarColor: '#0284C7',
        addedProgress: 220,
        timestamp: now - 1000 * 60 * 95,
      },
      {
        helperUid: '2004',
        nickname: 'Momo.',
        avatarText: 'M',
        avatarColor: '#059669',
        addedProgress: 300,
        timestamp: now - 1000 * 60 * 150,
      },
    ],
    myAssistFeed: [
      { id: 'f1', text: '刚刚 好友[钱多多] 帮你助力 +3.50%', timestamp: now - 60000 },
      { id: 'f2', text: '8分钟前 好友[桃子汽水] 帮你助力 +2.80%', timestamp: now - 480000 },
      { id: 'f3', text: '24分钟前 好友[山野清风] 帮你助力 +2.20%', timestamp: now - 1440000 },
      { id: 'f4', text: '1小时前 好友[Momo.] 帮你助力 +3.00%', timestamp: now - 3600000 },
    ],
    incomingAssistByFriend: {
      '2001': 2,
      '2002': 1,
      '2003': 1,
      '2004': 1,
    },
    assistedPartners: [
      {
        uid: '2001',
        nickname: '钱多多',
        avatarText: '钱',
        avatarColor: '#E11D48',
        relationTag: '直属好友',
        partnerProgress: 9250,
        partnerStatus: 'IN_PROGRESS',
        shareCode: '520#QIANG2001#',
        todayHelpedByMe: 2,
        totalWithdrawCount: 18,
        lastInteractText: '12分钟前帮我助力过',
      },
      {
        uid: '2002',
        nickname: '桃子汽水',
        avatarText: '桃',
        avatarColor: '#EA580C',
        relationTag: '直属好友',
        partnerProgress: 7640,
        partnerStatus: 'IN_PROGRESS',
        shareCode: '520#XIA2002AB#',
        todayHelpedByMe: 9, // Convenient to test 10th success + 11th rejection!
        totalWithdrawCount: 14,
        lastInteractText: '再助 1 次达今日上限',
      },
      {
        uid: '2003',
        nickname: '山野清风',
        avatarText: '山',
        avatarColor: '#0284C7',
        relationTag: '直属好友',
        partnerProgress: 10000,
        partnerStatus: 'LOCKED_TODAY',
        shareCode: '520#ZHOU2003C#',
        todayHelpedByMe: 3,
        totalWithdrawCount: 9,
        lastInteractText: '对方今日已完成提现',
      },
      {
        uid: '2004',
        nickname: 'Momo.',
        avatarText: 'M',
        avatarColor: '#059669',
        relationTag: '直属好友',
        partnerProgress: 5420,
        partnerStatus: 'IN_PROGRESS',
        shareCode: '520#CHEN2004D#',
        todayHelpedByMe: 0,
        totalWithdrawCount: 6,
        lastInteractText: '1小时前帮我助力过',
      },
      {
        uid: '2005',
        nickname: '晚风不晚',
        avatarText: '晚',
        avatarColor: '#7C3AED',
        relationTag: '互助好友',
        partnerProgress: 8460,
        partnerStatus: 'IN_PROGRESS',
        shareCode: '520#SU2005WAN#',
        todayHelpedByMe: 2,
        totalWithdrawCount: 12,
        lastInteractText: '刚刚互相助力，进度冲刺中',
      },
    ],
    matrixApps: [
      {
        appId: 'app_weather_01',
        packageName: 'com.gnyq.weather',
        schemeUrl: 'gnyqweather://bridge',
        marketUrl: 'market://details?id=com.gnyq.weather',
        appName: '极速天气通',
        tagline: '分钟级降雨预报与空气指数',
        badgeText: '高额加速',
        iconKey: 'weather',
        taskDesc: '打开体验 30 秒',
        durationSec: 30,
        rewardProgress: 1200, // +12.00%
        completedToday: false,
        installed: true,
      },
      {
        appId: 'app_steps_02',
        packageName: 'com.gnyq.steps',
        schemeUrl: 'gnyqsteps://bridge',
        marketUrl: 'market://details?id=com.gnyq.steps',
        appName: '悦步计步宝',
        tagline: '每日走路打卡与健康统计',
        badgeText: '新上线',
        iconKey: 'steps',
        taskDesc: '打开体验 30 秒',
        durationSec: 30,
        rewardProgress: 850, // +8.50%
        completedToday: false,
        installed: true,
      },
      {
        appId: 'app_novel_03',
        packageName: 'com.gnyq.audio',
        schemeUrl: 'gnyqaudio://bridge',
        marketUrl: 'market://details?id=com.gnyq.audio',
        appName: '星辰听书',
        tagline: '精选有声读物与助眠故事',
        badgeText: '推荐',
        iconKey: 'novel',
        taskDesc: '完成 1 次签到',
        durationSec: 15,
        rewardProgress: 600, // +6.00%
        completedToday: false,
        installed: false,
      },
      {
        appId: 'app_clean_04',
        packageName: 'com.gnyq.cleaner',
        schemeUrl: 'gnyqcleaner://bridge',
        marketUrl: 'market://details?id=com.gnyq.cleaner',
        appName: '极净清理大师',
        tagline: '一键瘦身相册与缓存垃圾',
        badgeText: '新上线',
        iconKey: 'clean',
        taskDesc: '打开体验 30 秒',
        durationSec: 30,
        rewardProgress: 500, // +5.00%
        completedToday: true,
        installed: false,
      },
    ],
    withdrawRecords: [
      {
        orderNo: 'WD202612191842102',
        requestId: 'seed-req-2',
        roundNo: 2,
        amount: '5.20',
        channel: 'WECHAT',
        accountHint: '微信零钱 · 尾号8391',
        status: 'SUCCESS',
        createdAt: now - 1000 * 60 * 60 * 24,
      },
      {
        orderNo: 'WD202612171021558',
        requestId: 'seed-req-1',
        roundNo: 1,
        amount: '5.20',
        channel: 'ALIPAY',
        accountHint: '支付宝 · 138****5209',
        status: 'SUCCESS',
        createdAt: now - 1000 * 60 * 60 * 72,
      },
    ],
    ...createSeedTeam(now),
    processedRequestIds: {},
    processedAdTransIds: [],
    bridgePending: null,
    lastServerDateKey: getDateKeyFromMs(now),
    apiLogs: [],
  };
}

function loadState(): ServerState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as ServerState;
    if (typeof parsed.progress === 'number' && parsed.taskStatus) {
      const seed = createSeedTeam(Date.now());
      return {
        ...parsed,
        abMode: 'B',
        mallBrowseCompleted: Boolean(parsed.mallBrowseCompleted),
        mallBrowseCompletedAt:
          typeof parsed.mallBrowseCompletedAt === 'number' ? parsed.mallBrowseCompletedAt : 0,
        dailyInviteCandidates: Array.isArray(parsed.dailyInviteCandidates)
          ? parsed.dailyInviteCandidates
          : [],
        teamMembers: Array.isArray(parsed.teamMembers) && parsed.teamMembers.length > 0
          ? parsed.teamMembers
          : seed.teamMembers,
        commissionRecords: Array.isArray(parsed.commissionRecords) && parsed.commissionRecords.length > 0
          ? parsed.commissionRecords
          : seed.commissionRecords,
      };
    }
    }
  } catch {
    // Fallback to clean initial state if file is unreadable
  }
  return createInitialState();
}

function saveState(state: ServerState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Non-fatal in ephemeral containers
  }
}

let state = loadState();

function getDailyTaskStats(s: ServerState) {
  const mallDone = Boolean(s.mallBrowseCompleted);
  const adDone = clampBps(s.progress) === 10000;
  const candidates = Array.isArray(s.dailyInviteCandidates) ? s.dailyInviteCandidates : [];
  const qualifiedCount = candidates.filter((c) => c.status === 'QUALIFIED').length;
  const registeredPendingCount = candidates.filter((c) => c.status === 'REGISTERED_NO_AD').length;
  const inviteDone = qualifiedCount >= 1;
  const completedCount = (mallDone ? 1 : 0) + (adDone ? 1 : 0) + (inviteDone ? 1 : 0);
  return {
    mallDone,
    adDone,
    inviteDone,
    qualifiedCount,
    registeredPendingCount,
    completedCount,
    allCompleted: completedCount === 3,
    candidates,
  };
}

function recomputeTaskStatus(s: ServerState): void {
  if (s.taskStatus === 'LOCKED_TODAY') return;
  const stats = getDailyTaskStats(s);
  s.taskStatus = stats.allCompleted ? 'READY_WITHDRAW' : 'IN_PROGRESS';
}

function reconcileMidnight(s: ServerState): boolean {
  const now = getServerNow(s);
  const currentKey = getDateKeyFromMs(now);
  if (currentKey === s.lastServerDateKey) {
    return false;
  }

  // Strict daily 00:00 reset for ALL 3 tasks & progress
  s.progress = 0;
  s.taskStatus = 'IN_PROGRESS';
  s.lockExpireAt = 0;
  s.roundNo += 1;
  s.mallBrowseCompleted = false;
  s.mallBrowseCompletedAt = 0;
  s.dailyInviteCandidates = [];

  // Daily counters reset on 00:00
  s.todayWatchedCount = 0;
  s.incomingAssistByFriend = {};
  s.myAssistSlots = [];
  s.assistedPartners = s.assistedPartners.map((p) => ({
    ...p,
    todayHelpedByMe: 0,
    partnerStatus: p.partnerStatus === 'LOCKED_TODAY' ? 'IN_PROGRESS' : p.partnerStatus,
    partnerProgress: p.partnerStatus === 'LOCKED_TODAY' ? 1200 : p.partnerProgress,
    lastInteractText: '今日暂未互动，快去互相助力',
  }));
  s.matrixApps = s.matrixApps.map((app) => ({
    ...app,
    completedToday: false,
  }));
  s.lastServerDateKey = currentKey;
  saveState(s);
  return true;
}

function captureHeaders(req: Request): Record<string, string> {
  const pick = (name: string) => String(req.headers[name.toLowerCase()] || '');
  return {
    'X-Token': pick('x-token') || 'tk_guest_demo',
    'X-OAID': pick('x-oaid') || 'none',
    'X-Device-Id': pick('x-device-id') || 'none',
    'X-App-Version': pick('x-app-version') || '1.0.0',
    'X-Timestamp': pick('x-timestamp') || '',
    'X-Sign': pick('x-sign') || '',
  };
}

function recordLog(
  req: Request,
  status: number,
  durationMs: number,
  responseBody: unknown
): void {
  const entry: ApiTrafficLog = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    method: req.method,
    path: req.path,
    status,
    durationMs,
    timestamp: getServerNow(state),
    headers: captureHeaders(req),
    requestBody: req.method !== 'GET' ? req.body : undefined,
    responseBody,
  };
  state.apiLogs = [entry, ...state.apiLogs].slice(0, 20);
}

function buildTeamSummary(s: ServerState, now: number): TeamSummary {
  const members = s.teamMembers || [];
  const records = s.commissionRecords || [];
  const todayKey = getDateKeyFromMs(now);
  const directCount = members.filter((m) => m.tier === 'DIRECT').length;
  const indirectCount = members.filter((m) => m.tier === 'INDIRECT').length;
  const totalCommissionCents = members.reduce((sum, m) => sum + m.contributedCommissionCents, 0);
  const todayCommissionCents = records
    .filter((r) => getDateKeyFromMs(r.createdAt) === todayKey)
    .reduce((sum, r) => sum + r.commissionCents, 0);
  return {
    directRatePct: DIRECT_RATE_PCT,
    indirectRatePct: INDIRECT_RATE_PCT,
    directCount,
    indirectCount,
    totalCommissionCents,
    todayCommissionCents,
    members,
    commissionRecords: records,
  };
}

function buildHomeStateResponse(): HomeStateResponse {
  reconcileMidnight(state);
  recomputeTaskStatus(state);
  const now = getServerNow(state);
  const stats = getDailyTaskStats(state);
  return {
    serverNow: now,
    serverDateKey: state.lastServerDateKey,
    abMode: state.abMode,
    roundNo: state.roundNo,
    taskStatus: state.taskStatus,
    progress: clampBps(state.progress),
    targetAmount: '5.20',
    lockExpireAt: state.taskStatus === 'LOCKED_TODAY' ? state.lockExpireAt : 0,
    dailyTasks: {
      completedCount: stats.completedCount,
      totalRequired: 3,
      allCompleted: stats.allCompleted,
      mallBrowse: {
        completed: stats.mallDone,
        durationSec: 30,
        completedAt: state.mallBrowseCompletedAt || 0,
        matchedChannelName: '抖音精选好物馆',
      },
      adProgress: {
        completed: stats.adDone,
        progress: clampBps(state.progress),
      },
      validInvite: {
        completed: stats.inviteDone,
        requiredCount: 1,
        qualifiedCount: stats.qualifiedCount,
        registeredPendingCount: stats.registeredPendingCount,
        candidates: stats.candidates,
      },
    },
    adReward: {
      available: state.taskStatus !== 'LOCKED_TODAY' && !stats.adDone,
      hintText: '看视频单次最高可 +10%',
      todayWatchedCount: state.todayWatchedCount,
    },
    myAssist: {
      dailyMaxPerFriend: 10,
      todayTotalCount: state.myAssistSlots.length,
      shareCode: state.shareCode,
      slots: state.myAssistSlots,
      feed: state.myAssistFeed.slice(0, 12),
    },
    assistedPartners: state.assistedPartners,
    matrixApps: state.matrixApps,
    withdrawRecords: state.withdrawRecords,
    team: buildTeamSummary(state, now),
    bridgePending: state.bridgePending,
  };
}

function applyProgressDelta(deltaBps: number): number {
  const next = clampBps(state.progress + Math.trunc(deltaBps));
  const actualAdded = next - state.progress;
  state.progress = next;
  recomputeTaskStatus(state);
  return actualAdded;
}

function generateOrderNo(nowMs: number): string {
  const d = new Date(nowMs);
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `WD${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(
    d.getMinutes()
  )}${pad(d.getSeconds())}${Math.floor(100 + Math.random() * 900)}`;
}

async function startServer() {
  const app = express();

  // 联调期：本地 Web 预览把 /api 同源代理到后端（浏览器无法直接解析内网域名）
  // 原生 APK 构建不经过本代理，直接使用 .env 的 VITE_API_BASE_URL
  const devProxyTarget = process.env.VITE_DEV_PROXY_TARGET || process.env.DEV_PROXY_TARGET || '';
  if (devProxyTarget) {
    try {
      const target = new URL(devProxyTarget);
      const client = target.protocol === 'https:' ? https : http;
      app.use('/api', (req, res) => {
        const proxyReq = client.request(
          {
            hostname: target.hostname,
            port: target.port || (target.protocol === 'https:' ? 443 : 80),
            path: req.originalUrl,
            method: req.method,
            headers: {
              ...req.headers,
              host: target.host,
              origin: target.origin,
              referer: target.origin,
            },
          },
          (proxyRes) => {
            res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
            proxyRes.pipe(res);
          }
        );
        proxyReq.on('error', (err) => {
          console.error('[dev-proxy] 转发失败:', err.message);
          if (!res.headersSent) {
            res.status(502).json({
              rejectCode: 'UPSTREAM_ERROR',
              rejectMsg: `联调后端不可达：${err.message}`,
            });
          }
        });
        req.pipe(proxyReq);
      });
      console.log(`[dev-proxy] /api -> ${devProxyTarget}`);
    } catch (e) {
      console.error('[dev-proxy] 代理地址无效:', e);
    }
  }

  app.use(express.json());

  // Allow Capacitor Android/iOS WebView origins and configured CORS_ORIGINS
  const extraOrigins = String(process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowedOrigins = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...extraOrigins,
  ]);

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type,Authorization,X-Token,X-OAID,X-Device-Id,X-App-Version,X-Timestamp,X-Sign'
      );
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // 0. WeChat one-click login: exchange wxCode for openid/userinfo on the server side
  //    AppSecret 只存在服务端环境变量，绝不下发客户端
  app.post('/api/v1/auth/wechat/login', async (req: Request, res: Response) => {
    const t0 = Date.now();
    const { wxCode, inviteCode } = (req.body ?? {}) as { wxCode?: string; inviteCode?: string };
    const now = getServerNow(state);
    if (!wxCode || typeof wxCode !== 'string') {
      const body = {
        rejectCode: 'INVALID_PARAM',
        rejectMsg: '缺少微信授权 code',
        serverNow: now,
      };
      recordLog(req, 400, Date.now() - t0, body);
      res.status(400).json(body);
      return;
    }

    const appId = process.env.WECHAT_APP_ID || 'wx08421f89a643e310';
    const appSecret = process.env.WECHAT_APP_SECRET || '';
    const origin = String(req.headers.origin || '');
    const isNativeOrigin = [
      'https://localhost',
      'http://localhost',
      'capacitor://localhost',
      'ionic://localhost',
    ].includes(origin);

    if (!appSecret) {
      // 原生端必须配置 AppSecret；Web 预览（http://localhost:3000）返回演示登录态便于联调
      if (isNativeOrigin) {
        const body = {
          rejectCode: 'UPSTREAM_ERROR',
          rejectMsg: '服务端未配置 WECHAT_APP_SECRET，无法完成微信登录',
          serverNow: now,
        };
        recordLog(req, 500, Date.now() - t0, body);
        res.status(500).json(body);
        return;
      }
      const token = `tk_demo_${randomBytes(12).toString('hex')}`;
      const body = {
        token,
        tokenExpireAt: now + 7 * 24 * 60 * 60 * 1000,
        uid: '10086',
        nickname: '橘子海',
        avatarUrl: '',
        shareCode: state.shareCode,
        isNewUser: false,
        inviterUid: null,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, { ...body, token: 'tk_demo_***' });
      res.json(body);
      return;
    }

    try {
      const tokenUrl =
        `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${encodeURIComponent(appId)}` +
        `&secret=${encodeURIComponent(appSecret)}&code=${encodeURIComponent(wxCode)}&grant_type=authorization_code`;
      const tokenRes = await fetch(tokenUrl, { signal: AbortSignal.timeout(8000) });
      const tokenJson = (await tokenRes.json()) as {
        access_token?: string;
        openid?: string;
        unionid?: string;
        errcode?: number;
        errmsg?: string;
      };
      if (tokenJson.errcode || !tokenJson.access_token || !tokenJson.openid) {
        const body = {
          rejectCode: 'INVALID_PARAM',
          rejectMsg: `微信授权失败：${tokenJson.errmsg || 'code 无效或已过期'}`,
          serverNow: now,
        };
        recordLog(req, 400, Date.now() - t0, body);
        res.status(400).json(body);
        return;
      }

      // 获取用户昵称/头像（失败不阻断登录）
      let nickname = '微信用户';
      let avatarUrl = '';
      try {
        const userUrl =
          `https://api.weixin.qq.com/sns/userinfo?access_token=${encodeURIComponent(tokenJson.access_token)}` +
          `&openid=${encodeURIComponent(tokenJson.openid)}&lang=zh_CN`;
        const userRes = await fetch(userUrl, { signal: AbortSignal.timeout(8000) });
        const userJson = (await userRes.json()) as {
          nickname?: string;
          headimgurl?: string;
          errcode?: number;
        };
        if (!userJson.errcode) {
          if (userJson.nickname) nickname = userJson.nickname;
          if (userJson.headimgurl) avatarUrl = userJson.headimgurl;
        }
      } catch (e) {
        console.warn('[wechat] 获取用户信息失败（不影响登录）:', e);
      }

      const isNewUser = !state.wechatOpenId || state.wechatOpenId !== tokenJson.openid;
      state.wechatOpenId = tokenJson.openid;
      state.wechatNickname = nickname;
      state.wechatAvatarUrl = avatarUrl;
      saveState(state);

      const token = `tk_wx_${randomBytes(16).toString('hex')}`;
      const body = {
        token,
        tokenExpireAt: now + 7 * 24 * 60 * 60 * 1000,
        uid: '10086', // 演示版单用户；生产按 wx_openid 创建/查询用户并生成 uid
        nickname,
        avatarUrl,
        shareCode: state.shareCode,
        isNewUser,
        inviterUid: null,
        serverNow: now,
      };
      void inviteCode;
      recordLog(req, 200, Date.now() - t0, { ...body, token: 'tk_wx_***' });
      res.json(body);
    } catch (err) {
      console.error('[wechat] 调用微信接口失败:', err);
      const body = {
        rejectCode: 'UPSTREAM_ERROR',
        rejectMsg: '微信接口调用失败，请稍后重试',
        serverNow: now,
      };
      recordLog(req, 502, Date.now() - t0, body);
      res.status(502).json(body);
    }
  });

  // 1. Global config & AB mode switch
  app.get('/api/v1/app/config', (req: Request, res: Response) => {
    const t0 = Date.now();
    reconcileMidnight(state);
    const body = {
      abMode: state.abMode,
      serverNow: getServerNow(state),
      shareDomain: 'https://s.tt520.app',
      clipboardRegex: '520#[A-Za-z0-9]{8,16}#',
    };
    recordLog(req, 200, Date.now() - t0, body);
    res.json(body);
  });

  // 2. Full home state snapshot
  app.get('/api/v1/home/state', (req: Request, res: Response) => {
    const t0 = Date.now();
    const consumeBridge = req.query.consumeBridge === '1';
    const body = buildHomeStateResponse();
    if (consumeBridge && state.bridgePending) {
      state.bridgePending = null;
      saveState(state);
    }
    recordLog(req, 200, Date.now() - t0, {
      ...body,
      withdrawRecordsCount: body.withdrawRecords.length,
    });
    res.json(body);
  });

  // 3. Rewarded video credit (strict integer basis points)
  app.post('/api/v1/task/ad-reward', (req: Request, res: Response) => {
    const t0 = Date.now();
    reconcileMidnight(state);
    const now = getServerNow(state);
    const { adTransId, roundNo, simulateFail } = req.body ?? {};

    if (simulateFail) {
      const errBody = {
        accepted: false,
        rejectCode: 'RISK_CONTROL_INTERCEPT',
        rejectMsg: '广告校验未通过，已为您安全回滚进度，请完整观看视频后重试',
        addedProgress: 0,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 409, Date.now() - t0, errBody);
      res.status(409).json(errBody);
      return;
    }

    if (state.taskStatus === 'LOCKED_TODAY') {
      const errBody = {
        accepted: false,
        rejectCode: 'LOCKED_TODAY',
        rejectMsg: '今日 5.20 已到账并锁定，明日 00:00 开启新一轮',
        addedProgress: 0,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 400, Date.now() - t0, errBody);
      res.status(400).json(errBody);
      return;
    }

    if (state.taskStatus === 'READY_WITHDRAW') {
      const errBody = {
        accepted: false,
        rejectCode: 'ALREADY_FULL',
        rejectMsg: '当前已达 100.00%，请先点击【立即领取 5.20 元】',
        addedProgress: 0,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 400, Date.now() - t0, errBody);
      res.status(400).json(errBody);
      return;
    }

    if (typeof roundNo === 'number' && roundNo !== state.roundNo) {
      const errBody = {
        accepted: false,
        rejectCode: 'ROUND_MISMATCH',
        rejectMsg: '当前轮次已更新，请刷新首页状态',
        addedProgress: 0,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 409, Date.now() - t0, errBody);
      res.status(409).json(errBody);
      return;
    }

    if (typeof adTransId === 'string' && adTransId && state.processedAdTransIds.includes(adTransId)) {
      const dupBody = {
        accepted: false,
        rejectCode: 'DUPLICATE_AD_TRANS',
        rejectMsg: '该广告回调已入账，请勿重复提交',
        addedProgress: 0,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 409, Date.now() - t0, dupBody);
      res.status(409).json(dupBody);
      return;
    }

    // Integer random delta between 350 (3.50%) and 780 (7.80%)
    const requestedDelta = 350 + Math.floor(Math.random() * 431);
    const addedProgress = applyProgressDelta(requestedDelta);
    state.todayWatchedCount += 1;
    if (typeof adTransId === 'string' && adTransId) {
      state.processedAdTransIds = [adTransId, ...state.processedAdTransIds].slice(0, 60);
    }
    saveState(state);

    const okBody = {
      accepted: true,
      addedProgress,
      currentProgress: state.progress,
      taskStatus: state.taskStatus,
      serverNow: now,
    };
    recordLog(req, 200, Date.now() - t0, okBody);
    res.json(okBody);
  });

  // 4. Friend assist / Mutual help back (10x/day per friend cap)
  app.post('/api/v1/assist/help', (req: Request, res: Response) => {
    const t0 = Date.now();
    reconcileMidnight(state);
    const now = getServerNow(state);
    const { targetShareCode, targetUid, mode = 'help_back' } = req.body ?? {};

    if (mode === 'receive') {
      // Simulate a friend helping me via my share code
      const friendUid = String(targetUid || '2005');
      const count = state.incomingAssistByFriend[friendUid] || 0;
      if (count >= 10) {
        const body = {
          accepted: false,
          rejectCode: 'DAILY_FRIEND_LIMIT',
          rejectMsg: '今日已为该好友助力满 10 次啦，明天再来或帮其他好友助力吧！',
          helperAdded: 0,
          selfBonusAdded: 0,
          todayCountWithTarget: count,
          currentProgress: state.progress,
          taskStatus: state.taskStatus,
          serverNow: now,
        };
        recordLog(req, 200, Date.now() - t0, body);
        res.json(body);
        return;
      }

      if (state.taskStatus !== 'IN_PROGRESS') {
        const body = {
          accepted: false,
          rejectCode: state.taskStatus,
          rejectMsg:
            state.taskStatus === 'LOCKED_TODAY'
              ? '对方今日已领满 5.20 元，明天再来吧！'
              : '对方进度已满 100%，待对方提现即可',
          helperAdded: 0,
          selfBonusAdded: 0,
          todayCountWithTarget: count,
          currentProgress: state.progress,
          taskStatus: state.taskStatus,
          serverNow: now,
        };
        recordLog(req, 200, Date.now() - t0, body);
        res.json(body);
        return;
      }

      const delta = 220 + Math.floor(Math.random() * 181);
      const added = applyProgressDelta(delta);
      state.incomingAssistByFriend[friendUid] = count + 1;
      const palette = ['#DB2777', '#E11D48', '#D97706', '#2563EB', '#059669'];
      const names = ['晚风不晚', '小果同学', 'K.', '糯米团子', '大川'];
      const idx = (state.myAssistSlots.length + friendUid.charCodeAt(friendUid.length - 1)) % names.length;
      const nickname = req.body?.nickname || names[idx];
      state.myAssistSlots.unshift({
        helperUid: friendUid,
        nickname,
        avatarText: nickname.slice(0, 1),
        avatarColor: palette[idx % palette.length],
        addedProgress: added,
        timestamp: now,
      });
      state.myAssistFeed.unshift({
        id: `feed_${now}`,
        text: `刚刚 好友[${nickname}] 帮你助力 +${(added / 100).toFixed(2)}%`,
        timestamp: now,
      });
      saveState(state);

      const body = {
        accepted: true,
        rejectCode: '',
        rejectMsg: '',
        helperAdded: added,
        selfBonusAdded: 0,
        todayCountWithTarget: count + 1,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, body);
      res.json(body);
      return;
    }

    // Mutual help back to a partner or clipboard share code
    const partner = state.assistedPartners.find(
      (p) => (targetUid && p.uid === targetUid) || (targetShareCode && p.shareCode === targetShareCode)
    );

    if (!partner) {
      // Clipboard code belonging to a new friend outside the preset list
      const selfBonus = state.taskStatus === 'IN_PROGRESS' ? applyProgressDelta(180) : 0;
      const newUid = `ext_${Date.now().toString().slice(-4)}`;
      state.assistedPartners.unshift({
        uid: newUid,
        nickname: '新邀请好友',
        avatarText: '友',
        avatarColor: '#DB2777',
        relationTag: '口令助力',
        partnerProgress: 4200,
        partnerStatus: 'IN_PROGRESS',
        shareCode: String(targetShareCode || `520#NEW${newUid}#`),
        todayHelpedByMe: 1,
        lastInteractText: '刚刚通过口令协助',
      });
      state.myAssistFeed.unshift({
        id: `feed_${now}`,
        text: `刚刚 你通过口令为好友助力，获赠 +${(selfBonus / 100).toFixed(2)}%`,
        timestamp: now,
      });
      saveState(state);
      const body = {
        accepted: true,
        rejectCode: '',
        rejectMsg: '',
        helperAdded: 300,
        selfBonusAdded: selfBonus,
        todayCountWithTarget: 1,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, body);
      res.json(body);
      return;
    }

    if (partner.partnerStatus === 'LOCKED_TODAY') {
      const body = {
        accepted: false,
        rejectCode: 'TARGET_LOCKED_TODAY',
        rejectMsg: '对方今日已领满 5.20 元，明天 00:00 后再来回助吧',
        helperAdded: 0,
        selfBonusAdded: 0,
        todayCountWithTarget: partner.todayHelpedByMe,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, body);
      res.json(body);
      return;
    }

    if (partner.todayHelpedByMe >= 10) {
      const body = {
        accepted: false,
        rejectCode: 'DAILY_FRIEND_LIMIT',
        rejectMsg: '今日已为该好友助力满 10 次啦，明天再来或帮其他好友助力吧！',
        helperAdded: 0,
        selfBonusAdded: 0,
        todayCountWithTarget: partner.todayHelpedByMe,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, body);
      res.json(body);
      return;
    }

    partner.todayHelpedByMe += 1;
    const helperAdded = 300;
    partner.partnerProgress = clampBps(partner.partnerProgress + helperAdded);
    if (partner.partnerProgress === 10000) {
      partner.partnerStatus = 'READY_WITHDRAW';
    }
    partner.lastInteractText =
      partner.todayHelpedByMe >= 10 ? '今日已助满 10 次' : `刚刚回助 +3.00%`;

    const selfBonusAdded = state.taskStatus === 'IN_PROGRESS' ? applyProgressDelta(150) : 0;
    state.myAssistFeed.unshift({
      id: `feed_${now}`,
      text: `刚刚 你回助[${partner.nickname}]，自得 +${(selfBonusAdded / 100).toFixed(2)}%`,
      timestamp: now,
    });
    saveState(state);

    const body = {
      accepted: true,
      rejectCode: '',
      rejectMsg: '',
      helperAdded,
      selfBonusAdded,
      todayCountWithTarget: partner.todayHelpedByMe,
      currentProgress: state.progress,
      taskStatus: state.taskStatus,
      serverNow: now,
    };
    recordLog(req, 200, Date.now() - t0, body);
    res.json(body);
  });

  // 4b. Add mutual-assist friend by UID (bi-directional list appearance)
  app.post('/api/v1/assist/friends/add', (req: Request, res: Response) => {
    const t0 = Date.now();
    reconcileMidnight(state);
    const now = getServerNow(state);
    const rawId = String(req.body?.friendUid ?? '').trim();

    if (!rawId || rawId.length < 3 || rawId.length > 20) {
      const body = {
        accepted: false,
        rejectMsg: '请输入有效的好友 ID（3~20 位数字或字母）',
        assistedPartners: state.assistedPartners,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, body);
      res.json(body);
      return;
    }

    if (rawId === '10086') {
      const body = {
        accepted: false,
        rejectMsg: '不能添加自己为互助好友哦',
        assistedPartners: state.assistedPartners,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, body);
      res.json(body);
      return;
    }

    const exists = state.assistedPartners.find((p) => p.uid === rawId);
    if (exists) {
      const body = {
        accepted: false,
        rejectMsg: `好友「${exists.nickname}」(ID: ${rawId}) 已在你的好友列表中`,
        assistedPartners: state.assistedPartners,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, body);
      res.json(body);
      return;
    }

    const presetDirectory: Record<
      string,
      { nickname: string; avatarText: string; avatarColor: string; progress: number; withdrawCount: number }
    > = {
      '3088': { nickname: '小果同学', avatarText: '果', avatarColor: '#DB2777', progress: 8820, withdrawCount: 22 },
      '5266': { nickname: 'K.', avatarText: 'K', avatarColor: '#2563EB', progress: 6450, withdrawCount: 11 },
      '6618': { nickname: '糯米团子', avatarText: '糯', avatarColor: '#D97706', progress: 4300, withdrawCount: 4 },
    };

    const palette = ['#DB2777', '#2563EB', '#059669', '#D97706', '#7C3AED', '#E11D48'];
    const fallbackNames = ['半糖去冰', '阿泽', '青提苏打', '风起时', '小草莓', '南风知意'];
    let seed = 0;
    for (let i = 0; i < rawId.length; i += 1) seed = (seed * 31 + rawId.charCodeAt(i)) % 997;

    const preset = presetDirectory[rawId];
    const nickname = preset?.nickname ?? `${fallbackNames[seed % fallbackNames.length]}_${rawId.slice(-2)}`;
    const newFriend: AssistedPartner = {
      uid: rawId,
      nickname,
      avatarText: preset?.avatarText ?? nickname.slice(0, 1),
      avatarColor: preset?.avatarColor ?? palette[seed % palette.length],
      relationTag: '互助好友',
      partnerProgress: preset?.progress ?? (2000 + (seed % 70) * 100),
      partnerStatus: 'IN_PROGRESS',
      shareCode: `520#UID${rawId.toUpperCase()}#`,
      todayHelpedByMe: 0,
      totalWithdrawCount: preset?.withdrawCount ?? (1 + (seed % 15)),
      lastInteractText: '刚刚成为互助好友，双方列表已自动同步',
    };

    state.assistedPartners.unshift(newFriend);
    saveState(state);

    const body = {
      accepted: true,
      rejectMsg: '',
      friend: newFriend,
      assistedPartners: state.assistedPartners,
      serverNow: now,
    };
    recordLog(req, 200, Date.now() - t0, body);
    res.json(body);
  });

  // 4c. Remove mutual-assist friend
  app.post('/api/v1/assist/friends/remove', (req: Request, res: Response) => {
    const t0 = Date.now();
    reconcileMidnight(state);
    const now = getServerNow(state);
    const rawId = String(req.body?.friendUid ?? '').trim();
    state.assistedPartners = state.assistedPartners.filter((p) => p.uid !== rawId);
    saveState(state);

    const body = {
      ok: true,
      assistedPartners: state.assistedPartners,
      serverNow: now,
    };
    recordLog(req, 200, Date.now() - t0, body);
    res.json(body);
  });

  // 5. Withdraw 5.20 (strict idempotency + daily lock)
  app.post('/api/v1/withdraw/apply', (req: Request, res: Response) => {
    const t0 = Date.now();
    reconcileMidnight(state);
    const now = getServerNow(state);
    const { requestId, roundNo, channel = 'WECHAT', accountHint } = req.body ?? {};

    if (!requestId || typeof requestId !== 'string') {
      const errBody = {
        success: false,
        rejectCode: 'MISSING_REQUEST_ID',
        rejectMsg: '缺少防重 requestId，请重试',
        orderNo: '',
        amount: '0.00',
        taskStatus: state.taskStatus,
        lockExpireAt: state.lockExpireAt,
        serverNow: now,
      };
      recordLog(req, 400, Date.now() - t0, errBody);
      res.status(400).json(errBody);
      return;
    }

    // Strict idempotency replay for rapid multi-taps
    const existing = state.processedRequestIds[requestId];
    if (existing) {
      const replayBody = {
        success: true,
        idempotentReplay: true,
        orderNo: existing.orderNo,
        amount: existing.amount,
        taskStatus: state.taskStatus,
        lockExpireAt: state.lockExpireAt,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, replayBody);
      res.json(replayBody);
      return;
    }

    // Reject if already locked today (including system clock tampering defense!)
    if (state.taskStatus === 'LOCKED_TODAY') {
      const errBody = {
        success: false,
        rejectCode: 'LOCKED_TODAY',
        rejectMsg: '服务器时间校验：今日 5.20 额度已领满并锁定，明日 00:00 后开启新一轮',
        orderNo: '',
        amount: '0.00',
        taskStatus: state.taskStatus,
        lockExpireAt: state.lockExpireAt,
        serverNow: now,
      };
      recordLog(req, 403, Date.now() - t0, errBody);
      res.status(403).json(errBody);
      return;
    }

    // Strict 3-task daily gate check (all 3 tasks MUST be completed!)
    const gateStats = getDailyTaskStats(state);
    if (!gateStats.allCompleted || state.taskStatus !== 'READY_WITHDRAW') {
      const missing: string[] = [];
      if (!gateStats.mallDone) missing.push('闲逛商城30s');
      if (!gateStats.adDone) missing.push(`看广告满100%（当前${(state.progress / 100).toFixed(2)}%）`);
      if (!gateStats.inviteDone) missing.push('邀请1位有效新用户');
      const errBody = {
        success: false,
        rejectCode: 'TASKS_NOT_COMPLETE',
        rejectMsg: `还需完成：${missing.join('、')} 后才可提现 5.20 元`,
        orderNo: '',
        amount: '0.00',
        taskStatus: state.taskStatus,
        lockExpireAt: 0,
        serverNow: now,
      };
      recordLog(req, 400, Date.now() - t0, errBody);
      res.status(400).json(errBody);
      return;
    }

    const orderNo = generateOrderNo(now);
    const chosenChannel: WithdrawChannel = channel === 'ALIPAY' ? 'ALIPAY' : 'WECHAT';
    const record: WithdrawRecord = {
      orderNo,
      requestId,
      roundNo: typeof roundNo === 'number' ? roundNo : state.roundNo,
      amount: '5.20',
      channel: chosenChannel,
      accountHint:
        typeof accountHint === 'string' && accountHint.trim()
          ? accountHint.trim()
          : chosenChannel === 'WECHAT'
            ? '微信零钱 · 尾号8391'
            : '支付宝 · 138****5209',
      status: 'SUCCESS',
      createdAt: now,
    };

    state.withdrawRecords.unshift(record);
    state.processedRequestIds[requestId] = record;
    state.taskStatus = 'LOCKED_TODAY';
    state.lockExpireAt = getNextMidnightMs(now);
    saveState(state);

    const okBody = {
      success: true,
      idempotentReplay: false,
      orderNo: record.orderNo,
      amount: record.amount,
      taskStatus: state.taskStatus,
      lockExpireAt: state.lockExpireAt,
      serverNow: now,
    };
    recordLog(req, 200, Date.now() - t0, okBody);
    res.json(okBody);
  });

  // 6. Matrix app cross-app bridge completion
  app.post('/api/v1/matrix/complete', (req: Request, res: Response) => {
    const t0 = Date.now();
    reconcileMidnight(state);
    const now = getServerNow(state);
    const { appId } = req.body ?? {};
    const target = state.matrixApps.find((a) => a.appId === appId);
    if (!target) {
      const errBody = { accepted: false, rejectMsg: '未找到目标合作应用', serverNow: now };
      recordLog(req, 404, Date.now() - t0, errBody);
      res.status(404).json(errBody);
      return;
    }

    if (target.completedToday) {
      const dupBody = {
        accepted: false,
        duplicate: true,
        rejectMsg: '今日已完成该应用体验，请勿重复入账',
        appId: target.appId,
        appName: target.appName,
        addedProgress: 0,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, dupBody);
      res.json(dupBody);
      return;
    }

    if (state.taskStatus === 'LOCKED_TODAY') {
      const lockedBody = {
        accepted: false,
        rejectMsg: '今日已领满锁定，明日 00:00 后体验可获加速',
        appId: target.appId,
        appName: target.appName,
        addedProgress: 0,
        currentProgress: state.progress,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, lockedBody);
      res.json(lockedBody);
      return;
    }

    target.completedToday = true;
    target.installed = true;
    const addedProgress =
      state.taskStatus === 'IN_PROGRESS' ? applyProgressDelta(target.rewardProgress) : 0;

    if (addedProgress > 0) {
      state.bridgePending = {
        appId: target.appId,
        appName: target.appName,
        addedProgress,
        timestamp: now,
      };
    }
    saveState(state);

    const okBody = {
      accepted: true,
      appId: target.appId,
      appName: target.appName,
      addedProgress,
      currentProgress: state.progress,
      taskStatus: state.taskStatus,
      serverNow: now,
    };
    recordLog(req, 200, Date.now() - t0, okBody);
    res.json(okBody);
  });

  app.post('/api/v1/matrix/toggle-install', (req: Request, res: Response) => {
    const { appId } = req.body ?? {};
    const target = state.matrixApps.find((a) => a.appId === appId);
    if (target) {
      target.installed = !target.installed;
      saveState(state);
    }
    res.json({ ok: true, matrixApps: state.matrixApps });
  });

  // 5b. Complete Daily Task 1: Mall Browse 30s (auto-matched Douyin closed-loop commerce)
  app.post('/api/v1/task/mall-browse/complete', (req: Request, res: Response) => {
    const t0 = Date.now();
    reconcileMidnight(state);
    const now = getServerNow(state);
    if (state.taskStatus === 'LOCKED_TODAY') {
      const lockedBody = {
        accepted: false,
        rejectMsg: '今日 5.20 已领取锁定，明日 00:00 后重置任务',
        completed: state.mallBrowseCompleted,
        completedCount: getDailyTaskStats(state).completedCount,
        taskStatus: state.taskStatus,
        serverNow: now,
      };
      recordLog(req, 200, Date.now() - t0, lockedBody);
      res.json(lockedBody);
      return;
    }

    state.mallBrowseCompleted = true;
    state.mallBrowseCompletedAt = now;
    recomputeTaskStatus(state);
    saveState(state);

    const okBody = {
      accepted: true,
      completed: true,
      completedCount: getDailyTaskStats(state).completedCount,
      taskStatus: state.taskStatus,
      serverNow: now,
    };
    recordLog(req, 200, Date.now() - t0, okBody);
    res.json(okBody);
  });

  // 7. QA / PRD acceptance control endpoints
  app.get('/api/v1/dev/logs', (_req: Request, res: Response) => {
    res.json({ logs: state.apiLogs });
  });

  app.post('/api/v1/dev/control', (req: Request, res: Response) => {
    const { action, value } = req.body ?? {};
    const now = getServerNow(state);

    switch (action) {
      case 'setProgress': {
        const bps = clampBps(Number(value));
        state.progress = bps;
        state.lockExpireAt = 0;
        if (state.taskStatus === 'LOCKED_TODAY') state.taskStatus = 'IN_PROGRESS';
        recomputeTaskStatus(state);
        break;
      }
      case 'completeMallTask': {
        state.mallBrowseCompleted = true;
        state.mallBrowseCompletedAt = now;
        if (state.taskStatus === 'LOCKED_TODAY') state.taskStatus = 'IN_PROGRESS';
        recomputeTaskStatus(state);
        break;
      }
      case 'simulateInviteQualified': {
        const pending = state.dailyInviteCandidates.find((c) => c.status === 'REGISTERED_NO_AD');
        let qualifiedCandidate: ValidInviteCandidate;
        if (pending) {
          pending.status = 'QUALIFIED';
          pending.watchedAd = true;
          qualifiedCandidate = pending;
        } else {
          qualifiedCandidate = {
            uid: `4${Math.floor(100 + Math.random() * 899)}`,
            nickname: '奶糖甜不甜',
            avatarText: '糖',
            avatarColor: '#7C3AED',
            status: 'QUALIFIED',
            registeredAt: now,
            watchedAd: true,
          };
          state.dailyInviteCandidates.unshift(qualifiedCandidate);
        }
        // Automatically mirror bound direct invitee into mutual friend list
        if (!state.assistedPartners.some((p) => p.uid === qualifiedCandidate.uid)) {
          state.assistedPartners.unshift({
            uid: qualifiedCandidate.uid,
            nickname: qualifiedCandidate.nickname,
            avatarText: qualifiedCandidate.avatarText,
            avatarColor: qualifiedCandidate.avatarColor,
            relationTag: '直属好友',
            partnerProgress: 1850,
            partnerStatus: 'IN_PROGRESS',
            shareCode: `520#INV${qualifiedCandidate.uid}#`,
            todayHelpedByMe: 0,
            totalWithdrawCount: 0,
            lastInteractText: '扫码绑定上下级，已自动加入好友列表',
          });
        }
        if (state.taskStatus === 'LOCKED_TODAY') state.taskStatus = 'IN_PROGRESS';
        recomputeTaskStatus(state);
        break;
      }
      case 'completeAllTasks': {
        state.mallBrowseCompleted = true;
        state.mallBrowseCompletedAt = now;
        state.progress = 10000;
        state.lockExpireAt = 0;
        if (!state.dailyInviteCandidates.some((c) => c.status === 'QUALIFIED')) {
          const pending = state.dailyInviteCandidates.find((c) => c.status === 'REGISTERED_NO_AD');
          if (pending) {
            pending.status = 'QUALIFIED';
            pending.watchedAd = true;
          } else {
            state.dailyInviteCandidates.unshift({
              uid: '4002',
              nickname: '奶糖甜不甜',
              avatarText: '糖',
              avatarColor: '#7C3AED',
              status: 'QUALIFIED',
              registeredAt: now,
              watchedAd: true,
            });
          }
        }
        state.taskStatus = 'READY_WITHDRAW';
        break;
      }
      case 'fillIncomingLimit': {
        state.incomingAssistByFriend['2001'] = 9;
        break;
      }
      case 'advanceMidnight': {
        const nextMid = getNextMidnightMs(now) + 5000;
        state.simulatedOffsetMs += nextMid - now;
        reconcileMidnight(state);
        break;
      }
      case 'clearBridgePending': {
        state.bridgePending = null;
        break;
      }
      case 'resetAll': {
        state = createInitialState();
        break;
      }
      default:
        break;
    }

    state.abMode = 'B';
    saveState(state);
    res.json({
      ok: true,
      config: {
        abMode: 'B',
        serverNow: getServerNow(state),
        shareDomain: 'https://s.tt520.app',
        clipboardRegex: '520#[A-Za-z0-9]{8,16}#',
      },
      home: buildHomeStateResponse(),
      logs: state.apiLogs,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`天天520 server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
