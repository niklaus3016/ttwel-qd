export type AbMode = 'A' | 'B';

export type TaskStatus = 'IN_PROGRESS' | 'READY_WITHDRAW' | 'LOCKED_TODAY';

export type WithdrawChannel = 'WECHAT' | 'ALIPAY';

export type WithdrawStatus = 'PROCESSING' | 'SUCCESS' | 'FAILED';

export type AppUpdateChannel = 'APK' | 'HOT_BUNDLE';

export interface AppUpdateInfo {
  hasUpdate: boolean;
  channel: AppUpdateChannel;
  latestVersionCode: number;
  latestVersionName: string;
  minSupportedVersionCode?: number;
  forceUpdate: boolean;
  title: string;
  releaseNotes: string[];
  downloadUrl: string;
  fileSizeText?: string;
  sha256?: string;
  /** Defaults to ['B'] so A-mode review builds never show update prompts */
  effectiveAbModes?: AbMode[];
}

export type PushTargetTab = 'redpacket' | 'douyin' | 'taobao' | 'pinduoduo' | 'jd' | 'profile';
export type PushTargetSubPage = 'team' | 'ledger' | 'poster' | 'cps_orders' | 'cps_report';

export interface JPushMessagePayload {
  msgId: string;
  title: string;
  content: string;
  receivedAt: number;
  extras?: {
    targetTab?: PushTargetTab;
    targetSubPage?: PushTargetSubPage;
    ledgerTab?: 'withdraw' | 'commission';
    cpsOrderScope?: CpsOrderScope;
    cpsOrderStatus?: CpsOrderStatus | 'all';
    action?: 'open_withdraw' | 'open_assist' | 'open_update' | 'open_rules';
  };
}

export interface JPushDeviceRegistrationPayload {
  registrationId: string;
  alias: string;
  tags: string[];
  platform: 'android' | 'ios' | 'web';
  vendor: string;
  appVersion: string;
  notificationsEnabled: boolean;
}

export interface JPushDeviceRegistrationResponse {
  ok: boolean;
  boundAlias?: string;
  serverNow?: number;
}

export interface AppConfigResponse {
  abMode: AbMode;
  serverNow: number;
  shareDomain: string;
  clipboardRegex: string;
  /** 通用 APK 下载地址（邀请海报二维码内容，所有用户一致） */
  downloadUrl?: string;
  /** 公司官方邀请人 ID，默认 000000 */
  officialInviterUid?: string;
  /** Optional version update payload returned directly inside app config */
  update?: AppUpdateInfo;
}

export const DEFAULT_APK_DOWNLOAD_URL =
  'https://hrwrrilglrpi.sealoshzh.site/download/tt520-latest.apk';
export const DEFAULT_OFFICIAL_INVITER_UID = '000000';

export interface AssistSlot {
  helperUid: string;
  nickname: string;
  avatarText: string;
  avatarColor: string;
  /** 微信真实头像 URL（后端返回时优先展示，缺失则用昵称首字占位） */
  avatarUrl?: string | null;
  addedProgress: number; // integer progress units (5200 = 100%)
  timestamp: number;
}

export interface AssistFeedItem {
  id: string;
  text: string;
  timestamp: number;
}

export interface AssistedPartner {
  uid: string;
  nickname: string;
  avatarText: string;
  avatarColor: string;
  /** 微信真实头像 URL（后端返回时优先展示，缺失则用昵称首字占位） */
  avatarUrl?: string | null;
  relationTag: string;
  partnerProgress: number; // integer progress units (5200 = 100%)
  partnerStatus: TaskStatus;
  shareCode: string;
  todayHelpedByMe: number; // 0..10
  totalWithdrawCount?: number; // cumulative ¥5.20 red packets claimed
  lastInteractText: string;
}

export interface MatrixAppItem {
  appId: string;
  packageName: string;
  schemeUrl: string;
  marketUrl: string;
  appName: string;
  tagline: string;
  badgeText: string;
  iconKey: 'weather' | 'steps' | 'novel' | 'clean';
  taskDesc: string;
  durationSec: number;
  rewardProgress: number; // integer basis points
  completedToday: boolean;
  installed: boolean;
}

export interface WithdrawRecord {
  orderNo: string;
  requestId: string;
  roundNo: number;
  amount: string;
  channel: WithdrawChannel;
  accountHint: string;
  status: WithdrawStatus;
  createdAt: number;
}

