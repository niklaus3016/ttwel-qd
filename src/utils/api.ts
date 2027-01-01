import type {
  AbMode,
  AdRewardResponse,
  ApiTrafficLog,
  AppConfigResponse,
  AppUpdateInfo,
  AssistHelpResponse,
  CpsOrderPlatform,
  CpsOrderScope,
  CpsOrdersResponse,
  CpsOrderStatus,
  CpsReportPeriod,
  CpsReportResponse,
  HomeStateResponse,
  InviteBindResponse,
  JPushDeviceRegistrationPayload,
  JPushDeviceRegistrationResponse,
  MallBrowseCompleteResponse,
  MatrixAppItem,
  MatrixCompleteResponse,
  WithdrawApplyResponse,
  WithdrawChannel,
} from '../types/prd';

const DEVICE_STORAGE_KEY = 'tt520_device_fingerprint';
const AUTH_TOKEN_STORAGE_KEY = 'tt520_auth_token';
const DEFAULT_REQUEST_TIMEOUT_MS = 12000;
const OPTIONAL_REQUEST_TIMEOUT_MS = 5000;

export function getAuthToken(): string {
  try {
    // 未登录（游客态）返回空字符串，请求头不携带 X-Token（后端不认演示 token）
    return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token: string): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearAuthToken(): void {
  setAuthToken('');
}

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing) return existing;
    const id = `and_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    localStorage.setItem(DEVICE_STORAGE_KEY, id);
    return id;
  } catch {
    return 'and_demo_device';
  }
}

function buildPrdHeaders(path: string, ts: number): Record<string, string> {
  const deviceId = getOrCreateDeviceId();
  const oaid = `OAID-${deviceId.slice(-8).toUpperCase()}-520`;
  // Lightweight deterministic signature preview matching Android OkHttp interceptor
  const signRaw = `${path}:${ts}:${deviceId}`;
  let hash = 2166136261;
  for (let i = 0; i < signRaw.length; i++) {
    hash ^= signRaw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const sign = `sig_${(hash >>> 0).toString(16).padStart(8, '0')}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-OAID': oaid,
    'X-Device-Id': deviceId,
    'X-App-Version': '1.0.0',
    'X-Timestamp': String(ts),
    'X-Sign': sign,
  };
  const token = getAuthToken();
  if (token) {
    headers['X-Token'] = token;
  }
  return headers;
}

