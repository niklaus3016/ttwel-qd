import WeChatAuth from '../plugins/WeChatAuthPlugin';
import { isNativeAndroid } from './nativeBridge';
import { prdApi, setAuthToken } from './api';
import { applyWeChatProfile } from './assets';

export interface WeChatLoginUser {
  uid: string;
  nickname: string;
  avatarUrl: string;
  shareCode?: string;
  isNewUser: boolean;
  inviterUid?: string | null;
  needsInviteBind?: boolean;
}

function extractErrorCode(err: unknown): string {
  if (!err || typeof err !== 'object') return '';
  const e = err as { code?: unknown; message?: unknown };
  if (typeof e.code === 'string') return e.code;
  if (typeof e.message === 'string') {
    const m = e.message.match(/^(WECHAT_[A-Z_]+)/);
    if (m) return m[1];
  }
  return '';
}

export function mapWeChatAuthError(err: unknown): string {
  const code = extractErrorCode(err);
  switch (code) {
    case 'WECHAT_NOT_INSTALLED':
      return '请先安装微信客户端后再登录';
    case 'WECHAT_USER_CANCEL':
      return '已取消微信登录';
    case 'WECHAT_AUTH_DENIED':
      return '您已拒绝微信授权，请重试';
    case 'WECHAT_SEND_REQ_FAILED':
      return '拉起微信失败，请重试';
    case 'WECHAT_AUTH_IN_PROGRESS':
      return '微信授权正在进行中，请稍候';
    case 'WECHAT_AUTH_TIMEOUT':
      return '微信授权超时，请重试';
    case 'WECHAT_STATE_MISMATCH':
      return '微信授权校验失败，请重试';
    default: {
      const msg = err instanceof Error ? err.message : '';
      if (msg && !msg.startsWith('WECHAT_')) return msg;
      return '微信授权失败，请重试';
    }
  }
}

/** 第一步：拉起微信客户端授权，获取一次性 code */
export async function requestWeChatAuthCode(): Promise<string> {
  if (!isNativeAndroid()) {
    throw new Error('微信登录仅支持 Android 原生端');
  }
  let installed = false;
  try {
    const res = await WeChatAuth.isWeChatInstalled();
    installed = !!res?.installed;
  } catch {
    installed = false;
  }
  if (!installed) {
    throw new Error('请先安装微信客户端后再登录');
  }
  const state = `tt520_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const res = await WeChatAuth.login({ state });
  if (!res?.code) {
    throw new Error('微信授权失败，请重试');
  }
  return res.code;
}

/**
 * 完整微信登录：原生微信授权拿 code -> 调业务后端 /auth/wechat/login 换取 token 与用户信息
 * （AppSecret 只在后端使用，绝不下发客户端）
 */
export async function performWeChatLogin(inviteCode?: string): Promise<WeChatLoginUser> {
  let code: string;
  try {
    code = await requestWeChatAuthCode();
  } catch (err) {
    throw new Error(mapWeChatAuthError(err));
  }

  let result: Awaited<ReturnType<typeof prdApi.loginWithWeChat>>;
  try {
    result = await prdApi.loginWithWeChat({ wxCode: code, inviteCode });
  } catch {
    throw new Error('网络异常，登录失败，请稍后重试');
  }

  const { status, data } = result;
  if (status >= 400 || !data || !data.token) {
    throw new Error(data?.rejectMsg || '微信登录失败，请稍后重试');
  }

  setAuthToken(data.token);
  try {
    localStorage.setItem('tt520_uid', data.uid);
  } catch {
    // Ignore storage errors
  }
  applyWeChatProfile({
    uid: data.uid,
    nickname: data.nickname,
    avatarUrl: data.avatarUrl,
  });

  return {
    uid: data.uid,
    nickname: data.nickname,
    avatarUrl: data.avatarUrl,
    shareCode: data.shareCode,
    isNewUser: !!data.isNewUser,
    inviterUid: data.inviterUid ?? null,
    needsInviteBind: !!data.needsInviteBind,
  };
}

/**
 * Web 预览专用：浏览器没有微信客户端，直接向后端发起一次登录（后端未配置微信密钥时
 * 处于 mock 模式，任意 wxCode 都能登录并返回稳定用户）；后端不可用时返回 null，由调用方回退为演示登录。
 */
export async function performWebPreviewLogin(inviteCode?: string): Promise<WeChatLoginUser | null> {
  try {
    const { status, data } = await prdApi.loginWithWeChat({
      wxCode: `web_preview_${Date.now()}`,
      inviteCode,
    });
    if (status >= 400 || !data || !data.token) return null;
    setAuthToken(data.token);
    try {
      localStorage.setItem('tt520_uid', data.uid);
    } catch {
      // Ignore storage errors
    }
    applyWeChatProfile({
      uid: data.uid,
      nickname: data.nickname,
      avatarUrl: data.avatarUrl,
    });
    return {
      uid: data.uid,
      nickname: data.nickname,
      avatarUrl: data.avatarUrl,
      shareCode: data.shareCode,
      isNewUser: !!data.isNewUser,
      inviterUid: data.inviterUid ?? null,
      needsInviteBind: !!data.needsInviteBind,
    };
  } catch {
    return null;
  }
}