export interface BridgePendingBonus {
  appId: string;
  appName: string;
  addedProgress: number;
  timestamp: number;
}

export type TeamTier = 'DIRECT' | 'INDIRECT';

export interface TeamMember {
  uid: string;
  nickname: string;
  avatarText: string;
  avatarColor: string;
  /** 微信真实头像 URL（后端返回时优先展示，缺失则用昵称首字占位） */
  avatarUrl?: string | null;
  tier: TeamTier;
  inviterName?: string;
  joinedAt: number;
  withdrawCount: number;
  totalWithdrawCents: number;
  commissionRatePct: number;
  contributedCommissionCents: number;
}

export interface CommissionRecord {
  id: string;
  fromUid: string;
  fromNickname: string;
  tier: TeamTier;
  sourceWithdrawCents: number;
  ratePct: number;
  commissionCents: number;
  createdAt: number;
}

export interface TeamSummary {
  directRatePct: number;
  indirectRatePct: number;
  directCount: number;
  indirectCount: number;
  totalCommissionCents: number;
  todayCommissionCents: number;
  members: TeamMember[];
  commissionRecords: CommissionRecord[];
}

export interface DailyMallTask {
  completed: boolean;
  durationSec: number;
  completedAt: number;
  matchedChannelName: string;
}

export type ValidInviteCandidateStatus = 'REGISTERED_NO_AD' | 'QUALIFIED' | 'EXISTING_USER';

export interface ValidInviteCandidate {
  uid: string;
  nickname: string;
  avatarText: string;
  avatarColor: string;
  /** 微信真实头像 URL（后端返回时优先展示，缺失则用昵称首字占位） */
  avatarUrl?: string | null;
  status: ValidInviteCandidateStatus;
  registeredAt: number;
  watchedAd: boolean;
}

export interface DailyInviteTask {
  completed: boolean;
  requiredCount: number;
  qualifiedCount: number;
  registeredPendingCount: number;
  candidates: ValidInviteCandidate[];
}

export interface HomeStateResponse {
  serverNow: number;
  serverDateKey: string;
  abMode: AbMode;
  roundNo: number;
  taskStatus: TaskStatus;
  progress: number; // integer progress units, 0..progressFull (5200 = 5.20元 = 100%)
  progressFull?: number; // full progress value from backend, defaults to 5200
  targetAmount: string;
  lockExpireAt: number;
  /** 新用户首次微信登录后尚未填写邀请人 ID 时为 true */
  needsInviteBind?: boolean;
  inviterUid?: string | null;
  dailyTasks: {
    completedCount: number; // 0..3
    totalRequired: number; // 3
    allCompleted: boolean;
    mallBrowse: DailyMallTask;
    adProgress: {
      completed: boolean;
      progress: number;
      progressFull?: number;
    };
    validInvite: DailyInviteTask;
  };
  adReward: {
    available: boolean;
    hintText: string;
    todayWatchedCount: number;
  };
  myAssist: {
    dailyMaxPerFriend: number;
    /** 每人每日最多可助力好友总次数，默认 30 */
    dailyMaxTotal?: number;
    /** 今日已助力好友总次数（我帮助别人，不是收到的助力） */
    todayHelpedCount?: number;
    todayTotalCount: number;
    shareCode: string;
    slots: AssistSlot[];
    feed: AssistFeedItem[];
  };
  assistedPartners: AssistedPartner[];
  matrixApps: MatrixAppItem[];
  withdrawRecords: WithdrawRecord[];
  team: TeamSummary;
  bridgePending: BridgePendingBonus | null;
}

export interface InviteBindResponse {
  success: boolean;
  inviterUid?: string;
  inviterNickname?: string;
  rejectCode?: string;
  rejectMsg?: string;
  serverNow?: number;
}

export interface AdRewardResponse {
  accepted: boolean;
  rejectCode?: string;
  rejectMsg?: string;
  addedProgress: number;
  currentProgress: number;
  progressFull?: number;
  taskStatus: TaskStatus;
  serverNow: number;
}

export interface AssistHelpResponse {
  accepted: boolean;
  rejectCode: string;
  rejectMsg: string;
  helperAdded: number;
  selfBonusAdded: number;
  todayCountWithTarget: number;
  currentProgress: number;
  taskStatus: TaskStatus;
  serverNow: number;
}