const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(url, options);
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ status: number; data: T }> {
  const ts = Date.now();
  const headers = {
    ...buildPrdHeaders(path, ts),
    ...(options.headers as Record<string, string> | undefined),
  };
  const isGet = !options.method || options.method.toUpperCase() === 'GET';
  const res = await fetchWithTimeout(
    resolveApiUrl(path),
    { ...options, headers, ...(isGet ? { cache: 'no-store' as RequestCache } : {}) },
    DEFAULT_REQUEST_TIMEOUT_MS
  );
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

/**
 * Reserved backend-optional fetch helper: returns null gracefully if the backend
 * has not yet implemented the endpoint (404 / HTML fallback / network unavailable).
 */
async function requestOptionalJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<T | null> {
  try {
    const ts = Date.now();
    const headers = {
      ...buildPrdHeaders(path, ts),
      ...(options.headers as Record<string, string> | undefined),
    };
    const res = await fetchWithTimeout(
      resolveApiUrl(path),
      { ...options, headers },
      OPTIONAL_REQUEST_TIMEOUT_MS
    );
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function copyTextWithFallback(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted Android WebView / non-focused context
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const prdApi = {
  getConfig: () => requestJson<AppConfigResponse>('/api/v1/app/config'),
  /**
   * [预留后端接口] B 版版本更新检测
   * GET /api/v1/app/version/check?platform=android&versionCode=1&versionName=1.0.0&abMode=B
   */
  checkAppVersion: (params: {
    platform: 'android' | 'ios' | 'web';
    versionCode: number;
    versionName: string;
    abMode: AbMode;
  }) => {
    const qs = new URLSearchParams({
      platform: params.platform,
      versionCode: String(params.versionCode),
      versionName: params.versionName,
      abMode: params.abMode,
    }).toString();
    return requestOptionalJson<AppUpdateInfo>(`/api/v1/app/version/check?${qs}`);
  },
  /**
   * [预留后端接口] 极光推送设备注册（登录成功后上报 registrationId / alias / 厂商）
   * POST /api/v1/push/jpush/register
   */
  registerJPushDevice: (payload: JPushDeviceRegistrationPayload) =>
    requestOptionalJson<JPushDeviceRegistrationResponse>('/api/v1/push/jpush/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  /**
   * [预留后端接口] 极光推送退出登录解绑（避免切换账号串推）
   * POST /api/v1/push/jpush/unregister
   */
  unregisterJPushDevice: (payload: { registrationId: string; alias?: string }) =>
    requestOptionalJson<{ ok: boolean }>('/api/v1/push/jpush/unregister', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  /**
   * [预留后端接口] 极光推送到达/点击回执埋点
   * POST /api/v1/push/jpush/ack
   */
  ackJPushMessage: (payload: { msgId: string; action: 'received' | 'clicked' }) =>
    requestOptionalJson<{ ok: boolean }>('/api/v1/push/jpush/ack', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  /**
   * 微信一键登录（后端用 wxCode + AppSecret 换取 openid/用户信息并签发 token）
   * POST /api/v1/auth/wechat/login
   */
  loginWithWeChat: (payload: { wxCode: string; inviteCode?: string }) =>
    requestJson<{
      token: string;
      tokenExpireAt?: number;
      uid: string;
      nickname: string;
      avatarUrl: string;
      shareCode?: string;
      isNewUser: boolean;
      inviterUid?: string | null;
      needsInviteBind?: boolean;
      serverNow?: number;
      rejectCode?: string;
      rejectMsg?: string;
    }>('/api/v1/auth/wechat/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  /**
   * 新用户首次登录后填写邀请人 ID，填写即永久绑定
   * POST /api/v1/invite/bind
   */
  bindInviter: (payload: { inviterUid: string }) =>
    requestJson<InviteBindResponse>('/api/v1/invite/bind', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  /**
   * [预留后端接口] 四大联盟 CPS 选品与搜索
   * GET /api/v1/cps/products?platform=douyin|taobao|pinduoduo|jd&category=全部&keyword=&page=1&pageSize=20
   */
  getCpsProducts: (params: {
    platform: CpsOrderPlatform;
    category?: string;
    keyword?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const query = new URLSearchParams({
      platform: params.platform,
      category: params.category ?? '全部',
      keyword: params.keyword ?? '',
      page: String(params.page ?? 1),
      pageSize: String(params.pageSize ?? 20),
    });
    return requestOptionalJson<{ items: unknown[]; total: number; hasMore: boolean }>(
      `/api/v1/cps/products?${query.toString()}`
    );
  },
  /**
   * [预留后端接口] 生成联盟专属推广转链与口令
   * POST /api/v1/cps/convert-link
   */
  convertCpsLink: (payload: {
    platform: CpsOrderPlatform;
    productId: string;
    action: 'copy_coupon' | 'buy_now';
  }) =>
    requestOptionalJson<{
      commandText: string;
      deepLink: string;
      h5FallbackUrl: string;
      pidTrackingId: string;
    }>('/api/v1/cps/convert-link', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  /**
   * [预留后端接口] 查询金币账户余额与待结算金币
   * GET /api/v1/coins/wallet
   */
  getCoinsWallet: () =>
    requestOptionalJson<{
      goldCoins: number;
      pendingCoins: number;
      coinsPerYuan: number;
    }>('/api/v1/coins/wallet'),
  /**
   * [预留后端接口] 金币提现到微信零钱（1000 金币 = 1 元，按 requestId 幂等）
   * POST /api/v1/coins/withdraw
   */
  withdrawCoins: (payload: {
    requestId: string;
    coins: number;
    channel: WithdrawChannel;
  }) =>
    requestOptionalJson<{
      success: boolean;
      orderNo?: string;
      remainingCoins?: number;
      rejectMsg?: string;
    }>('/api/v1/coins/withdraw', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  /**
   * [Reserved Backend API] Query CPS Shopping Orders (Self / Team)
   * GET /api/v1/cps/orders?scope=self|team&platform=all|douyin|taobao|pinduoduo|jd&status=all|PENDING_SETTLE|SETTLED|INVALID&keyword=&page=1&pageSize=20
   */
  getCpsOrders: (params: {
    scope: CpsOrderScope;
    platform?: CpsOrderPlatform | 'all';
    status?: CpsOrderStatus | 'all';
    keyword?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const query = new URLSearchParams({
      scope: params.scope,
      platform: params.platform ?? 'all',
      status: params.status ?? 'all',
      keyword: params.keyword ?? '',
      page: String(params.page ?? 1),
      pageSize: String(params.pageSize ?? 20),
    });
    return requestOptionalJson<CpsOrdersResponse>(`/api/v1/cps/orders?${query.toString()}`);
  },
  /**
   * [Reserved Backend API] Query CPS Earnings Report by Period
   * GET /api/v1/cps/report?period=today|yesterday|month|last_month
   */
  getCpsReport: (period: CpsReportPeriod) => {
    const query = new URLSearchParams({ period });
    return requestOptionalJson<CpsReportResponse>(`/api/v1/cps/report?${query.toString()}`);
  },
  getHomeState: (consumeBridge = false) =>
    requestJson<HomeStateResponse>(`/api/v1/home/state${consumeBridge ? '?consumeBridge=1' : ''}`),
  claimAdReward: (payload: {
    adTransId: string;
    adSlotId: string;
    roundNo: number;
    simulateFail?: boolean;
    ecpm?: number;
    deviceId?: string;
  }) =>
    requestJson<AdRewardResponse>('/api/v1/task/ad-reward', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitAssist: (payload: {
    targetShareCode?: string;
    targetUid?: string;
    adTransId?: string;
    adSlotId?: string;
    ecpm?: number;
    deviceId?: string;
    mode?: 'receive' | 'help_back';
    nickname?: string;
  }) =>
    requestJson<AssistHelpResponse>('/api/v1/assist/help', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addAssistFriend: (friendUid: string) =>
    requestJson<{
      accepted: boolean;
      rejectMsg: string;
      friend?: HomeStateResponse['assistedPartners'][number];
      assistedPartners: HomeStateResponse['assistedPartners'];
      serverNow: number;
    }>('/api/v1/assist/friends/add', {
      method: 'POST',
      body: JSON.stringify({ friendUid }),
    }),
  removeAssistFriend: (friendUid: string) =>
    requestJson<{
      ok: boolean;
      assistedPartners: HomeStateResponse['assistedPartners'];
      serverNow: number;
    }>('/api/v1/assist/friends/remove', {
      method: 'POST',
      body: JSON.stringify({ friendUid }),
    }),
  applyWithdraw: (payload: {
    requestId: string;
    roundNo: number;
    channel: WithdrawChannel;
    accountHint?: string;
  }) =>
    requestJson<WithdrawApplyResponse>('/api/v1/withdraw/apply', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  completeMallBrowse: (payload?: { durationSec?: number; adTransId?: string; slotId?: string }) =>
    requestJson<MallBrowseCompleteResponse>('/api/v1/task/mall-browse/complete', {
      method: 'POST',
      body: JSON.stringify({ durationSec: 30, ...payload }),
    }),
  completeMatrixApp: (appId: string) =>
    requestJson<MatrixCompleteResponse>('/api/v1/matrix/complete', {
      method: 'POST',
      body: JSON.stringify({ appId }),
    }),
  toggleMatrixInstall: (appId: string) =>
    requestJson<{ ok: boolean; matrixApps: MatrixAppItem[] }>('/api/v1/matrix/toggle-install', {
      method: 'POST',
      body: JSON.stringify({ appId }),
    }),
  getLogs: () => requestJson<{ logs: ApiTrafficLog[] }>('/api/v1/dev/logs'),
  devControl: (action: string, value?: unknown) =>
    requestJson<{
      ok: boolean;
      config: AppConfigResponse;
      home: HomeStateResponse;
      logs: ApiTrafficLog[];
    }>('/api/v1/dev/control', {
      method: 'POST',
      body: JSON.stringify({ action, value }),
    }),
};

// Audio + Vibration feedback (respects mute setting)
let audioCtx: AudioContext | null = null;

export function playCoinFeedback(muted: boolean, type: 'coin' | 'success' | 'error' = 'coin'): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(type === 'error' ? [25, 40, 25] : 30);
    }
  } catch {
    // Ignore on unsupported devices
  }

  if (muted || typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(988, now);
      osc.frequency.exponentialRampToValueAtTime(1319, now + 0.085);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(784, now);
      osc.frequency.setValueAtTime(988, now + 0.08);
      osc.frequency.setValueAtTime(1319, now + 0.16);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now);
      osc.stop(now + 0.38);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(180, now + 0.14);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  } catch {
    // Ignore audio errors
  }
}

export function clearPageStateCache(): void {
  try {
    sessionStorage.removeItem('tt520_page_snapshot');
    localStorage.removeItem('tt520_page_snapshot');
  } catch {
    // Ignore storage errors
  }
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