export interface WithdrawApplyResponse {
  success: boolean;
  idempotentReplay?: boolean;
  rejectCode?: string;
  rejectMsg?: string;
  orderNo: string;
  amount: string;
  taskStatus: TaskStatus;
  lockExpireAt: number;
  serverNow: number;
}

export interface MatrixCompleteResponse {
  accepted: boolean;
  duplicate?: boolean;
  rejectMsg?: string;
  appId: string;
  appName: string;
  addedProgress: number;
  currentProgress: number;
  taskStatus: TaskStatus;
  serverNow: number;
}

export interface MallBrowseCompleteResponse {
  accepted: boolean;
  rejectMsg?: string;
  completed: boolean;
  completedCount: number;
  taskStatus: TaskStatus;
  serverNow: number;
}

export interface ApiTrafficLog {
  id: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  timestamp: number;
  headers: Record<string, string>;
  requestBody?: unknown;
  responseBody: unknown;
}

export type CpsOrderScope = 'self' | 'team';
export type CpsOrderStatus = 'PENDING_SETTLE' | 'SETTLED' | 'INVALID';
export type CpsOrderPlatform = 'douyin' | 'taobao' | 'pinduoduo' | 'jd';
export type CpsReportPeriod = 'today' | 'yesterday' | 'month' | 'last_month';

export interface CpsOrderItem {
  id: string;
  orderNo: string;
  platform: CpsOrderPlatform;
  scope: CpsOrderScope;
  status: CpsOrderStatus;
  productId: string;
  productTitle: string;
  productImage: string;
  shopName: string;
  payAmountCents: number;
  /** Coins attributed to current user (self full rebate OR L1/L2 team commission coins) */
  rewardCoins: number;
  /** Full base rebate coins of the order (for transparent team commission calculation display) */
  orderBaseCoins?: number;
  createdAt: number;
  settledAt?: number;
  invalidReason?: string;
  buyerNickname?: string;
  teamTier?: 'DIRECT' | 'INDIRECT';
  teamRatePct?: number;
}

export interface CpsOrdersResponse {
  items: CpsOrderItem[];
  total: number;
  pendingCoins: number;
  settledCoins: number;
  statusCounts?: {
    all: number;
    pending: number;
    settled: number;
    invalid: number;
  };
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface CpsReportBucket {
  orderCount: number;
  rewardCoins: number;
}

export interface CpsPlatformBreakdown {
  platform: CpsOrderPlatform;
  orderCount: number;
  rewardCoins: number;
}

export interface CpsReportResponse {
  totalSettledCoins: number;
  pendingCoins: number;
  period: CpsReportPeriod;
  effective: CpsReportBucket;
  selfOrders: CpsReportBucket;
  teamOrders: CpsReportBucket;
  platformBreakdown: CpsPlatformBreakdown[];
}

export const DEFAULT_PROGRESS_FULL = 5200;

export const resolveProgressFull = (progressFull?: number): number => {
  const value = Number(progressFull);
  return Number.isFinite(value) && value > 0 ? Math.trunc(value) : DEFAULT_PROGRESS_FULL;
};

export const formatBpsPercent = (
  bps: number,
  progressFull: number = DEFAULT_PROGRESS_FULL
): string => {
  const full = resolveProgressFull(progressFull);
  const safe = Math.max(0, Math.min(full, Math.trunc(bps)));
  const hundredths = Math.round((safe / full) * 10000);
  const intPart = Math.floor(hundredths / 100);
  const fracPart = String(hundredths % 100).padStart(2, '0');
  return `${intPart}.${fracPart}%`;
};

export const formatRemainingBps = (
  bps: number,
  progressFull: number = DEFAULT_PROGRESS_FULL
): string => {
  const full = resolveProgressFull(progressFull);
  const remain = Math.max(0, full - Math.trunc(bps));
  return formatBpsPercent(remain, full);
};

export const formatCountdown = (msRemaining: number): string => {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
};

export const formatCentsYuan = (cents: number): string => {
  const safe = Math.max(0, Math.trunc(cents));
  const yuan = Math.floor(safe / 100);
  const fen = String(safe % 100).padStart(2, '0');
  return `${yuan}.${fen}`;
};
